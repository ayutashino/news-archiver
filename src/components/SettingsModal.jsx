import { useState } from "react";

export default function SettingsModal({ apiKey, onSave, onClose, onChangePreset }) {
  const [key, setKey] = useState(apiKey || "");
  const [show, setShow] = useState(false);

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", zIndex: 200 }} onClick={onClose}>
      <div style={{ width: "100%", maxWidth: 520, background: "#fff", borderRadius: 16, padding: "1.5rem", color: "#1a1a18" }} onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.2rem" }}>
          <div style={{ fontSize: 16, fontWeight: 500 }}>⚙️ 設定</div>
          <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 22, cursor: "pointer", color: "#aaa", lineHeight: 1 }}>×</button>
        </div>

        <div style={{ marginBottom: "1.5rem" }}>
          <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 8 }}>Anthropic APIキー</div>
          <div style={{ fontSize: 11, color: "#666", lineHeight: 1.65, marginBottom: 10 }}>
            このアプリは各ユーザーが自分のAPIキーを使う仕組みです。<br/>
            <a href="https://console.anthropic.com/" target="_blank" rel="noreferrer" style={{ color: "#1D9E75" }}>console.anthropic.com</a> でアカウント作成 → 「API Keys」からキーを発行してここに貼り付けてください。<br/>
            キーはブラウザ内（localStorage）のみに保存され、外部に送信されません。
          </div>
          <div style={{ position: "relative" }}>
            <input
              type={show ? "text" : "password"}
              value={key}
              onChange={e => setKey(e.target.value)}
              placeholder="sk-ant-api..."
              style={{ width: "100%", padding: "10px 70px 10px 12px", border: "0.5px solid #d0d0ca", borderRadius: 9, fontSize: 13, fontFamily: "monospace" }}
            />
            <button onClick={() => setShow(s => !s)} style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", fontSize: 11, padding: "4px 10px", background: "#f4f4f0", border: "none", borderRadius: 6, cursor: "pointer", color: "#666" }}>
              {show ? "隠す" : "表示"}
            </button>
          </div>
        </div>

        <div style={{ borderTop: "0.5px solid #e4e4de", paddingTop: "1.2rem", marginBottom: "1.2rem" }}>
          <button onClick={onChangePreset} style={{ display: "block", width: "100%", padding: "10px 14px", background: "#f4f4f0", border: "0.5px solid #d0d0ca", borderRadius: 8, fontSize: 13, cursor: "pointer", color: "#555", textAlign: "left" }}>
            🔄 分野を変更する
          </button>
        </div>

        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <button onClick={onClose} style={{ padding: "9px 16px", background: "#f4f4f0", border: "0.5px solid #d0d0ca", borderRadius: 8, fontSize: 13, cursor: "pointer", color: "#555" }}>キャンセル</button>
          <button onClick={() => { onSave(key.trim()); onClose(); }} disabled={!key.trim()}
            style={{ padding: "9px 18px", background: "#1D9E75", border: "none", borderRadius: 8, color: "#fff", fontSize: 13, cursor: "pointer", opacity: !key.trim() ? .4 : 1 }}>
            保存
          </button>
        </div>
      </div>
    </div>
  );
}
