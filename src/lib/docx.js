import { Document, Packer, Paragraph, TextRun, HeadingLevel, ExternalHyperlink } from "docx";
import { saveFileToFolder } from "./storage.js";

function todayStr() {
  return new Date().toLocaleDateString("ja-JP", { year: "numeric", month: "2-digit", day: "2-digit" });
}

export async function buildAndSaveDocx(blog, news, folderHandle) {
  const bodyParagraphs = blog.body.split("\n").filter(l => l.trim()).map(line => {
    if (line.startsWith("## ")) {
      return new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: line.replace(/^## /, ""), bold: true, size: 26 })] });
    }
    return new Paragraph({ spacing: { after: 160 }, children: [new TextRun({ text: line, size: 22 })] });
  });

  const doc = new Document({
    styles: {
      default: { document: { run: { font: "Arial", size: 22 } } },
      paragraphStyles: [
        { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
          run: { size: 36, bold: true, color: "085041" }, paragraph: { spacing: { before: 240, after: 200 }, outlineLevel: 0 } },
        { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
          run: { size: 26, bold: true, color: "0C447C" }, paragraph: { spacing: { before: 280, after: 120 }, outlineLevel: 1 } },
      ]
    },
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } } },
      children: [
        new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: blog.title, bold: true, size: 36 })] }),
        new Paragraph({ spacing: { after: 120 }, children: [
          new TextRun({ text: "カテゴリ：" + news.category + "　|　出典：" + news.source + "　|　" + (news.published_at || todayStr()), color: "888888", size: 18 })
        ]}),
        ...(news.url ? [new Paragraph({ spacing: { after: 400 }, children: [
          new TextRun({ text: "元記事：", color: "888888", size: 18 }),
          new ExternalHyperlink({ link: news.url, children: [new TextRun({ text: news.url, style: "Hyperlink", size: 18 })] }),
        ]})] : []),
        new Paragraph({ spacing: { after: 200 }, children: [new TextRun({ text: "" })] }),
        ...bodyParagraphs,
        new Paragraph({ spacing: { before: 400 }, children: [new TextRun({ text: "News Archiver | " + todayStr() + " 生成", color: "AAAAAA", size: 16 })] }),
      ]
    }]
  });

  const blob = await Packer.toBlob(doc);
  const buffer = await blob.arrayBuffer();
  const filename = todayStr().replace(/\//g, "-") + "_" + blog.title.slice(0, 20).replace(/[\\/:*?"<>|]/g, "") + ".docx";

  if (folderHandle) {
    await saveFileToFolder(folderHandle, filename, buffer);
    return { filename, saved: true };
  }

  // iOS / モバイルなど Web Share API が使える環境は共有シート経由
  // → ユーザーが「ファイルに保存」「Drive に保存」等を選べる
  const file = new File([blob], filename, { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: blog.title });
      return { filename, saved: true, shared: true };
    } catch (e) {
      // ユーザーがキャンセルした場合は何もしない
      if (e.name === "AbortError") return { filename, saved: false, cancelled: true };
      // それ以外は下のダウンロードフォールバックへ
    }
  }

  // デスクトップ：通常ダウンロード
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(url); document.body.removeChild(a); }, 1000);
  return { filename, saved: false };
}
