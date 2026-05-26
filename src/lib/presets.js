// 分野プリセット — ここに追加すれば起動画面の選択肢が増える
// 各分野は固有のキーを持ち、ストレージはキーで分離される

export const PRESETS = [
  {
    key: "aquarium",
    name: "水族館・海洋生物",
    emoji: "🐟",
    description: "水族館スタッフ・海洋生物に興味がある方向け",
    categories: ["保全・環境", "研究・発見", "施設・展示", "新種・希少種", "イベント・政策", "気候・海洋変動", "飼育・繁殖", "企画インスピレーション"],
    curatorRole: "professional news curator for aquarium staff, especially for an exhibit planning team",
    mustInclude: [
      "New species discoveries / major taxonomic findings",
      "Major biological or scientific breakthroughs (marine or aquatic life)",
      "Captive husbandry or breeding breakthroughs — HIGH PRIORITY",
    ],
    alsoInclude: [
      "Overseas aquarium/ocean news (preferred over Japan domestic)",
      "Innovative exhibit concepts, immersive tech, visitor engagement",
      "企画インスピレーション: trending exhibitions, events, installations, or experiences from ANY field (art, music, tech, food, sports, architecture, theme parks, museums)",
      "Important regulatory changes, CITES updates, conservation laws",
    ],
    searchTopicsJa: "新種発見、海洋生物学のブレークスルー、飼育・繁殖の成果、世界の水族館の革新的な展示、他分野からの企画インスピレーション、重要な規制",
    expertRole: "marine biology and aquarium expert",
  },
  {
    key: "astronomy",
    name: "天文・宇宙",
    emoji: "🔭",
    description: "天文ファン・宇宙開発に興味がある方向け",
    categories: ["天体観測", "宇宙探査", "宇宙論", "ロケット・打上げ", "天文写真・現象", "新発見", "産業・政策", "サイエンスコミュニケーション"],
    curatorRole: "professional news curator for astronomy enthusiasts and science communicators",
    mustInclude: [
      "Major astronomical discoveries (exoplanets, black holes, cosmological findings)",
      "New observations from telescopes (JWST, Hubble, ALMA, etc.)",
      "Important space missions and milestones",
    ],
    alsoInclude: [
      "Upcoming celestial events visible from Japan",
      "Rocket launches and space industry news worldwide",
      "Innovative science communication / planetarium programs",
      "Space policy and international collaboration",
    ],
    searchTopicsJa: "天体観測、宇宙探査、新発見、ロケット打ち上げ、天文現象、宇宙産業",
    expertRole: "astronomy and astrophysics expert",
  },
  {
    key: "art",
    name: "アート・現代美術",
    emoji: "🎨",
    description: "美術館スタッフ・アートに関わる方向け",
    categories: ["展覧会", "アーティスト", "美術館・施設", "市場・オークション", "メディアアート", "建築・空間", "政策・教育", "他分野横断"],
    curatorRole: "professional news curator for art professionals and curators",
    mustInclude: [
      "Major exhibition openings worldwide",
      "Significant artist news, awards, retrospectives",
      "Notable museum acquisitions or transformations",
    ],
    alsoInclude: [
      "Overseas art news (preferred over Japan domestic)",
      "Innovative exhibition design, immersive installations",
      "Cross-disciplinary inspiration (science, tech, performance)",
      "Art policy and education initiatives",
    ],
    searchTopicsJa: "展覧会、アーティストニュース、美術館動向、メディアアート、アート市場、建築",
    expertRole: "contemporary art and museum curation expert",
  },
  {
    key: "tech",
    name: "テクノロジー・AI",
    emoji: "💻",
    description: "エンジニア・AI研究者・プロダクト担当者向け",
    categories: ["AI・機械学習", "プロダクト・サービス", "研究論文", "スタートアップ", "規制・倫理", "ハードウェア", "セキュリティ", "開発者ツール"],
    curatorRole: "professional news curator for software engineers and AI practitioners",
    mustInclude: [
      "Major AI/ML breakthroughs and model releases",
      "Significant tech product launches",
      "Influential research papers (arXiv, conferences)",
    ],
    alsoInclude: [
      "Startup funding rounds and acquisitions",
      "AI regulation and ethics developments",
      "Important developer tools and frameworks",
      "Security incidents and vulnerabilities",
    ],
    searchTopicsJa: "AI、機械学習、新製品、研究論文、スタートアップ、規制、セキュリティ",
    expertRole: "software engineering and AI research expert",
  },
  {
    key: "custom",
    name: "カスタム分野（自由設定）",
    emoji: "✨",
    description: "好きな分野を自分で設定する",
    isCustom: true,
  },
];

export function buildSystemPrompt(preset) {
  const mustList  = (preset.mustInclude || []).map(s => "- " + s).join("\n");
  const alsoList  = (preset.alsoInclude || []).map(s => "- " + s).join("\n");
  const catLine   = (preset.categories  || []).join(", ");
  return `You are a ${preset.curatorRole}. Use web search to find the latest real news. Select 8 items following these priorities:

MUST INCLUDE if available:
${mustList}

ALSO INCLUDE:
${alsoList}

CATEGORIES (pick exactly one):
${catLine}

RULES:
- Every item must be a completely DIFFERENT topic
- Search in both Japanese and English
- Find the real source URL for every item
- Prioritize overseas news that Japanese readers rarely encounter

Return ONLY valid JSON (no markdown, no extra text):
{"news":[{"title":"日本語タイトル30字以内","summary":"日本語要約120字以内","category":"カテゴリ","source":"媒体名","region":"地域","published_at":"YYYY/MM/DD","url":"実際のURL"}]}`;
}

export function buildSearchUserMsg(preset, today, excludeLine) {
  return `Today is ${today}. Search the web in Japanese and English for fresh news (past 7 days) covering: ${preset.searchTopicsJa}. Prioritize overseas news. Each item must be a completely different topic. Find real URLs for each.${excludeLine}\n\nReturn 8 items as JSON.`;
}
