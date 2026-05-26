// Anthropic Claude API クライアント
// ユーザーが自分のAPIキーを設定する形式（フロントエンドのみで完結）
// 注：dangerouslyAllowBrowser相当の挙動だが、各自のキーなので安全

const MODEL = "claude-sonnet-4-20250514";

export async function readBody(res) {
  try { const buf = await res.arrayBuffer(); return new TextDecoder().decode(buf); } catch {}
  try {
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let t = "";
    while (true) { const { done, value } = await reader.read(); if (done) break; t += dec.decode(value, { stream: true }); }
    return t + dec.decode();
  } catch {}
  return await res.text();
}

export function extractJSON(txt) {
  let s = txt.replace(/```json|```/gi, "").trim();
  const a = s.indexOf("{"), b = s.lastIndexOf("}");
  if (a === -1 || b === -1) throw new Error("JSON未検出");
  s = s.slice(a, b + 1);
  try { return JSON.parse(s); } catch {
    const c = s.lastIndexOf("},");
    if (c > 0) { try { return JSON.parse(s.slice(0, c + 1) + "]}"); } catch {} }
    throw new Error("JSONパース失敗");
  }
}

export async function callClaude(apiKey, initMessages, system, useSearch = false) {
  if (!apiKey) throw new Error("APIキーが設定されていません。右上の設定からキーを入力してください。");

  let msgs = [...initMessages];
  const tools = useSearch ? [{ type: "web_search_20250305", name: "web_search" }] : undefined;

  for (let turn = 0; turn < 8; turn++) {
    const payload = { model: MODEL, max_tokens: 4000, messages: msgs };
    if (system) payload.system = system;
    if (tools)  payload.tools  = tools;

    let rawText = "";
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true",
        },
        body: JSON.stringify(payload),
      });
      rawText = await readBody(res);
      if (!res.ok) throw new Error("HTTP " + res.status + " | " + rawText.slice(0, 300));
    } catch (e) { throw new Error(e.message || String(e)); }

    let data;
    try { data = JSON.parse(rawText); }
    catch { throw new Error("JSONパース失敗 | " + rawText.slice(0, 300)); }

    if (data.error) throw new Error((data.error.type || "ERR") + ": " + (data.error.message || JSON.stringify(data.error)));

    const stopReason = data.stop_reason;
    const content = data.content || [];

    if (stopReason === "end_turn" || stopReason === "stop") {
      const text = content.filter(b => b.type === "text").map(b => b.text).join("");
      if (!text) throw new Error("テキストなし");
      return text;
    }
    if (stopReason === "tool_use") {
      msgs.push({ role: "assistant", content });
      const results = content.filter(b => b.type === "tool_use").map(b => ({ type: "tool_result", tool_use_id: b.id, content: "completed" }));
      msgs.push({ role: "user", content: results });
      continue;
    }
    const text = content.filter(b => b.type === "text").map(b => b.text).join("");
    if (text) return text;
    throw new Error("想定外 stop_reason: " + stopReason);
  }
  throw new Error("ループ上限超過");
}
