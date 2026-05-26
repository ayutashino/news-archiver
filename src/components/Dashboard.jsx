import { useState, useEffect, useCallback } from "react";
import { callClaude, extractJSON } from "../lib/api.js";
import { buildSystemPrompt, buildSearchUserMsg } from "../lib/presets.js";
import { makeStore, folderDB, pickSaveFolder } from "../lib/storage.js";
import DetailPanel from "./DetailPanel.jsx";
import BlogModal from "./BlogModal.jsx";

const CAT_PALETTE = [
  { bg: "#E1F5EE", color: "#085041" },
  { bg: "#E6F1FB", color: "#0C447C" },
  { bg: "#EEEDFE", color: "#3C3489" },
  { bg: "#FAEEDA", color: "#633806" },
  { bg: "#FAECE7", color: "#712B13" },
  { bg: "#EAF3DE", color: "#27500A" },
  { bg: "#FEE8F0", color: "#7A1840" },
  { bg: "#F3EDFE", color: "#4A1D8C" },
];

function todayStr() {
  return new Date().toLocaleDateString("ja-JP", { year: "numeric", month: "2-digit", day: "2-digit" });
}

function Spin({ size = 20, color = "#1D9E75" }) {
  return <div style={{ width: size, height: size, border: "2px solid rgba(0,0,0,.1)", borderTopColor: color, borderRadius: "50%", animation: "aqspin .75s linear infinite", flexShrink: 0 }} />;
}

export default function Dashboard({ preset, apiKey, onOpenSettings }) {
  const store = makeStore(preset.key);
  const STORAGE_KEY = "news";
  const CHAT_KEY    = "chat";

  // カテゴリ→色マップ（プリセットの順番で色を割り当て）
  const catStyleMap = {};
  (preset.categories || []).forEach((c, i) => { catStyleMap[c] = CAT_PALETTE[i % CAT_PALETTE.length]; });

  const [archive, setArchive]         = useState({});
  const [chatHistory, setChatHistory] = useState({});
  const [fetching, setFetching]       = useState(false);
  const [sumLoading, setSumLoading]   = useState(false);
  const [status, setStatus]           = useState("");
  const [cat, setCat]                 = useState("すべて");
  const [query, setQuery]             = useState("");
  const [err, setErr]                 = useState("");
  const [openId, setOpenId]           = useState(null);
  const [blogNews, setBlogNews]       = useState(null);
  const [viewDate, setViewDate]       = useState(null);
  const [folderHandle, setFolderHandle] = useState(null);
  const [folderName, setFolderName]     = useState("");

  // 起動時ロード
  useEffect(() => {
    const data = store.get(STORAGE_KEY);
    if (data) {
      setArchive(data);
      const dates = Object.keys(data).sort((a, b) => b.localeCompare(a));
      if (dates.length) setViewDate(dates[0]);
    }
    const chats = store.get(CHAT_KEY);
    if (chats) setChatHistory(chats);
    folderDB.load(preset.key).then(h => { if (h) { setFolderHandle(h); setFolderName(h.name); } }).catch(() => {});
  }, [preset.key]);

  const addChatMsg = useCallback((newsId, msg) => {
    setChatHistory(prev => {
      const updated = { ...prev, [newsId]: [...(prev[newsId] || []), msg] };
      store.set(CHAT_KEY, updated);
      return updated;
    });
  }, []);

  const supportsFolderPicker = typeof window !== "undefined" && !!window.showDirectoryPicker;

  const handlePickFolder = useCallback(async () => {
    try {
      const h = await pickSaveFolder(preset.key);
      if (h) { setFolderHandle(h); setFolderName(h.name); }
    } catch (e) {
      if (e.name !== "AbortError") alert("フォルダ設定失敗: " + e.message);
    }
  }, [preset.key]);

  const today = todayStr();
  const cur   = viewDate || today;
  const day   = archive[cur] || { summary: null, news: [] };
  const allDates = Object.keys(archive).sort((a, b) => b.localeCompare(a));

  const fetchNews = useCallback(async () => {
    if (!apiKey) { setErr("先にAPIキーを設定してください（右上の⚙️設定）"); return; }
    const prev = store.get(STORAGE_KEY) || {};
    if (prev[today] && prev[today].news && prev[today].news.length > 0) {
      if (!window.confirm("今日のニュースは取得済みです。再取得しますか？")) return;
    }
    setFetching(true); setErr(""); setOpenId(null);
    const recentDates = Object.keys(prev).sort((a, b) => b.localeCompare(a)).slice(0, 14);
    const seenItems   = recentDates.flatMap(d => prev[d]?.news || []);
    const seenTitles  = [...new Set(seenItems.map(n => n.title).filter(Boolean))].slice(0, 30);
    const seenUrls    = new Set(seenItems.map(n => n.url).filter(Boolean));
    const excludeLine = seenTitles.length > 0
      ? "\n\nSTRICTLY EXCLUDE these already-covered topics:\n" + seenTitles.map((t, i) => (i + 1) + ". " + t).join("\n")
      : "";

    const system = buildSystemPrompt(preset);
    const userMsg = buildSearchUserMsg(preset, today, excludeLine);

    try {
      const txt = await callClaude(apiKey, [{ role: "user", content: userMsg }], system, true);
      const parsed = extractJSON(txt);
      const norm = s => (s || "").replace(/\s+/g, "").toLowerCase();
      const seenTitleNorm = seenTitles.map(norm);
      const fresh = (parsed.news || []).filter(n => {
        const tn = norm(n.title); const un = norm(n.url);
        const dupTitle = seenTitleNorm.some(s => s.length >= 8 && tn.length >= 8 && (s.includes(tn.slice(0, 8)) || tn.includes(s.slice(0, 8))));
        return !dupTitle && !(un && seenUrls.has(n.url));
      });
      const items = fresh.map((n, i) => ({ ...n, id: Date.now() + i }));
      if (!items.length) throw new Error("新しいニュースが見つかりませんでした。時間をおいて再取得してください。");
      const updated = { ...prev, [today]: { summary: prev[today]?.summary || null, news: items } };
      store.set(STORAGE_KEY, updated);
      setArchive(updated); setViewDate(today);
      setStatus(today + " — " + items.length + "件取得");
    } catch (e) { setErr(e.message); }
    setFetching(false);
  }, [today, apiKey, preset]);

  const generateSummary = useCallback(async () => {
    if (!day.news.length) return;
    if (!apiKey) { setErr("先にAPIキーを設定してください"); return; }
    setSumLoading(true);
    const system = `あなたは${preset.name}分野のニュースレター編集者です。読者は出勤前にこれを読んで一日を始めます。

以下のニュース一覧を、500字程度の魅力的な日本語の文章でまとめてください。

【書き方のルール】
- 単なる要約や列挙にしない。読み物として面白い文章にする
- 「今日は…」「興味深いのは…」など、語りかけるような自然な書き出しで始める
- 重要度や関連性で並び替え、流れのあるストーリーに編む
- 複数のニュースを「一方で」「また」などで繋ぎ、なぜそれが面白いのか・分野の人としてどう受け止めるかの一言を添える
- 専門用語は使ってよいが、無味乾燥にならないよう比喩や軽い表現も織り交ぜる
- 直訳調・カタカナ羅列は避ける。日本語として自然に
- 箇条書き禁止、見出し禁止、ですます調で統一
- 最後は今日への期待や問いかけで締める`;
    try {
      const newsText = day.news.map((n, i) => (i + 1) + ". [" + n.category + "] " + n.title + ": " + n.summary).join("\n");
      const summary = await callClaude(apiKey, [{ role: "user", content: "以下のニュースをもとに、500字程度の流れのある文章を書いてください。\n\n" + newsText }], system, false);
      const prev = store.get(STORAGE_KEY) || {};
      const updated = { ...prev, [cur]: { ...prev[cur], summary } };
      store.set(STORAGE_KEY, updated); setArchive(updated);
    } catch (e) { setErr(e.message); }
    setSumLoading(false);
  }, [day, cur, apiKey, preset.name]);

  const allCats  = ["すべて", ...Array.from(new Set(day.news.map(n => n.category)))];
  const filtered = day.news.filter(n => {
    const mc = cat === "すべて" || n.category === cat;
    const q  = query.toLowerCase();
    return mc && (!q || n.title.toLowerCase().includes(q) || n.summary.toLowerCase().includes(q));
  });

  const C = {
    bg:     "var(--c-bg)",
    bg2:    "var(--c-bg2)",
    text:   "var(--c-text)",
    text2:  "var(--c-text2)",
    text3:  "var(--c-text3)",
    border: "var(--c-border)",
  };

  return (
    <div style={{ padding: "1rem", maxWidth: 820, margin: "0 auto" }}>
      <style>{`@keyframes aqspin{to{transform:rotate(360deg)}}*{box-sizing:border-box}`}</style>

      {/* ヘッダー */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10, marginBottom: ".75rem" }}>
        <div>
          <div style={{ fontSize: 17, fontWeight: 500, color: C.text }}>{preset.emoji} {preset.name}デイリーニュース</div>
          {status && <div style={{ fontSize: 11, color: C.text2, marginTop: 2 }}>{status}</div>}
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <button onClick={onOpenSettings}
            style={{ padding: "9px 12px", background: C.bg, border: "0.5px solid " + C.border, borderRadius: 9, fontSize: 13, cursor: "pointer", color: C.text2 }}>⚙️</button>
          <button onClick={fetchNews} disabled={fetching}
            style={{ display: "flex", alignItems: "center", gap: 6, padding: "9px 15px", background: "#1D9E75", border: "none", borderRadius: 9, color: "#fff", fontSize: 13, cursor: fetching ? "not-allowed" : "pointer", opacity: fetching ? .7 : 1 }}>
            {fetching ? <Spin size={13} color="#fff" /> : "↻"} {fetching ? "検索中…" : "今日のニュースを取得"}
          </button>
        </div>
      </div>

      {/* フォルダ設定（デスクトップのみ）/ モバイルでは共有シート案内 */}
      {supportsFolderPicker ? (
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: "1rem", padding: "8px 12px", background: folderHandle ? "#E1F5EE" : C.bg2, borderRadius: 9, border: "0.5px solid " + (folderHandle ? "#9FE1CB" : C.border) }}>
          <span style={{ fontSize: 12, color: folderHandle ? "#085041" : C.text2, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {folderHandle ? "📁 保存先：" + folderName : "📁 保存フォルダ未設定 — ブログをWordで保存するフォルダを指定できます"}
          </span>
          <button onClick={handlePickFolder}
            style={{ fontSize: 11, padding: "4px 12px", background: C.bg, border: "0.5px solid " + C.border, borderRadius: 7, cursor: "pointer", color: C.text2, whiteSpace: "nowrap", flexShrink: 0 }}>
            {folderHandle ? "変更" : "フォルダを設定"}
          </button>
        </div>
      ) : null}

      {err && <div style={{ background: "#FCEBEB", border: "0.5px solid #F09595", borderRadius: 9, padding: "10px 14px", marginBottom: "1rem", fontSize: 12, color: "#501313", wordBreak: "break-all" }}>⚠️ {err}</div>}

      {/* 日付タブ */}
      {allDates.length > 0 && (
        <div style={{ display: "flex", gap: 6, marginBottom: "1rem", overflowX: "auto", paddingBottom: 4, WebkitOverflowScrolling: "touch" }}>
          {allDates.map(d => (
            <button key={d} onClick={() => { setViewDate(d); setCat("すべて"); setQuery(""); setOpenId(null); }}
              style={{ padding: "5px 13px", borderRadius: 20, fontSize: 12, border: cur === d ? "0.5px solid #1D9E75" : "0.5px solid " + C.border, background: cur === d ? "#E1F5EE" : C.bg, color: cur === d ? "#085041" : C.text2, cursor: "pointer", whiteSpace: "nowrap" }}>
              {d}{d === today ? " (今日)" : ""}
            </button>
          ))}
        </div>
      )}

      {allDates.length === 0 ? (
        <div style={{ textAlign: "center", padding: "4rem 1rem", background: C.bg, border: "0.5px solid " + C.border, borderRadius: 12 }}>
          <div style={{ fontSize: 44, marginBottom: 12 }}>{preset.emoji}</div>
          <div style={{ fontSize: 14, color: C.text2 }}>「今日のニュースを取得」を押してスタート</div>
        </div>
      ) : (<>

        {/* まとめ */}
        <div style={{ background: C.bg, border: "0.5px solid " + C.border, borderRadius: 12, padding: "1rem", marginBottom: "1rem" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
            <div style={{ fontSize: 13, fontWeight: 500, color: C.text }}>📋 {cur} のまとめ</div>
            {day.news.length > 0 && (
              <button onClick={generateSummary} disabled={sumLoading}
                style={{ display: "flex", alignItems: "center", gap: 5, padding: "5px 11px", background: C.bg2, border: "0.5px solid " + C.border, borderRadius: 7, fontSize: 12, cursor: sumLoading ? "not-allowed" : "pointer", color: C.text2, opacity: sumLoading ? .6 : 1 }}>
                {sumLoading ? <Spin size={12} /> : "✦"} {day.summary ? "再生成" : "まとめを生成"}
              </button>
            )}
          </div>
          {sumLoading
            ? <div style={{ display: "flex", alignItems: "center", gap: 8, padding: ".6rem 0", color: C.text2, fontSize: 13 }}><Spin size={14} />生成中…</div>
            : day.summary
              ? <div style={{ fontSize: 13, color: C.text2, lineHeight: 1.85 }}>{day.summary}</div>
              : <div style={{ fontSize: 13, color: C.text3, fontStyle: "italic" }}>{day.news.length ? "「まとめを生成」を押してください" : "先にニュースを取得してください"}</div>
          }
        </div>

        {/* フィルタ */}
        {day.news.length > 0 && (
          <div style={{ background: C.bg, border: "0.5px solid " + C.border, borderRadius: 12, padding: ".8rem 1rem", marginBottom: "1rem" }}>
            <input value={query} onChange={e => setQuery(e.target.value)} placeholder="キーワード検索…"
              style={{ width: "100%", padding: "8px 11px", border: "0.5px solid " + C.border, borderRadius: 8, fontSize: 14, color: C.text, background: C.bg2, outline: "none", marginBottom: 8 }} />
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {allCats.map(c => (
                <span key={c} onClick={() => setCat(c)}
                  style={{ padding: "4px 11px", borderRadius: 20, fontSize: 12, cursor: "pointer", border: cat === c ? "0.5px solid #1D9E75" : "0.5px solid " + C.border, background: cat === c ? "#E1F5EE" : C.bg, color: cat === c ? "#085041" : C.text2 }}>{c}</span>
              ))}
            </div>
          </div>
        )}

        {/* ニュースカード */}
        {fetching
          ? <div style={{ textAlign: "center", padding: "3rem", color: C.text2, fontSize: 13 }}>
              <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}><Spin size={28} /></div>
              ウェブを検索しています…
            </div>
          : <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {filtered.length === 0 && <div style={{ textAlign: "center", padding: "2rem", color: C.text2, fontSize: 13 }}>該当なし</div>}
              {filtered.map(n => {
                const cs = catStyleMap[n.category] || CAT_PALETTE[1];
                const isOpen = openId === n.id;
                const chatCount = chatHistory[n.id] ? Math.floor(chatHistory[n.id].length / 2) : 0;
                return (
                  <div key={n.id}>
                    <div onClick={() => setOpenId(isOpen ? null : n.id)}
                      style={{ background: C.bg, border: "0.5px solid " + (isOpen ? "#1D9E75" : C.border), borderRadius: isOpen ? "12px 12px 0 0" : 12, padding: ".85rem 1rem", cursor: "pointer" }}>
                      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10, marginBottom: 5 }}>
                        <div style={{ fontSize: 14, fontWeight: 500, color: C.text, lineHeight: 1.45 }}>{n.title}</div>
                        <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 12, whiteSpace: "nowrap", flexShrink: 0, background: cs.bg, color: cs.color }}>{n.category}</span>
                      </div>
                      <div style={{ fontSize: 12, color: C.text2, lineHeight: 1.65, marginBottom: 7 }}>{n.summary}</div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        {n.published_at && <span style={{ fontSize: 11, color: C.text3 }}>🕐 {n.published_at}</span>}
                        <span style={{ fontSize: 11, color: C.text3 }}>{n.source}{n.region ? " · " + n.region : ""}</span>
                        <div style={{ marginLeft: "auto", display: "flex", gap: 7, alignItems: "center" }}>
                          {n.url && <a href={n.url} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()} style={{ fontSize: 11, color: "#0C447C", background: "#E6F1FB", padding: "2px 8px", borderRadius: 10, textDecoration: "none" }}>元記事 ↗</a>}
                          <button onClick={e => { e.stopPropagation(); setBlogNews(n); }} style={{ fontSize: 11, color: "#4A1D8C", background: "#F3EDFE", padding: "2px 8px", borderRadius: 10, border: "none", cursor: "pointer" }}>📝 ブログ化</button>
                          {chatCount > 0 && !isOpen && <span style={{ fontSize: 10, background: "#1D9E75", color: "#fff", borderRadius: 10, padding: "1px 6px" }}>{chatCount}問</span>}
                          <span style={{ fontSize: 11, color: "#1D9E75" }}>{isOpen ? "閉じる ↑" : "深掘り ↓"}</span>
                        </div>
                      </div>
                    </div>
                    {isOpen && (
                      <DetailPanel
                        news={n}
                        msgs={chatHistory[n.id] || []}
                        onAddMsg={msg => addChatMsg(n.id, msg)}
                        onOpenBlog={() => setBlogNews(n)}
                        expertRole={preset.expertRole}
                        apiKey={apiKey}
                        catStyle={catStyleMap[n.category]}
                      />
                    )}
                  </div>
                );
              })}
            </div>
        }
      </>)}

      {blogNews && (
        <BlogModal
          news={blogNews}
          chatMsgs={chatHistory[blogNews.id] || []}
          onClose={() => setBlogNews(null)}
          folderHandle={folderHandle}
          folderName={folderName}
          expertRole={preset.expertRole}
          apiKey={apiKey}
        />
      )}
    </div>
  );
}
