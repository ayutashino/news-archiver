import { useState, useCallback, useEffect } from "react";
import { callClaude, extractJSON } from "../lib/api.js";
import { buildAndSaveDocx } from "../lib/docx.js";

function Spin({ size = 20, color = "#1D9E75" }) {
  return <div style={{ width: size, height: size, border: "2px solid rgba(0,0,0,.1)", borderTopColor: color, borderRadius: "50%", animation: "aqspin .75s linear infinite", flexShrink: 0 }} />;
}

export default function BlogModal({ news, chatMsgs, onClose, folderHandle, folderName, expertRole, apiKey }) {
  const [phase, setPhase] = useState("idle");
  const [blog, setBlog] = useState(null);
  const [err, setErr] = useState("");
  const [savedMsg, setSavedMsg] = useState("");

  const generate = useCallback(async () => {
    setPhase("generating"); setErr(""); setSavedMsg("");
    const chatCtx = chatMsgs && chatMsgs.length > 0
      ? "\n\n【深掘り調査内容】\n" + chatMsgs.map(m => (m.role === "user" ? "Q: " : "A: ") + m.content).join("\n\n")
      : "";
    const sys = `あなたは${expertRole || "専門分野"}のブログライターです。ニュースと調査内容をもとに、その分野に興味がある一般読者向けのブログ記事を日本語で書いてください。
構成：## はじめに / ## 詳細・背景 / ## 現場・業界の視点 / ## まとめ
文体：親しみやすく専門的。1000〜1500字。
出力（JSONのみ）：{"title":"ブログタイトル","body":"本文（## 見出しを含む）"}`;
    const userMsg = "ニュース：" + news.title + "\nカテゴリ：" + news.category + "\n要約：" + news.summary + "\n情報源：" + news.source + "（" + news.region + "）\n公開日：" + (news.published_at || "") + chatCtx + "\n\n上記をもとにブログ記事を書いてください。";
    try {
      const txt = await callClaude(apiKey, [{ role: "user", content: userMsg }], sys, false);
      const parsed = extractJSON(txt);
      if (!parsed.title || !parsed.body) throw new Error("記事の生成に失敗しました");
      setBlog(parsed); setPhase("preview");
    } catch (e) { setErr(e.message); setPhase("idle"); }
  }, [news, chatMsgs, expertRole, apiKey]);

  const download = useCallback(async () => {
    if (!blog) return;
    setPhase("downloading"); setSavedMsg("");
    try {
      const result = await buildAndSaveDocx(blog, news, folderHandle);
      if (result.cancelled) {
        setSavedMsg("");
      } else if (result.shared) {
        setSavedMsg("✅ 共有シートから保存できました：" + result.filename);
      } else if (result.saved) {
        setSavedMsg("✅ 「" + (folderName || "フォルダ") + "」に保存しました：" + result.filename);
      } else {
        setSavedMsg("⬇️ ダウンロードしました：" + result.filename);
      }
      setPhase("preview");
    } catch (e) { setErr(e.message); setPhase("preview"); }
  }, [blog, news, folderHandle, folderName]);

  useEffect(() => { generate(); }, []);

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", zIndex: 300, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem" }} onClick={onClose}>
      <div style={{ width: "100%", maxWidth: 680, maxHeight: "90vh", background: "#fff", borderRadius: 16, display: "flex", flexDirection: "column", overflow: "hidden", boxShadow: "0 8px 40px rgba(0,0,0,.2)" }} onClick={e => e.stopPropagation()}>
        <div style={{ padding: "1rem 1.2rem", borderBottom: "0.5px solid #e4e4de", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 500, color: "#1a1a18" }}>📝 ブログ記事を生成</div>
          <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 22, cursor: "pointer", color: "#aaa" }}>×</button>
        </div>
        <div style={{ flex: 1, overflowY: "auto", padding: "1.2rem", background: "#fafaf8" }}>
          {phase === "generating" && (
            <div style={{ textAlign: "center", padding: "3rem" }}>
              <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}><Spin size={28} /></div>
              <div style={{ fontSize: 13, color: "#666" }}>記事を生成しています…</div>
            </div>
          )}
          {err && <div style={{ background: "#FCEBEB", borderRadius: 8, padding: "10px 14px", marginBottom: 12, fontSize: 12, color: "#501313" }}>⚠️ {err}</div>}
          {blog && (
            <div>
              <div style={{ fontSize: 17, fontWeight: 500, color: "#1a1a18", lineHeight: 1.4, marginBottom: 16 }}>{blog.title}</div>
              {blog.body.split("\n").map((line, i) =>
                line.startsWith("## ")
                  ? <div key={i} style={{ fontSize: 14, fontWeight: 500, color: "#0C447C", marginTop: 20, marginBottom: 6 }}>{line.replace(/^## /, "")}</div>
                  : <div key={i} style={{ fontSize: 13, color: "#333", lineHeight: 1.85, marginBottom: line.trim() ? 2 : 8 }}>{line}</div>
              )}
            </div>
          )}
        </div>
        {(blog || err) && (
          <div style={{ borderTop: "0.5px solid #e4e4de", background: "#fff", flexShrink: 0 }}>
            {savedMsg && <div style={{ padding: "8px 1.2rem", fontSize: 12, color: "#085041", background: "#E1F5EE", borderBottom: "0.5px solid #cceedd" }}>{savedMsg}</div>}
            {(() => {
              const supportsFolder = typeof window !== "undefined" && !!window.showDirectoryPicker;
              const canShare = typeof navigator !== "undefined" && navigator.canShare;
              if (folderHandle) {
                return <div style={{ padding: "6px 1.2rem", fontSize: 11, color: "#085041", background: "#f0faf5", borderBottom: "0.5px solid #cceedd" }}>📁 保存先：{folderName}</div>;
              }
              if (canShare && !supportsFolder) {
                // モバイル: 共有シート経由
                return <div style={{ padding: "6px 1.2rem", fontSize: 11, color: "#0C447C", background: "#E6F1FB", borderBottom: "0.5px solid #cccef0" }}>💾 保存ボタンを押すと共有シートが開き、ファイルApp / Drive / メール等に保存できます</div>;
              }
              if (supportsFolder) {
                return <div style={{ padding: "6px 1.2rem", fontSize: 11, color: "#7A1840", background: "#FEE8F0", borderBottom: "0.5px solid #f5c0d8" }}>💡 保存フォルダ未設定 — メイン画面の「フォルダを設定」で指定するとそこへ直接保存されます</div>;
              }
              return null;
            })()}
            <div style={{ padding: ".85rem 1.2rem", display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button onClick={generate} disabled={phase === "generating"}
                style={{ padding: "8px 14px", background: "#f4f4f0", border: "0.5px solid #d0d0ca", borderRadius: 8, fontSize: 12, cursor: "pointer", color: "#555" }}>再生成</button>
              {blog && (
                <button onClick={download} disabled={phase === "downloading"}
                  style={{ display: "flex", alignItems: "center", gap: 6, marginLeft: "auto", padding: "9px 18px", background: "#1D9E75", border: "none", borderRadius: 8, color: "#fff", fontSize: 13, cursor: "pointer", opacity: phase === "downloading" ? .7 : 1 }}>
                  {phase === "downloading" ? <><Spin size={13} color="#fff" /> 準備中…</> : folderHandle ? "📁 フォルダに保存" : (typeof navigator !== "undefined" && navigator.canShare ? "💾 保存・共有" : "⬇️ ダウンロード")}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
