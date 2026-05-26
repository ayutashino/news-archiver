import { useState, useEffect } from "react";
import { globalStore } from "./lib/storage.js";
import { PRESETS } from "./lib/presets.js";
import PresetPicker from "./components/PresetPicker.jsx";
import Dashboard from "./components/Dashboard.jsx";
import SettingsModal from "./components/SettingsModal.jsx";
import InstallBanner from "./components/InstallBanner.jsx";

// テーマ用CSS変数（ライト/ダーク自動）
const themeCss = `
:root {
  --c-bg: #ffffff;
  --c-bg2: #f6f6f3;
  --c-text: #1a1a18;
  --c-text2: #6b6b65;
  --c-text3: #9a9a93;
  --c-border: rgba(0,0,0,0.12);
}
@media (prefers-color-scheme: dark) {
  :root {
    --c-bg: #242422;
    --c-bg2: #2e2e2b;
    --c-text: #f0efe8;
    --c-text2: #a0a09a;
    --c-text3: #6b6b65;
    --c-border: rgba(255,255,255,0.12);
  }
}
body { background: var(--c-bg2); color: var(--c-text); }
`;

export default function App() {
  const [preset, setPreset] = useState(null);
  const [apiKey, setApiKey] = useState("");
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    const savedKey = globalStore.get("apiKey");
    if (savedKey) setApiKey(savedKey);
    const savedPresetKey = globalStore.get("currentPreset");
    if (savedPresetKey) {
      const builtIn = PRESETS.find(p => p.key === savedPresetKey);
      if (builtIn) { setPreset(builtIn); }
      else {
        // カスタム分野
        const custom = globalStore.get("custom_" + savedPresetKey);
        if (custom) setPreset(custom);
      }
    }
  }, []);

  const handlePickPreset = (p) => {
    setPreset(p);
    globalStore.set("currentPreset", p.key);
    if (p.key.startsWith("custom_")) globalStore.set("custom_" + p.key, p);
    // 初回利用かつAPIキー未設定なら設定モーダルを開く
    if (!apiKey) setShowSettings(true);
  };

  const handleSaveKey = (k) => {
    setApiKey(k);
    globalStore.set("apiKey", k);
  };

  const handleChangePreset = () => {
    setShowSettings(false);
    setPreset(null);
    globalStore.set("currentPreset", null);
  };

  return (
    <>
      <style>{themeCss}</style>
      {!preset
        ? <PresetPicker onPick={handlePickPreset} />
        : <Dashboard preset={preset} apiKey={apiKey} onOpenSettings={() => setShowSettings(true)} />
      }
      <InstallBanner />
      {showSettings && (
        <SettingsModal
          apiKey={apiKey}
          onSave={handleSaveKey}
          onClose={() => setShowSettings(false)}
          onChangePreset={handleChangePreset}
        />
      )}
    </>
  );
}
