// 分野ごとに名前空間を分けたlocalStorageラッパー
export function makeStore(scope) {
  const ns = "na_" + scope + "_";
  return {
    get(key) {
      try { const v = localStorage.getItem(ns + key); return v ? JSON.parse(v) : null; }
      catch { return null; }
    },
    set(key, val) {
      try { localStorage.setItem(ns + key, JSON.stringify(val)); }
      catch {}
    },
    remove(key) {
      try { localStorage.removeItem(ns + key); } catch {}
    },
  };
}

// グローバル設定（APIキー・選択中分野など）
export const globalStore = {
  get(key) {
    try { const v = localStorage.getItem("na_global_" + key); return v ? JSON.parse(v) : null; }
    catch { return null; }
  },
  set(key, val) {
    try { localStorage.setItem("na_global_" + key, JSON.stringify(val)); } catch {}
  },
};

// フォルダハンドル保存（IndexedDB）
export const folderDB = {
  async _open() {
    return new Promise((res, rej) => {
      const req = indexedDB.open("na_folder_db", 1);
      req.onupgradeneeded = e => e.target.result.createObjectStore("handles");
      req.onsuccess = e => res(e.target.result);
      req.onerror = rej;
    });
  },
  async save(scope, handle) {
    const db = await this._open();
    return new Promise((res, rej) => {
      const tx = db.transaction("handles", "readwrite");
      tx.objectStore("handles").put(handle, "save_" + scope);
      tx.oncomplete = res; tx.onerror = rej;
    });
  },
  async load(scope) {
    const db = await this._open();
    return new Promise((res) => {
      const tx = db.transaction("handles", "readonly");
      const req = tx.objectStore("handles").get("save_" + scope);
      req.onsuccess = e => res(e.target.result || null);
      req.onerror = () => res(null);
    });
  },
};

export async function pickSaveFolder(scope) {
  if (!window.showDirectoryPicker) throw new Error("このブラウザはフォルダ選択に非対応です（Chrome推奨）");
  const handle = await window.showDirectoryPicker({ mode: "readwrite", startIn: "desktop" });
  await folderDB.save(scope, handle);
  return handle;
}

export async function saveFileToFolder(handle, filename, buffer) {
  let perm = await handle.queryPermission({ mode: "readwrite" });
  if (perm !== "granted") perm = await handle.requestPermission({ mode: "readwrite" });
  if (perm !== "granted") throw new Error("フォルダへのアクセスが許可されませんでした");
  const fh = await handle.getFileHandle(filename, { create: true });
  const writable = await fh.createWritable();
  await writable.write(buffer);
  await writable.close();
}
