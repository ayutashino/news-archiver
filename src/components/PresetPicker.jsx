import { useState } from "react";
import { PRESETS } from "../lib/presets.js";

export default function PresetPicker({ onPick }) {
  const [showCustom, setShowCustom] = useState(false);
  const [customForm, setCustomForm] = useState({ name: "", description: "", topics: "" });

  const handleCustomSubmit = () => {
    if (!customForm.name.trim() || !customForm.topics.trim()) return;
    const preset = {
      key: "custom_" + Date.now(),
      name: customForm.name,
      emoji: "✨",
      description: customForm.description || "カスタム分野",
      categories: ["主要ニュース", "新発見・研究", "業界・産業", "イベント・展示", "政策・規制", "技術・革新", "国際動向", "インスピレーション"],
      curatorRole: "professional news curator for " + customForm.name + " enthusiasts and professionals",
      mustInclude: ["Major developments and breakthroughs in " + customForm.name, "Important news affecting the field"],
      alsoInclude: ["Overseas news (preferred over Japan domestic)", "Cross-disciplinary inspiration", "Important policy or regulatory changes"],
      searchTopicsJa: customForm.topics,
      expertRole: customForm.name + " expert",
    };
    onPick(preset);
  };

  return (
    <div style={{ maxWidth: 720, margin: "0 auto", padding: "3rem 1.5rem" }}>
      <div style={{ textAlign: "center", marginBottom: "2.5rem" }}>
        <div style={{ fontSize: 44, marginBottom: 8 }}>📰</div>
        <div style={{ fontSize: 22, fontWeight: 500, marginBottom: 8, color: "var(--c-text)" }}>News Archiver</div>
        <div style={{ fontSize: 13, color: "var(--c-text2)", lineHeight: 1.6 }}>関心のある分野を選んで、AIが毎日ニュースをキュレーション</div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 12 }}>
        {PRESETS.map(p => (
          <button key={p.key} onClick={() => p.isCustom ? setShowCustom(true) : onPick(p)}
            style={{ textAlign: "left", padding: "1.1rem 1.2rem", background: "var(--c-bg)", border: "0.5px solid var(--c-border)", borderRadius: 12, cursor: "pointer", transition: "all .15s", color: "var(--c-text)" }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = "#1D9E75"; e.currentTarget.style.transform = "translateY(-1px)"; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--c-border)"; e.currentTarget.style.transform = "translateY(0)"; }}>
            <div style={{ fontSize: 28, marginBottom: 4 }}>{p.emoji}</div>
            <div style={{ fontSize: 15, fontWeight: 500, marginBottom: 4 }}>{p.name}</div>
            <div style={{ fontSize: 11, color: "var(--c-text2)", lineHeight: 1.55 }}>{p.description}</div>
          </button>
        ))}
      </div>

      {showCustom && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", zIndex: 100 }} onClick={() => setShowCustom(false)}>
          <div style={{ width: "100%", maxWidth: 500, background: "#fff", borderRadius: 16, padding: "1.5rem", color: "#1a1a18" }} onClick={e => e.stopPropagation()}>
            <div style={{ fontSize: 16, fontWeight: 500, marginBottom: "1rem" }}>✨ カスタム分野を設定</div>
            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 12, color: "#666", marginBottom: 4 }}>分野名（例：和食・料理 / 古典文学 / 環境政策）</div>
              <input value={customForm.name} onChange={e => setCustomForm({ ...customForm, name: e.target.value })}
                style={{ width: "100%", padding: "9px 12px", border: "0.5px solid #d0d0ca", borderRadius: 8, fontSize: 14 }} />
            </div>
            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 12, color: "#666", marginBottom: 4 }}>説明（任意）</div>
              <input value={customForm.description} onChange={e => setCustomForm({ ...customForm, description: e.target.value })}
                style={{ width: "100%", padding: "9px 12px", border: "0.5px solid #d0d0ca", borderRadius: 8, fontSize: 14 }} />
            </div>
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 12, color: "#666", marginBottom: 4 }}>検索したいトピック（カンマ区切り）</div>
              <textarea value={customForm.topics} onChange={e => setCustomForm({ ...customForm, topics: e.target.value })}
                placeholder="例：新しい料理技法、レストラン動向、食材の発見、フードテック、食文化"
                style={{ width: "100%", padding: "9px 12px", border: "0.5px solid #d0d0ca", borderRadius: 8, fontSize: 14, minHeight: 70, resize: "vertical", fontFamily: "inherit" }} />
            </div>
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button onClick={() => setShowCustom(false)} style={{ padding: "8px 16px", background: "#f4f4f0", border: "0.5px solid #d0d0ca", borderRadius: 8, fontSize: 13, cursor: "pointer" }}>キャンセル</button>
              <button onClick={handleCustomSubmit} disabled={!customForm.name.trim() || !customForm.topics.trim()}
                style={{ padding: "8px 16px", background: "#1D9E75", border: "none", borderRadius: 8, color: "#fff", fontSize: 13, cursor: "pointer", opacity: (!customForm.name.trim() || !customForm.topics.trim()) ? .4 : 1 }}>
                作成
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
