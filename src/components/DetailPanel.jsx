import { useState, useEffect, useCallback, useRef } from "react";
import { callClaude } from "../lib/api.js";

const CAT_DEFAULT = { bg: "#E6F1FB", color: "#0C447C" };

function Spin({ size = 20, color = "#1D9E75" }) {
  return <div style={{ width: size, height: size, border: "2px solid rgba(0,0,0,.1)", borderTopColor: color, borderRadius: "50%", animation: "aqspin .75s linear infinite", flexShrink: 0 }} />;
}

function Bubble({ role, text }) {
  const u = role === "user";
  return (
    <div style={{ display: "flex", justifyContent: u ? "flex-end" : "flex-start", marginBottom: 10 }}>
      <div style={{ maxWidth: "82%", padding: "9px 13px", borderRadius: u ? "14px 14px 4px 14px" : "14px 14px 14px 4px", background: u ? "#1D9E75" : "#efefeb", color: u ? "#fff" : "#1a1a18", fontSize: 13, lineHeight: 1.7, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{text}</div>
    </div>
  );
}

export default function DetailPanel({ news, msgs, onAddMsg, onOpenBlog, expertRole, apiKey, catStyle }) {
  const [inp, setInp] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef(null);
  useEffect(() => { try { endRef.current?.scrollIntoView({ behavior: "smooth" }); } catch {} }, [msgs, busy]);

  const send = useCallback(async (text) => {
    if (!text.trim() || busy) return;
    const userMsg = { role: "user", content: text.trim() };
    const next = [...msgs, userMsg];
    onAddMsg(userMsg); setInp(""); setBusy(true);
    const sys = `You are a ${expertRole}. Answer questions in Japanese in detail.\n\nNews: ${news.title}\nSummary: ${news.summary}\nCategory: ${news.category}`;
    try {
      let reply;
      try { reply = await callClaude(apiKey, next.map(m => ({ role: m.role, content: m.content })), sys, true); }
      catch { reply = await callClaude(apiKey, next.map(m => ({ role: m.role, content: m.content })), sys, false); }
      onAddMsg({ role: "assistant", content: reply });
    } catch (e) { onAddMsg({ role: "assistant", content: "エラー: " + e.message }); }
    setBusy(false);
  }, [msgs, busy, news, onAddMsg, expertRole, apiKey]);

  const cs = catStyle || CAT_DEFAULT;
  const presets = ["もっと詳しく教えて", "業界・現場への影響は？", "日本国内の状況は？", "今後の展望を教えて"];

  return (
    <div style={{ border: "0.5px solid #1D9E75", borderTop: "none", borderRadius: "0 0 12px 12px", overflow: "hidden" }}>
      <div style={{ background: "#f7fdf9", padding: ".85rem 1rem", borderBottom: "0.5px solid #cceedd" }}>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 4, alignItems: "center" }}>
          <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 12, background: cs.bg, color: cs.color, fontWeight: 500 }}>{news.category}</span>
          <span style={{ fontSize: 11, color: "#888" }}>{news.source}{news.region ? " · " + news.region : ""}</span>
          {news.published_at && <span style={{ fontSize: 11, color: "#888" }}>🕐 {news.published_at}</span>}
          <div style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
            {news.url && <a href={news.url} target="_blank" rel="noreferrer" style={{ fontSize: 11, color: "#0C447C", background: "#E6F1FB", padding: "3px 10px", borderRadius: 10, textDecoration: "none" }}>元記事 ↗</a>}
            <button onClick={onOpenBlog} style={{ fontSize: 11, color: "#4A1D8C", background: "#F3EDFE", padding: "3px 10px", borderRadius: 10, border: "none", cursor: "pointer" }}>📝 ブログ化</button>
          </div>
        </div>
        <div style={{ fontSize: 13, color: "#333", lineHeight: 1.65 }}>{news.summary}</div>
      </div>
      <div style={{ background: "#fafaf8", padding: "1rem", minHeight: 120, maxHeight: "45vh", overflowY: "auto", WebkitOverflowScrolling: "touch" }}>
        {msgs.length === 0 && (
          <div>
            <div style={{ fontSize: 13, color: "#666", textAlign: "center", marginBottom: 10 }}>自由に深掘りできます</div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "center" }}>
              {presets.map(q => <button key={q} onClick={() => send(q)} style={{ fontSize: 12, padding: "6px 12px", background: "#fff", border: "0.5px solid #d4d4ce", borderRadius: 20, cursor: "pointer", color: "#555" }}>{q}</button>)}
            </div>
          </div>
        )}
        {msgs.map((m, i) => <Bubble key={i} role={m.role} text={m.content} />)}
        {busy && <div style={{ display: "flex", alignItems: "center", gap: 8 }}><Spin size={15} /><span style={{ fontSize: 12, color: "#888" }}>調べています…</span></div>}
        <div ref={endRef} />
      </div>
      <div style={{ background: "#fff", padding: ".75rem 1rem", borderTop: "0.5px solid #e4e4de", display: "flex", gap: 8 }}>
        <input value={inp} onChange={e => setInp(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(inp); } }}
          placeholder="質問を入力…"
          style={{ flex: 1, padding: "9px 12px", border: "0.5px solid #d0d0ca", borderRadius: 9, fontSize: 14, color: "#1a1a18", background: "#f4f4f0", outline: "none", minWidth: 0 }} />
        <button onClick={() => send(inp)} disabled={!inp.trim() || busy}
          style={{ padding: "9px 14px", background: "#1D9E75", border: "none", borderRadius: 9, color: "#fff", fontSize: 13, cursor: "pointer", flexShrink: 0, opacity: (!inp.trim() || busy) ? .45 : 1 }}>送信</button>
      </div>
    </div>
  );
}
