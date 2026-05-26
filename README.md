# News Archiver

任意の分野について、AIが毎日ニュースをキュレーション・アーカイブできるWebアプリ。**PWA対応**でiPhone/Androidのホーム画面に追加してアプリのように使えます。

## 主な機能

- 🐟 起動時に分野を選択（水族館・天文・アート・テクノロジー＋カスタム自由設定）
- 📰 ウェブ検索で毎日のニュースを自動収集（最大8件）
- 📋 ニュース全体を500字の読み物としてまとめる
- 💬 各ニュースを深掘りチャット（履歴永続化）
- 📝 ブログ記事を自動生成（1000〜1500字）
- 💾 Word（.docx）でダウンロード／指定フォルダへ直接保存（PC）／共有シート経由でファイルApp等に保存（iPhone）
- 📲 **PWA対応**：ホーム画面に追加してアプリのように使える
- 🌓 ライト/ダークモード自動切替

## ローカルで動かす

```bash
npm install
npm run dev
```

ブラウザで `http://localhost:5173` を開く。

## Vercelでデプロイする手順

### 1. GitHubリポジトリを作成

```bash
cd news-archiver
git init
git add .
git commit -m "initial"
git remote add origin https://github.com/あなたのユーザー名/news-archiver.git
git branch -M main
git push -u origin main
```

### 2. Vercelで公開

1. [vercel.com](https://vercel.com) にGitHubアカウントでサインアップ
2. 「Add New Project」→ 先ほどのリポジトリを選択
3. Framework Preset は **Vite** が自動検出される
4. 「Deploy」ボタンを押す
5. 数十秒で `https://news-archiver-xxxx.vercel.app` のようなURLが発行される

### 3. 利用者の手順

公開URLにアクセスしたユーザーは：

1. 起動時に分野を選択
2. ⚙️設定から **自分のAnthropic APIキー** を貼り付け（[console.anthropic.com](https://console.anthropic.com/) で発行）
3. 「今日のニュースを取得」ボタンを押す

APIキーは各ユーザーのブラウザ内（localStorage）のみに保存され、サーバーには送られません。

## iPhoneでアプリのように使う（PWA）

1. **iPhoneのSafari**でVercelのURLを開く（Chromeアプリ経由ではダメ、Safariが必須）
2. 画面下部に「ホーム画面に追加できます」というバナーが出る
3. Safariの**共有ボタン（↑）** → 「**ホーム画面に追加**」をタップ
4. ホーム画面にアイコンができる。タップするとフルスクリーンでアプリとして起動

### PWAでできること・できないこと

| 機能 | 状態 |
|------|------|
| ホーム画面アイコン・全画面表示 | ✅ |
| オフライン起動（アプリシェルのみ） | ✅ |
| ニュースアーカイブ閲覧（オフライン） | ✅ |
| ニュース取得・深掘り（オンライン必要） | ✅ |
| Word保存 | ✅ 共有シート経由でファイルApp等へ |
| デスクトップフォルダ直接保存 | ❌ iOSは非対応（PCのみ） |

## App Storeで配布したい場合（Phase B）

PWAで運用してみて、もっと本格的にしたくなったら**Capacitor**で同じコードをiOSアプリにラップできます：

```bash
npm install @capacitor/core @capacitor/ios @capacitor/cli
npx cap init
npx cap add ios
npm run build
npx cap copy
npx cap open ios
```

Xcodeで開いて署名・ビルドすればApp Storeに出せます。Apple Developer Program（年99 USD）への登録が必要です。

## 分野を追加する

`src/lib/presets.js` の `PRESETS` 配列に新しいオブジェクトを追加。利用者側でも「カスタム分野（自由設定）」から動的に追加できます。

## ファイル構成

```
news-archiver/
├── index.html
├── package.json
├── vite.config.js
├── vercel.json
├── public/
│   ├── manifest.json         # PWA設定
│   ├── sw.js                 # Service Worker（オフライン）
│   ├── icon.svg
│   ├── icon-192.png
│   ├── icon-512.png
│   ├── icon-512-maskable.png
│   ├── icon-1024.png
│   └── apple-touch-icon.png  # iOS用
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── lib/
    │   ├── presets.js
    │   ├── api.js
    │   ├── storage.js
    │   └── docx.js
    └── components/
        ├── PresetPicker.jsx
        ├── SettingsModal.jsx
        ├── Dashboard.jsx
        ├── DetailPanel.jsx
        ├── BlogModal.jsx
        └── InstallBanner.jsx  # iOS用「ホーム画面に追加」案内
```

## ライセンス

MIT
