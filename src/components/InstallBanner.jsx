import { useState, useEffect } from "react";

// iOS Safariでアクセス時に「ホーム画面に追加」を案内する
// 既にPWAとしてインストール済み or 一度閉じられた場合は表示しない

export default function InstallBanner() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
    const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone;
    const dismissed = localStorage.getItem("na_install_dismissed");

    if (isIOS && !isStandalone && !dismissed) {
      // 2秒後に表示（起動直後はうるさいので）
      const t = setTimeout(() => setShow(true), 2000);
      return () => clearTimeout(t);
    }
  }, []);

  if (!show) return null;

  const dismiss = () => {
    localStorage.setItem("na_install_dismissed", "1");
    setShow(false);
  };

  return (
    <div style={{
      position: "fixed", bottom: 16, left: 16, right: 16, zIndex: 500,
      background: "#fff", borderRadius: 14, padding: "14px 16px",
      boxShadow: "0 4px 24px rgba(0,0,0,.18)",
      border: "0.5px solid #d0d0ca",
      display: "flex", alignItems: "center", gap: 12,
    }}>
      <div style={{ fontSize: 24, flexShrink: 0 }}>📲</div>
      <div style={{ flex: 1, fontSize: 12, color: "#333", lineHeight: 1.5 }}>
        <div style={{ fontWeight: 500, marginBottom: 2, color: "#1a1a18" }}>ホーム画面に追加できます</div>
        Safariの<span style={{ display: "inline-block", padding: "0 4px", background: "#f4f4f0", borderRadius: 4 }}>共有 ↑</span>から「ホーム画面に追加」を選ぶとアプリのように使えます
      </div>
      <button onClick={dismiss} style={{ background: "none", border: "none", fontSize: 20, color: "#aaa", cursor: "pointer", padding: 4, flexShrink: 0 }}>×</button>
    </div>
  );
}
