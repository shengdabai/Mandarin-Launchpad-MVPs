"use strict";

const STORE_KEY = "mandarin-field-lab-v1";
const DRAFT_KEY = STORE_KEY + "-drafts";
const PAGE_SIZE = 5;
const LARGE_DATA_CAP = 25;

const products = [
  { id: "flow", glyph: "流", no: "01", name: "Flow Decoder", cn: "自然语流解码", problem: "I understand the transcript, but normal speech becomes a blur.", scores: [5, 4, 5], verdict: "真需求 · 中高置信" },
  { id: "tone", glyph: "声", no: "02", name: "Tone Mirror", cn: "声调镜", problem: "I can repeat a word, but I cannot hear or keep its tones in a sentence.", scores: [4, 4, 4], verdict: "真需求 · 中高置信" },
  { id: "talk", glyph: "话", no: "03", name: "Talk Rehearsal", cn: "对话排练", problem: "The words disappear when a real person starts talking.", scores: [4, 4, 4], verdict: "真需求 · 中高置信" },
  { id: "fixbook", glyph: "改", no: "04", name: "Fixbook", cn: "纠错复用本", problem: "I receive corrections, then make the same mistake next week.", scores: [4, 3, 4], verdict: "有条件成立 · 中置信" },
  { id: "sentence", glyph: "序", no: "05", name: "Sentence Forge", cn: "语序锻造", problem: "My sentence is understandable, but it still sounds translated from English.", scores: [4, 3, 4], verdict: "真需求 · 中置信" },
  { id: "hanzi", glyph: "字", no: "06", name: "Hanzi Hooks", cn: "汉字记忆钩", problem: "I recognise the character today and lose it tomorrow.", scores: [5, 3, 5], verdict: "真需求 · 中高置信" },
  { id: "bridge", glyph: "桥", no: "07", name: "Content Bridge", cn: "原生内容桥", problem: "Graded readers are easy; native content is suddenly a wall.", scores: [4, 3, 4], verdict: "真需求 · 中高置信" },
  { id: "cards", glyph: "卡", no: "08", name: "Context Cards", cn: "情境词卡", problem: "I know the card, but I cannot retrieve the word when I need it.", scores: [4, 2, 5], verdict: "有条件成立 · 中置信" },
  { id: "next", glyph: "步", no: "09", name: "Next 15", cn: "下一步规划", problem: "I have ten resources and no idea what to do in the next 15 minutes.", scores: [4, 2, 3], verdict: "有条件成立 · 中置信" },
  { id: "proof", glyph: "证", no: "10", name: "Proof of Progress", cn: "能力证据", problem: "My streak is alive, but I cannot tell whether my Chinese changed.", scores: [4, 2, 4], verdict: "有条件成立 · 中置信" }
];

const flowPhrases = [
  { phrase: "你最近工作忙不忙？", chunks: ["你最近", "工作", "忙不忙"], pinyin: ["nǐ zuìjìn", "gōngzuò", "máng bu máng"], context: "Colleague small talk before a standup" },
  { phrase: "这个方案我们明天再讨论一下。", chunks: ["这个方案", "我们明天", "再讨论一下"], pinyin: ["zhège fāng'àn", "wǒmen míngtiān", "zài tǎolùn yíxià"], context: "Project planning call" },
  { phrase: "麻烦把会议纪要发我邮箱。", chunks: ["麻烦", "把会议纪要", "发我邮箱"], pinyin: ["máfan", "bǎ huìyì jìyào", "fā wǒ yóuxiāng"], context: "Following up after a client sync" },
  { phrase: "我下班以后想去超市买点水果。", chunks: ["我下班以后", "想去超市", "买点水果"], pinyin: ["wǒ xiàbān yǐhòu", "xiǎng qù chāoshì", "mǎi diǎn shuǐguǒ"], context: "After-work errands" },
  { phrase: "不好意思，刚才网络有点卡。", chunks: ["不好意思", "刚才网络", "有点卡"], pinyin: ["bù hǎoyìsi", "gāngcái wǎngluò", "yǒudiǎn kǎ"], context: "Remote video call audio hiccup" },
  { phrase: "这周的进度比预计快了一点。", chunks: ["这周的进度", "比预计", "快了一点"], pinyin: ["zhè zhōu de jìndù", "bǐ yùjì", "kuài le yìdiǎn"], context: "Weekly status update" },
  { phrase: "如果时间来不及，我们可以改到下周。", chunks: ["如果时间来不及", "我们可以", "改到下周"], pinyin: ["rúguǒ shíjiān láibují", "wǒmen kěyǐ", "gǎi dào xià zhōu"], context: "Rescheduling a deadline" }
];

const tonePairs = [
  { word: "买", pinyin: "mǎi", meaning: "buy", tone: 3, contrast: "卖", contrastPinyin: "mài", contrastMeaning: "sell", contrastTone: 4, sentence: "我想买，不想卖。" },
  { word: "鱼", pinyin: "yú", meaning: "fish", tone: 2, contrast: "雨", contrastPinyin: "yǔ", contrastMeaning: "rain", contrastTone: 3, sentence: "下雨天在家煮鱼。" },
  { word: "汤", pinyin: "tāng", meaning: "soup", tone: 1, contrast: "糖", contrastPinyin: "táng", contrastMeaning: "sugar", contrastTone: 2, sentence: "这碗汤不要加糖。" },
  { word: "练习", pinyin: "liànxí", meaning: "practice", tone: 4, contrast: "联系", contrastPinyin: "liánxì", contrastMeaning: "contact", contrastTone: 2, sentence: "练习完记得联系我。" },
  { word: "通知", pinyin: "tōngzhī", meaning: "notify", tone: 1, contrast: "同事", contrastPinyin: "tóngshì", contrastMeaning: "colleague", contrastTone: 2, sentence: "请通知每一位同事。" },
  { word: "书", pinyin: "shū", meaning: "book", tone: 1, contrast: "熟", contrastPinyin: "shú", contrastMeaning: "familiar", contrastTone: 2, sentence: "这本书我很熟。" },
  { word: "经理", pinyin: "jīnglǐ", meaning: "manager", tone: 3, contrast: "经历", contrastPinyin: "jīnglì", contrastMeaning: "experience", contrastTone: 4, sentence: "经理分享了他的经历。" }
];

const scenarios = [
  { title: "A colleague invites you to dinner", prompt: "Decline politely, give a brief reason, and suggest another day.", scaffold: ["谢谢你邀请我", "不过今天…", "要不我们周…？"], sample: "谢谢你邀请我，不过今天我得加班。要不我们周五一起吃饭？" },
  { title: "Your delivery is late", prompt: "Ask when it will arrive without sounding aggressive.", scaffold: ["你好，我想问一下", "大概什么时候", "麻烦你了"], sample: "你好，我想问一下我的快递大概什么时候能到？麻烦你了。" },
  { title: "You missed part of a sentence", prompt: "Interrupt naturally and ask the speaker to repeat more slowly.", scaffold: ["不好意思", "刚才那句", "可以说慢一点吗"], sample: "不好意思，刚才那句我没听清楚，可以再说慢一点吗？" },
  { title: "Reschedule a project check-in", prompt: "Explain an unexpected conflict and propose a new time window.", scaffold: ["不好意思，今天下午", "有个临时会议", "改到明天上午可以吗"], sample: "不好意思，今天下午有个临时会议，我们把沟通改到明天上午十点可以吗？" },
  { title: "Update a client on a short delay", prompt: "Apologize briefly, state what remains, and give a clear cutoff.", scaffold: ["抱歉让您久等了", "还差最后一项核对", "今天下班前发给您"], sample: "抱歉让您久等了，材料还差最后一项核对，今天下班前一定发给您。" },
  { title: "Order coffee with preferences", prompt: "Ask for a hot latte with oat milk, less sugar, to go.", scaffold: ["你好，我要一杯热拿铁", "换成燕麦奶，少糖", "带走，谢谢"], sample: "你好，我要一杯热拿铁，换成燕麦奶，少糖，带走，谢谢。" }
];

const sentenceTasks = [
  { english: "I went to the coast by train last year.", chunks: ["我", "去年", "坐火车", "去了", "海边"], answer: "我去年坐火车去了海边", note: "Time comes early; the manner comes before the main verb; destination follows 去." },
  { english: "She has already studied Chinese for three years.", chunks: ["她", "已经", "学", "三年", "中文", "了"], answer: "她已经学三年中文了", note: "已经 frames the duration; sentence-final 了 marks the current new state." },
  { english: "Could you speak a little more slowly?", chunks: ["你", "可以", "说", "慢一点", "吗"], answer: "你可以说慢一点吗", note: "The degree phrase 慢一点 follows the verb 说." },
  { english: "Please send the meeting notes to me before Friday.", chunks: ["请", "周五之前", "把", "会议纪要", "发给我"], answer: "请周五之前把会议纪要发给我", note: "Time boundary comes before the 把-object phrase; 把 places the affected object before the verb." },
  { english: "I usually listen to a podcast on the subway.", chunks: ["我", "平时", "在地铁上", "听", "播客"], answer: "我平时在地铁上听播客", note: "Habitual time and location (在地铁上) both precede the main verb." },
  { english: "Because the road was congested, I arrived ten minutes late.", chunks: ["因为", "路上堵车", "我", "迟到了", "十分钟"], answer: "因为路上堵车我迟到了十分钟", note: "Cause precedes result; duration complement (十分钟) follows 迟到了." },
  { english: "We have not confirmed the final schedule yet.", chunks: ["我们", "还", "没确认", "最终的", "日程"], answer: "我们还没确认最终的日程", note: "还没 negates an expected completion; modifiers with 的 stay directly before the noun." }
];

const hanziItems = [
  { char: "晴", pinyin: "qíng", meaning: "clear / sunny", parts: "日 sun + 青 sound clue", contrast: "情 qíng · feeling", cue: "A clear day shows the sun 日." },
  { char: "请", pinyin: "qǐng", meaning: "please / invite", parts: "讠speech + 青 sound clue", contrast: "清 qīng · clear", cue: "A polite request uses speech 讠." },
  { char: "喝", pinyin: "hē", meaning: "to drink", parts: "口 mouth + 曷 sound clue", contrast: "渴 kě · thirsty", cue: "Drinking uses the mouth 口; thirst needs water 氵." },
  { char: "休", pinyin: "xiū", meaning: "to rest", parts: "亻person + 木 tree", contrast: "体 tǐ · body", cue: "A person leans against a tree." },
  { char: "准", pinyin: "zhǔn", meaning: "accurate / prepare", parts: "冫ice + 隹 bird", contrast: "谁 shuí · who", cue: "Precision 准 starts with sharp ice 冫; 谁 asks with speech 讠." },
  { char: "议", pinyin: "yì", meaning: "discuss / meeting", parts: "讠speech + 义 meaning", contrast: "仪 yí · ceremony", cue: "A meeting 会议 uses speech 讠 to align meaning 义." },
  { char: "改", pinyin: "gǎi", meaning: "to change / revise", parts: "己 self + 攵 action", contrast: "放 fàng · release", cue: "Revising 改 means acting 攵 directly on your own 己 draft." }
];

const commonChars = new Set("的一是在不了有人我他这中大来上个们到说国为子和你地出道也时年得就那要下以生会自着去之过家学对可她里后小么心多天而能好都然没日于起还发成事只作当想看文无开手十用主行方又如前所本见经头面公同三已老从动两长知民样现分将外但身些与高意把法回明问力工等名次门间常其并位再很新因定被".split(""));

const planCatalog = {
  listening: ["Decode one 10–20 second native phrase", "Write what you hear before opening subtitles", "Replay once at natural speed"],
  tones: ["Contrast one tone pair", "Record the pair inside a short phrase", "Note the weakest transition"],
  speaking: ["Choose one real scenario", "Speak for 30 seconds with a scaffold", "Repeat without the scaffold"],
  grammar: ["Rebuild three sentences from chunks", "Explain one word-order choice", "Say a new sentence with the same frame"],
  characters: ["Retrieve five confusable characters", "Name one component hook for each", "Use two in a real message"]
};

const TOP_OFFERS = [
  {
    id: "scenario-lesson",
    price: "$119",
    title: "Business Chinese Scenario Lesson",
    summary: "1-on-1 live rehearsal on your real meetings, natural-speed listening calibration, and a personal Fixbook deck.",
    cta: "Book $119 scenario lesson"
  },
  {
    id: "corporate-briefing",
    price: "$490",
    title: "Corporate Briefing",
    summary: "Executive team briefing and practical Mandarin communication playbook for teams working with Chinese partners.",
    cta: "Request $490 briefing"
  },
  {
    id: "trial-loss-audit",
    price: "$79",
    title: "School Trial-Loss Audit",
    summary: "Focused diagnostic for Mandarin schools losing trial learners at early tone, listening, or onboarding friction.",
    cta: "Order $79 trial audit"
  }
];

const BOTTLENECK_ROUTING = {
  listening: {
    label: "Listening bottleneck",
    headline: "Move from slow browser TTS to live native-speed calibration.",
    why: "When transcripts feel easy but real meetings blur, live chunk-by-chunk feedback closes the gap fastest.",
    recommendedOfferId: "scenario-lesson",
    packSlug: "flow-listening-pack",
    packTitle: "Waffo Flow Listening Drill Pack"
  },
  tones: {
    label: "Tone control bottleneck",
    headline: "Lock in tone transitions inside real phrases before habits harden.",
    why: "Minimal-pair self-recording exposes contrast gaps; live coaching fixes pitch drift inside full workplace sentences.",
    recommendedOfferId: "scenario-lesson",
    packSlug: "tone-mirror-pack",
    packTitle: "Waffo Tone Contrast Pack"
  },
  speaking: {
    label: "Live speaking bottleneck",
    headline: "Transfer 30-second solo rehearsal into real high-stakes calls.",
    why: "Simulations lower friction, while live scenario lessons and team briefings eliminate freezing with real counterparts.",
    recommendedOfferId: "corporate-briefing",
    packSlug: "talk-rehearsal-pack",
    packTitle: "Waffo Workplace Talk Pack"
  },
  grammar: {
    label: "Word-order bottleneck",
    headline: "Replace English-shaped phrasing with natural Mandarin chunks.",
    why: "Rebuilding sentences with live correction keeps time, manner, and 把-structures automatic under pressure.",
    recommendedOfferId: "scenario-lesson",
    packSlug: "sentence-forge-pack",
    packTitle: "Waffo Sentence Forge Pack"
  },
  characters: {
    label: "Character retention bottleneck",
    headline: "Stop losing characters between flashcards and real messages.",
    why: "Component hooks work best when paired with onboarding retention audits or targeted business reading drills.",
    recommendedOfferId: "trial-loss-audit",
    packSlug: "hanzi-hooks-pack",
    packTitle: "Waffo Hanzi Hooks Pack"
  }
};

const defaultState = {
  completed: {},
  fixes: [
    { original: "我昨天去过超市。", corrected: "我昨天去了超市。", reason: "过 marks experience; 了 marks this completed event.", source: "Teacher", created: "Sample" }
  ],
  cards: [
    { sentence: "开会前我得先准备一下。", target: "准备", meaning: "to prepare", due: 0, interval: 1 }
  ],
  proofs: [],
  weakArea: "listening",
  lastPlan: null
};

let recoverySnapshot = null;
let recoveryWarning = "";
const recoveryKey = STORE_KEY + "-recovery-" + Date.now();
let state = loadState();
let currentRoute = location.hash.slice(1) || "home";
if (!products.some((product) => product.id === currentRoute)) currentRoute = "home";

let toastTimer = null;
let recordingSession = null;
let recordingUrl = null;
let recordingAudio = null;
let speechRequestId = 0;
let activeAbortController = null;
let talkTimer = null;
let advanceTimer = null;

let flowQuestion = 0;
let flowTranscriptLevel = 0;
let toneQuestion = 0;
let talkQuestion = 0;
let sentenceQuestion = 0;
let sentenceAnswer = [];
let hanziQuestion = 0;

const bankCompleted = {
  flow: new Set(),
  tone: new Set(),
  talk: new Set(),
  sentence: new Set(),
  hanzi: new Set()
};

const uiFilters = {
  fixbook: { query: "", page: 1 },
  cards: { query: "", page: 1 },
  proof: { query: "", page: 1 }
};

let lastEvidenceTrigger = null;

const view = document.querySelector("#view");
const nav = document.querySelector("#product-nav");
const routeKicker = document.querySelector("#route-kicker");

/* ==========================================================================
   Safe DOM Helpers (zero raw HTML string sinks)
   ========================================================================== */
function appendChildren(parent, children) {
  for (const child of children) {
    if (child === null || child === undefined || child === false || child === true) continue;
    if (Array.isArray(child)) {
      appendChildren(parent, child);
    } else if (typeof child === "string" || typeof child === "number") {
      parent.appendChild(document.createTextNode(String(child)));
    } else {
      parent.appendChild(child);
    }
  }
}

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  if (props) {
    for (const [key, val] of Object.entries(props)) {
      if (val === undefined || val === null) continue;
      if (key === "className") node.className = val;
      else if (key === "textContent") node.textContent = String(val);
      else if (key === "dataset" && typeof val === "object") {
        for (const [dk, dv] of Object.entries(val)) {
          if (dv !== undefined && dv !== null) node.dataset[dk] = String(dv);
        }
      } else if (key === "attrs" && typeof val === "object") {
        for (const [ak, av] of Object.entries(val)) {
          if (av !== undefined && av !== null) node.setAttribute(ak, String(av));
        }
      } else if (key === "on" && typeof val === "object") {
        for (const [ev, fn] of Object.entries(val)) {
          if (typeof fn === "function") node.addEventListener(ev, fn);
        }
      } else if (key === "htmlFor") {
        node.htmlFor = val;
        node.setAttribute("for", val);
      } else if (key === "hidden" || key === "disabled" || key === "required" || key === "open" || key === "selected") {
        node[key] = Boolean(val);
        if (val) node.setAttribute(key, "");
      } else if (key === "id" || key === "type" || key === "value" || key === "placeholder" || key === "autocomplete" || key === "lang" || key === "href" || key === "target" || key === "rel" || key === "title" || key === "name") {
        node[key] = val;
        if (key !== "value") node.setAttribute(key, String(val));
      } else {
        node.setAttribute(key, String(val));
      }
    }
  }
  appendChildren(node, children);
  return node;
}

function replaceContent(container, ...nodes) {
  const flat = [];
  const collect = (items) => {
    for (const item of items) {
      if (item === null || item === undefined || item === false || item === true) continue;
      if (Array.isArray(item)) collect(item);
      else if (typeof item === "string" || typeof item === "number") flat.push(document.createTextNode(String(item)));
      else flat.push(item);
    }
  };
  collect(nodes);
  if (typeof container.replaceChildren === "function") {
    container.replaceChildren(...flat);
  } else {
    while (container.firstChild) container.removeChild(container.firstChild);
    for (const item of flat) container.appendChild(item);
  }
}

function renderItem(container, items, factory) {
  const nodes = items.map((item, index) => factory(item, index));
  replaceContent(container, nodes);
  return nodes;
}

function sanitizeSurrogates(value = "") {
  const str = String(value);
  if (typeof str.toWellFormed === "function") return str.toWellFormed();
  let out = "";
  for (let i = 0; i < str.length; i += 1) {
    const code = str.charCodeAt(i);
    if (code >= 0xD800 && code <= 0xDBFF) {
      const next = str.charCodeAt(i + 1);
      if (next >= 0xDC00 && next <= 0xDFFF) {
        out += str[i] + str[i + 1];
        i += 1;
      } else {
        out += "\uFFFD";
      }
    } else if (code >= 0xDC00 && code <= 0xDFFF) {
      out += "\uFFFD";
    } else {
      out += str[i];
    }
  }
  return out;
}

function escapeXML(value = "") {
  const safe = sanitizeSurrogates(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
  return Array.from(safe)
    .map((ch) => {
      const cp = ch.codePointAt(0);
      return cp > 0xFFFF ? `&#x${cp.toString(16).toUpperCase()};` : ch;
    })
    .join("");
}

function escapeMarkdownHtml(value = "") {
  return sanitizeSurrogates(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function buildZturnsgoUrl(params = {}) {
  const query = new URLSearchParams({
    ...params,
    utm_source: "mandarin-mvps",
    utm_medium: "tool",
    utm_campaign: "bottleneck"
  });
  return `https://zturnsgo.com/?${query.toString()}`;
}

/* ==========================================================================
   Persistence & Session Draft Recovery (Interrupted Operation)
   ========================================================================== */
function normalizeState(saved) {
  const base = structuredClone(defaultState);
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) return base;
  const object = (value) => value && typeof value === "object" && !Array.isArray(value);
  const strings = (item, fields) => object(item) && fields.every((key) => typeof item[key] === "string");
  const areas = ["listening", "tones", "speaking", "grammar", "characters"];
  if (object(saved.completed)) base.completed = Object.fromEntries(products.map((p) => [p.id, saved.completed[p.id] === true]));
  if (Array.isArray(saved.fixes)) base.fixes = saved.fixes.filter((item) => strings(item, ["original", "corrected", "reason", "source", "created"]));
  if (Array.isArray(saved.cards)) base.cards = saved.cards.filter((item) => strings(item, ["sentence", "target", "meaning"]) && Number.isFinite(item.due) && item.due >= 0 && Number.isFinite(item.interval) && item.interval > 0);
  if (Array.isArray(saved.proofs)) base.proofs = saved.proofs.filter((item) => strings(item, ["area", "action", "context", "created"]) && areas.includes(item.area));
  if (areas.includes(saved.weakArea)) base.weakArea = saved.weakArea;
  if (strings(saved.lastPlan, ["area", "context", "created"]) && areas.includes(saved.lastPlan.area) && Array.isArray(saved.lastPlan.tasks) && saved.lastPlan.tasks.every((task) => typeof task === "string")) base.lastPlan = saved.lastPlan;
  return base;
}

function loadState() {
  let raw = null;
  try {
    raw = localStorage.getItem(STORE_KEY);
    if (raw === null) return structuredClone(defaultState);
    const saved = JSON.parse(raw);
    const normalized = normalizeState(saved);
    if (JSON.stringify(normalized) !== JSON.stringify(saved)) {
      recoverySnapshot = raw;
      recoveryWarning = "Some saved fields needed recovery. Original data will be backed up before the next save.";
    }
    return normalized;
  } catch {
    recoverySnapshot = raw;
    recoveryWarning = "Saved data could not be loaded. Original data is preserved; a backup is required before saving.";
    return structuredClone(defaultState);
  }
}

function saveState(nextState = state) {
  try {
    if (recoverySnapshot !== null) localStorage.setItem(recoveryKey, recoverySnapshot);
    localStorage.setItem(STORE_KEY, JSON.stringify(nextState));
    state = nextState;
    recoverySnapshot = null;
    updateProgress();
    return true;
  } catch {
    const msg = "Not saved. Your input remains here; browser storage may be full or disabled.";
    showError(msg);
    showToast(msg, true);
    return false;
  }
}

function readDrafts() {
  try {
    if (typeof sessionStorage === "undefined") return {};
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function writeDrafts(drafts) {
  try {
    if (typeof sessionStorage === "undefined") return;
    const keys = Object.keys(drafts);
    if (!keys.length) sessionStorage.removeItem(DRAFT_KEY);
    else sessionStorage.setItem(DRAFT_KEY, JSON.stringify(drafts));
  } catch {
    /* Session draft storage is best-effort. */
  }
}

function saveDraftField(routeId, fieldId, value) {
  const drafts = readDrafts();
  if (!drafts[routeId] || typeof drafts[routeId] !== "object") drafts[routeId] = {};
  if (value) drafts[routeId][fieldId] = value;
  else {
    delete drafts[routeId][fieldId];
    if (!Object.keys(drafts[routeId]).length) delete drafts[routeId];
  }
  writeDrafts(drafts);
}

function getDraftField(routeId, fieldId) {
  const drafts = readDrafts();
  return drafts[routeId]?.[fieldId] ?? "";
}

function clearRouteDrafts(routeId) {
  const drafts = readDrafts();
  if (drafts[routeId]) {
    delete drafts[routeId];
    writeDrafts(drafts);
  }
  hideDraftBanner();
}

function showDraftBanner(routeId) {
  const banner = document.querySelector("#draft-banner");
  const cancelBtn = document.querySelector("#cancel-draft-restore");
  const text = document.querySelector("#draft-banner-text");
  if (!banner) return;
  banner.hidden = false;
  if (text) text.textContent = "Restored your unsaved draft from an interrupted session.";
  if (cancelBtn) {
    cancelBtn.disabled = false;
    cancelBtn.title = "Discard restored draft and clear these fields";
    cancelBtn.dataset.routeId = routeId;
  }
}

function hideDraftBanner() {
  const banner = document.querySelector("#draft-banner");
  const cancelBtn = document.querySelector("#cancel-draft-restore");
  if (banner) banner.hidden = true;
  if (cancelBtn) {
    cancelBtn.disabled = true;
    cancelBtn.title = "No active draft to cancel";
    delete cancelBtn.dataset.routeId;
  }
}

function bindDraft(routeId, fieldId, inputEl, fallbackValue = "") {
  const saved = getDraftField(routeId, fieldId);
  let restored = false;
  if (saved && saved !== fallbackValue) {
    inputEl.value = saved;
    restored = true;
  }
  inputEl.addEventListener("input", () => {
    saveDraftField(routeId, fieldId, inputEl.value);
  });
  return restored;
}

/* ==========================================================================
   Global UI State Banners (Offline, Loading, Error, Permission Denied)
   ========================================================================== */
function syncOnlineStatus() {
  const banner = document.querySelector("#offline-banner");
  if (!banner) return;
  const offline = typeof navigator !== "undefined" && navigator.onLine === false;
  banner.hidden = !offline;
}

function setLoading(active, message = "Loading Chinese voice synthesis…") {
  const banner = document.querySelector("#loading-banner");
  const label = document.querySelector("#loading-text");
  if (!banner) return;
  banner.hidden = !active;
  banner.setAttribute("aria-busy", active ? "true" : "false");
  if (label) label.textContent = message;
}

function showError(message) {
  const banner = document.querySelector("#error-banner");
  if (!banner) return;
  banner.hidden = false;
  replaceContent(
    banner,
    el("span", {}, el("strong", {}, "Error: "), message),
    el("button", {
      className: "text-button",
      type: "button",
      on: { click: clearError }
    }, "Dismiss")
  );
}

function clearError() {
  const banner = document.querySelector("#error-banner");
  if (!banner) return;
  banner.hidden = true;
  replaceContent(banner);
}

function showPermissionDenied(kind, detail = "") {
  const banner = document.querySelector("#permission-banner");
  if (!banner) return;
  const copy = kind === "microphone"
    ? "Microphone permission denied. Allow microphone access in your browser site settings to record, or continue using listening and text tools."
    : "Clipboard permission denied. Use the Download buttons below to save your JSON backup, Markdown card, or SVG card directly.";
  banner.hidden = false;
  replaceContent(
    banner,
    el("span", {}, el("strong", {}, "Permission denied: "), detail || copy),
    el("button", {
      className: "text-button",
      type: "button",
      on: { click: clearPermissionBanner }
    }, "Dismiss")
  );
}

function clearPermissionBanner() {
  const banner = document.querySelector("#permission-banner");
  if (!banner) return;
  banner.hidden = true;
  replaceContent(banner);
}

function announcePagination(text) {
  const region = document.querySelector("#pagination-live");
  if (region) region.textContent = text;
}

/* ==========================================================================
   CJK IME Composition Guard (STA-001/CJK-IME)
   ========================================================================== */
function bindImeGuard(inputEl, onEnterCommit = null) {
  let composing = false;
  inputEl.dataset.imeGuarded = "true";
  inputEl.addEventListener("compositionstart", () => { composing = true; });
  inputEl.addEventListener("compositionend", () => { composing = false; });
  inputEl.addEventListener("keydown", (event) => {
    const isImeEvent = composing || event.isComposing || event.keyCode === 229;
    if (event.key === "Enter" || event.keyCode === 13) {
      if (isImeEvent) {
        event.preventDefault();
        return;
      }
      if (typeof onEnterCommit === "function") {
        event.preventDefault();
        onEnterCommit(event);
      }
    }
  });
  return inputEl;
}

function normalizeChinese(value = "") {
  return value.replace(/[\s，。！？、,.!?]/g, "").toLowerCase();
}

function showToast(message, persistent = false) {
  const toast = document.querySelector("#toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  if (!persistent) toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2400);
}

function complete(id, message = "Practice saved on this device.", nextState = state) {
  const candidate = structuredClone(nextState);
  candidate.completed[id] = true;
  if (!saveState(candidate)) return false;
  renderNav();
  showToast(message);
  return true;
}

function updateProgress() {
  const count = products.filter((p) => state.completed[p.id]).length;
  const countEl = document.querySelector("#progress-count");
  if (countEl) countEl.textContent = `${count}/10`;
  const statusEl = document.querySelector("#progress-status");
  if (statusEl) {
    if (count === 0) {
      statusEl.dataset.state = "empty";
      statusEl.textContent = "0/10 tools tried. Pick one bottleneck to start.";
    } else if (count < products.length) {
      statusEl.dataset.state = "partial";
      statusEl.textContent = `Partial progress (${count}/10 tools tried) saved locally as a draft.`;
    } else {
      statusEl.dataset.state = "complete";
      statusEl.textContent = "10/10 tools tried. Export your study plan card.";
    }
  }
}

function renderNav() {
  renderItem(nav, products, (p) => el(
    "button",
    {
      className: "nav-item",
      type: "button",
      dataset: { route: p.id },
      attrs: currentRoute === p.id ? { "aria-current": "page" } : {},
      on: { click: () => route(p.id) }
    },
    el("span", { className: "nav-no", attrs: { "aria-hidden": "true" } }, p.glyph),
    el("span", { className: "nav-name" }, p.name),
    el("span", {
      className: `nav-done ${state.completed[p.id] ? "is-done" : ""}`,
      attrs: { "aria-label": state.completed[p.id] ? "Tried" : "Not tried" }
    })
  ));
  updateProgress();
}

function stopPractice() {
  if (talkTimer) clearInterval(talkTimer);
  talkTimer = null;
  if (advanceTimer) clearTimeout(advanceTimer);
  advanceTimer = null;
  if (activeAbortController) {
    try { activeAbortController.abort(); } catch { /* Already aborted. */ }
    activeAbortController = null;
  }
  stopActiveRecording();
  stopSpeech();
  setLoading(false);
}

function route(id) {
  stopPractice();
  clearError();
  clearPermissionBanner();
  currentRoute = products.some((p) => p.id === id) ? id : "home";
  location.hash = currentRoute;
  render();
  document.querySelector("#workspace")?.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ==========================================================================
   Shared Layout & Commercial Components
   ========================================================================== */
function createModuleHero(product, summary) {
  return el(
    "header",
    { className: "module-hero" },
    el(
      "div",
      {},
      el("p", { className: "module-code", lang: "zh-CN" }, product.cn),
      el("h1", {}, product.name)
    ),
    el(
      "div",
      {},
      el("p", { className: "module-summary" }, summary),
      el(
        "p",
        { className: "need-verdict" },
        el("strong", {}, product.verdict),
        el("br"),
        `Breadth ${product.scores[0]}/5 · Urgency ${product.scores[1]}/5 · Frequency ${product.scores[2]}/5`
      )
    )
  );
}

function createEvidenceNote(text, href) {
  return el(
    "p",
    { className: "evidence-note" },
    `Evidence boundary: ${text} `,
    el("a", { href, target: "_blank", rel: "noopener noreferrer" }, "Open source ↗")
  );
}

function createBankBar(label, currentIdx, total, completedSet, onPrev, onNext) {
  const prevBtn = el("button", {
    className: "secondary",
    type: "button",
    disabled: currentIdx <= 0,
    title: currentIdx <= 0 ? "Already on the first item in this bank" : "Previous item",
    on: { click: onPrev }
  }, "Prev");
  const nextBtn = el("button", {
    className: "secondary",
    type: "button",
    disabled: currentIdx >= total - 1,
    title: currentIdx >= total - 1 ? "Already on the last item in this bank" : "Next item",
    on: { click: onNext }
  }, "Next");
  return el(
    "div",
    { className: "bank-bar" },
    el("span", { className: "bank-progress" }, `${label} · Item ${currentIdx + 1} of ${total} (${completedSet.size}/${total} done)`),
    el("div", { className: "bank-nav" }, prevBtn, nextBtn)
  );
}

function createCommercialCtaCard(area, compact = false) {
  const safeArea = BOTTLENECK_ROUTING[area] ? area : "listening";
  const routing = BOTTLENECK_ROUTING[safeArea];
  const packUrl = buildZturnsgoUrl({ pack: routing.packSlug, utm_content: safeArea });

  const offerCards = TOP_OFFERS.map((offer) => {
    const isRec = offer.id === routing.recommendedOfferId;
    const href = buildZturnsgoUrl({ offer: offer.id, utm_content: safeArea });
    return el(
      "div",
      { className: `cta-offer ${isRec ? "is-recommended" : ""}`, dataset: { offer: offer.id } },
      el("span", { className: "section-label" }, isRec ? `Matched for ${safeArea}` : "Direct support"),
      el("strong", {}, offer.title),
      el("span", { className: "cta-price" }, offer.price),
      el("p", {}, offer.summary),
      el("a", {
        className: isRec ? "primary link-button" : "secondary link-button",
        href,
        target: "_blank",
        rel: "noopener noreferrer"
      }, `${offer.cta} ↗`)
    );
  });

  const head = el(
    "div",
    { className: "cta-head" },
    el("p", { className: "section-label" }, `ZTurnsGo next step · ${routing.label}`),
    el(compact ? "h3" : "h2", {}, routing.headline),
    el("p", { className: "muted" }, routing.why)
  );

  const foot = el(
    "div",
    { className: "cta-foot" },
    el(
      "span",
      {},
      "Self-paced option: ",
      el("a", { href: packUrl, target: "_blank", rel: "noopener noreferrer" }, `${routing.packTitle} ↗`)
    ),
    el(
      "span",
      {},
      "Direct questions: ",
      el("a", { href: "mailto:tony@zturnsgo.com" }, "tony@zturnsgo.com")
    )
  );

  return el(
    "section",
    { className: "cta-card", id: compact ? "home-cta-card" : "bottleneck-cta", attrs: { "aria-label": "Recommended ZTurnsGo coaching and study packs" } },
    head,
    el("div", { className: "cta-offers" }, offerCards),
    foot
  );
}

/* ==========================================================================
   Shared Large-Data Search + Pagination Helper (Fixbook, Cards, Proof)
   ========================================================================== */
function createPaginatedList({
  idPrefix,
  items,
  filterState,
  filterFn,
  renderRow,
  emptyText,
  emptySearchText,
  searchLabel,
  searchPlaceholder,
  capLabel
}) {
  const wrapper = el("div", { className: "paginated-collection" });
  const searchId = `${idPrefix}-search`;
  const bodyHost = el("div", { className: "paginated-body" });
  let composingSearch = false;

  const applyFilter = () => {
    filterState.query = searchInput.value;
    filterState.page = 1;
    renderBody();
  };

  const searchInput = bindImeGuard(
    el("input", {
      id: searchId,
      type: "search",
      value: filterState.query,
      placeholder: searchPlaceholder,
      autocomplete: "off",
      attrs: { "aria-label": searchLabel }
    }),
    applyFilter
  );
  searchInput.addEventListener("compositionstart", () => {
    composingSearch = true;
  });
  searchInput.addEventListener("compositionend", () => {
    composingSearch = false;
    applyFilter();
  });
  searchInput.addEventListener("input", (event) => {
    if (composingSearch || event.isComposing) return;
    applyFilter();
  });

  const toolbar = el(
    "div",
    { className: "list-toolbar" },
    el("label", { className: "sr-only", htmlFor: searchId }, searchLabel),
    searchInput
  );
  wrapper.appendChild(toolbar);
  wrapper.appendChild(bodyHost);

  function renderBody() {
    const nodes = [];
    if (items.length >= LARGE_DATA_CAP) {
      nodes.push(el(
        "p",
        { className: "cap-notice", role: "status" },
        `Large collection (${items.length} ${capLabel}): showing ${PAGE_SIZE} per page. Export a JSON backup in Proof of Progress to keep browser storage light.`
      ));
    }

    const trimmed = filterState.query.trim().toLowerCase();
    const filtered = trimmed ? items.filter((item) => filterFn(item, trimmed)) : items;
    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    if (filterState.page > totalPages) filterState.page = totalPages;
    if (filterState.page < 1) filterState.page = 1;

    const listContainer = el("div", { className: "list" });
    if (!items.length) {
      listContainer.appendChild(el("div", { className: "empty-state" }, emptyText));
    } else if (!filtered.length) {
      const clearBtn = el("button", {
        className: "text-button",
        type: "button",
        on: {
          click: () => {
            filterState.query = "";
            filterState.page = 1;
            searchInput.value = "";
            renderBody();
            searchInput.focus();
          }
        }
      }, "Clear search");
      listContainer.appendChild(el("div", { className: "empty-state" }, emptySearchText, " ", clearBtn));
    } else {
      const start = (filterState.page - 1) * PAGE_SIZE;
      const pageItems = filtered.slice(start, start + PAGE_SIZE);
      renderItem(listContainer, pageItems, renderRow);
    }
    nodes.push(listContainer);

    if (filtered.length > PAGE_SIZE || filterState.page > 1) {
      const prevDisabled = filterState.page <= 1;
      const nextDisabled = filterState.page >= totalPages;
      const prevBtn = el("button", {
        id: `${idPrefix}-prev`,
        className: "secondary",
        type: "button",
        disabled: prevDisabled,
        title: prevDisabled ? "Already on the first page" : "Previous page",
        on: {
          click: () => {
            filterState.page = Math.max(1, filterState.page - 1);
            announcePagination(`Showing page ${filterState.page} of ${totalPages} (${filtered.length} ${capLabel}).`);
            renderBody();
          }
        }
      }, "Previous");
      const nextBtn = el("button", {
        id: `${idPrefix}-next`,
        className: "secondary",
        type: "button",
        disabled: nextDisabled,
        title: nextDisabled ? "Already on the last page" : "Next page",
        on: {
          click: () => {
            filterState.page = Math.min(totalPages, filterState.page + 1);
            announcePagination(`Showing page ${filterState.page} of ${totalPages} (${filtered.length} ${capLabel}).`);
            renderBody();
          }
        }
      }, "Next");
      nodes.push(el(
        "div",
        { className: "pagination-bar", attrs: { "aria-label": `${capLabel} pagination` } },
        prevBtn,
        el("span", {}, `Page ${filterState.page} of ${totalPages} · ${filtered.length} ${capLabel}`),
        nextBtn
      ));
    }

    replaceContent(bodyHost, nodes);
  }

  renderBody();
  return wrapper;
}

/* ==========================================================================
   Route 0: Home
   ========================================================================== */
function renderHome() {
  hideDraftBanner();
  routeKicker.textContent = "Research-backed prototype · local-first";

  const productList = el("div", { className: "product-list" });
  renderItem(productList, products, (p) => el(
    "button",
    {
      className: "product-row",
      type: "button",
      dataset: { route: p.id },
      on: { click: () => route(p.id) }
    },
    el("span", { className: "row-no", attrs: { "aria-hidden": "true" } }, p.glyph),
    el("span", { className: "row-title" }, p.name, el("small", { lang: "zh-CN" }, ` · ${p.cn}`)),
    el("span", { className: "row-problem" }, p.problem),
    el(
      "span",
      { className: "scores", attrs: { "aria-label": `Breadth ${p.scores[0]}, urgency ${p.scores[1]}, frequency ${p.scores[2]}` } },
      el("span", { className: "score" }, `B${p.scores[0]}`),
      el("span", { className: "score" }, `U${p.scores[1]}`),
      el("span", { className: "score" }, `F${p.scores[2]}`)
    )
  ));

  replaceContent(
    view,
    el(
      "header",
      { className: "hero" },
      el(
        "div",
        {},
        el("p", { className: "section-label" }, "10 small products · one learning loop"),
        el("h1", {}, "Make your Chinese ", el("em", {}, "usable."))
      ),
      el(
        "div",
        { className: "hero-aside" },
        el(
          "p",
          {},
          "Most learners do not need another course. They need a bridge from ",
          el("strong", {}, "“I studied this”"),
          " to ",
          el("strong", {}, "“I can hear and say this now.”")
        ),
        el(
          "div",
          { className: "button-row" },
          el("button", { className: "primary", type: "button", attrs: { "data-start": "" }, on: { click: () => route("flow") } }, "Start with listening"),
          el("button", { className: "secondary", type: "button", dataset: { route: "next" }, on: { click: () => route("next") } }, "Build my next 15 min")
        )
      )
    ),
    el(
      "section",
      { className: "manifesto" },
      el("p", { className: "section-label" }, "The product thesis"),
      el("blockquote", {}, "Decode one real phrase. Rehearse one response. Keep one correction.")
    ),
    el(
      "section",
      { attrs: { "aria-labelledby": "product-heading" } },
      el("p", { className: "section-label", id: "product-heading" }, "The ten micro products"),
      productList
    ),
    createCommercialCtaCard(state.weakArea, true),
    el(
      "p",
      { className: "evidence-note" },
      "This ranking comes from public overseas learner discussions and visible product alternatives. It is not payment evidence. ",
      el("button", {
        className: "text-button",
        type: "button",
        id: "home-evidence",
        on: { click: (e) => openEvidence(e.currentTarget) }
      }, "Read the research limits")
    )
  );
}

/* ==========================================================================
   Speech Synthesis with Loading State & Cancellation
   ========================================================================== */
async function getChineseVoice(signal) {
  let voices = speechSynthesis.getVoices();
  if (!voices.length) {
    voices = await new Promise((resolve) => {
      let settled = false;
      let voiceTimer = null;
      const finish = () => {
        if (settled) return;
        settled = true;
        clearTimeout(voiceTimer);
        speechSynthesis.removeEventListener("voiceschanged", finish);
        signal?.removeEventListener("abort", finish);
        resolve(speechSynthesis.getVoices());
      };
      speechSynthesis.addEventListener("voiceschanged", finish, { once: true });
      signal?.addEventListener("abort", finish, { once: true });
      voiceTimer = setTimeout(finish, 700);
    });
  }
  return voices.find((voice) => voice.lang.toLowerCase().startsWith("zh")) || null;
}

async function speak(text, rate = 0.9) {
  if (!("speechSynthesis" in window)) {
    const msg = "This browser has no speech synthesis support.";
    showError(msg);
    showToast(msg);
    return;
  }
  const requestId = ++speechRequestId;
  speechSynthesis.cancel();
  if (activeAbortController) {
    try { activeAbortController.abort(); } catch { /* Already aborted. */ }
  }
  activeAbortController = typeof AbortController === "function" ? new AbortController() : null;
  setLoading(true, "Loading Chinese voice synthesis…");
  const zhVoice = await getChineseVoice(activeAbortController?.signal);
  if (requestId !== speechRequestId) return;
  setLoading(false);
  if (!zhVoice) {
    const msg = "No Chinese system voice is available. Audio practice is paused rather than using a misleading voice.";
    showError(msg);
    showToast(msg);
    return;
  }
  clearError();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "zh-CN";
  utterance.rate = rate;
  utterance.voice = zhVoice;
  speechSynthesis.speak(utterance);
}

function stopSpeech() {
  speechRequestId += 1;
  setLoading(false);
  if ("speechSynthesis" in window) speechSynthesis.cancel();
}

/* ==========================================================================
   Route 1: Flow Decoder
   ========================================================================== */
function renderFlow() {
  const product = products[0];
  const item = flowPhrases[flowQuestion % flowPhrases.length];
  const { phrase, chunks, pinyin, context } = item;
  flowTranscriptLevel = 0;
  let rate = 0.9;
  routeKicker.textContent = "Listening · segmentation · retrieval";

  const flowText = el("div", { className: "hanzi-display", id: "flow-text", lang: "zh-CN", attrs: { "aria-live": "polite" } }, "•••••••••");
  const flowPinyin = el("p", { className: "pinyin", id: "flow-pinyin", attrs: { "aria-live": "polite" } }, "Listen before you look.");
  const flowResult = el("p", { className: "result", id: "flow-result", attrs: { "aria-live": "polite" } });
  const chunkMap = el("div", { id: "chunk-map", className: "list", hidden: true });
  renderItem(chunkMap, chunks, (chunk, i) => el(
    "div",
    { className: "list-item" },
    el("strong", { lang: "zh-CN" }, chunk),
    el("p", { className: "muted chunk-pinyin", hidden: true }, pinyin[i])
  ));

  const checkHearing = () => {
    const answer = dictationInput.value;
    const ok = normalizeChinese(answer) === normalizeChinese(phrase);
    flowResult.className = `result ${ok ? "ok" : "bad"}`;
    flowResult.textContent = ok
      ? "Exact match. Now replay at 1.15× with the text hidden."
      : `Not yet. Compare by chunk: ${chunks.join(" / ")}`;
    if (ok) {
      clearError();
      bankCompleted.flow.add(flowQuestion % flowPhrases.length);
      clearRouteDrafts("flow");
      complete("flow", "Listening pass complete.");
    }
  };

  const dictationInput = bindImeGuard(
    el("input", { id: "dictation", autocomplete: "off", lang: "zh-CN", placeholder: "用中文写下来" }),
    checkHearing
  );
  const restored = bindDraft("flow", "dictation", dictationInput);
  if (restored) showDraftBanner("flow");
  else hideDraftBanner();

  const rateButtons = [0.65, 0.9, 1.15].map((r) => el("button", {
    className: `chip ${r === 0.9 ? "is-active" : ""}`,
    type: "button",
    dataset: { rate: String(r) },
    on: {
      click: (event) => {
        rate = Number(event.currentTarget.dataset.rate);
        rateButtons.forEach((btn) => btn.classList.toggle("is-active", btn === event.currentTarget));
        speak(phrase, rate);
      }
    }
  }, `${r}×`));

  const revealBtn = el("button", {
    className: "secondary",
    type: "button",
    id: "reveal-flow",
    on: {
      click: () => {
        flowTranscriptLevel = (flowTranscriptLevel + 1) % 3;
        if (flowTranscriptLevel === 1) {
          flowText.textContent = chunks.join(" / ");
          flowPinyin.textContent = "Chunk boundaries only";
        } else if (flowTranscriptLevel === 2) {
          flowText.textContent = phrase;
          flowPinyin.textContent = pinyin.join(" · ");
        } else {
          flowText.textContent = "•••••••••";
          flowPinyin.textContent = "Listen before you look.";
        }
        chunkMap.hidden = flowTranscriptLevel === 0;
        chunkMap.querySelectorAll(".chunk-pinyin").forEach((node) => { node.hidden = flowTranscriptLevel !== 2; });
      }
    }
  }, "Reveal chunks");

  const bankBar = createBankBar(
    "Phrase bank",
    flowQuestion,
    flowPhrases.length,
    bankCompleted.flow,
    () => { if (flowQuestion > 0) { stopPractice(); flowQuestion -= 1; renderFlow(); } },
    () => { if (flowQuestion < flowPhrases.length - 1) { stopPractice(); flowQuestion += 1; renderFlow(); } }
  );

  replaceContent(
    view,
    createModuleHero(product, "Slow is not the goal. Use slow playback to find the seam, then return to natural speed without the transcript."),
    el(
      "div",
      { className: "lab-grid" },
      el(
        "section",
        { className: "panel" },
        bankBar,
        el("p", { className: "section-label" }, `Context · ${context}`),
        flowText,
        flowPinyin,
        el("div", { className: "segmented", attrs: { "aria-label": "Playback speed" } }, rateButtons),
        el(
          "div",
          { className: "button-row" },
          el("button", { className: "primary", type: "button", id: "play-flow", on: { click: () => speak(phrase, rate) } }, "▶ Hear the phrase"),
          revealBtn
        ),
        el(
          "div",
          { className: "field" },
          el("label", { htmlFor: "dictation" }, "Type what you heard"),
          dictationInput
        ),
        el("button", { className: "secondary", type: "button", id: "check-flow", on: { click: checkHearing } }, "Check my hearing"),
        flowResult
      ),
      el(
        "aside",
        { className: "panel accent" },
        el("p", { className: "section-label" }, "Chunk map"),
        el("h2", {}, "Do not chase every sound."),
        chunkMap,
        el("p", { className: "muted" }, "MVP limit: browser speech is a stand-in for real recordings. A production test must use learner-selected native audio.")
      )
    ),
    createEvidenceNote(
      "Learners repeatedly report that readable text becomes opaque at normal speed; forum users compensate by pausing, transcribing and replaying short chunks.",
      "https://www.chinese-forums.com/forums/topic/36333-trying-to-improve-listening-comprehension-speed/"
    )
  );
}

/* ==========================================================================
   Route 2: Tone Mirror
   ========================================================================== */
function renderTone() {
  stopPractice();
  hideDraftBanner();
  const product = products[1];
  const pair = tonePairs[toneQuestion % tonePairs.length];
  const targetA = toneQuestion % 2 === 0;
  routeKicker.textContent = "Tone perception · record · reflect";

  const toneResult = el("p", { className: "result", id: "tone-result", attrs: { "aria-live": "polite" } });
  const choiceA = el("button", { className: "choice-button", type: "button", dataset: { toneChoice: "a" } }, `${pair.word} · ${pair.meaning}`);
  const choiceB = el("button", { className: "choice-button", type: "button", dataset: { toneChoice: "b" } }, `${pair.contrast} · ${pair.contrastMeaning}`);

  [choiceA, choiceB].forEach((button) => {
    button.addEventListener("click", () => {
      const right = (button.dataset.toneChoice === "a") === targetA;
      toneResult.className = `result ${right ? "ok" : "bad"}`;
      toneResult.textContent = right
        ? `Yes: ${targetA ? pair.pinyin : pair.contrastPinyin}. Now say the pair.`
        : "Replay. Attend to the direction of the pitch, not volume.";
      if (right) {
        bankCompleted.tone.add(toneQuestion % tonePairs.length);
        if (!complete("tone", "Tone contrast identified.")) return;
        choiceA.disabled = true;
        choiceB.disabled = true;
        advanceTimer = setTimeout(() => {
          if (currentRoute !== "tone") return;
          toneQuestion = (toneQuestion + 1) % tonePairs.length;
          renderTone();
        }, 1200);
      }
    });
  });

  const playRecordingBtn = el("button", {
    className: "secondary",
    type: "button",
    id: "play-recording",
    disabled: !recordingUrl,
    title: recordingUrl ? "Play back your local recording" : "Record a sample first to enable playback",
    attrs: { "aria-describedby": "play-recording-reason" },
    on: { click: playRecording }
  }, "Play back");

  const bankBar = createBankBar(
    "Tone pair bank",
    toneQuestion % tonePairs.length,
    tonePairs.length,
    bankCompleted.tone,
    () => { if (toneQuestion > 0) { toneQuestion -= 1; renderTone(); } },
    () => { if (toneQuestion < tonePairs.length - 1) { toneQuestion += 1; renderTone(); } }
  );

  const toneChart = el(
    "div",
    { className: "tone-chart", attrs: { "aria-label": "Five Mandarin tone contours" } },
    ["1 high", "2 rise", "3 dip", "4 fall", "0 light"].map((label) =>
      el("div", { className: "tone-bar" }, el("i", { className: "tone-line" }), el("span", {}, label))
    )
  );

  replaceContent(
    view,
    createModuleHero(product, "Train the contrast inside a meaningful word pair. Record first; machine scoring is deliberately excluded until accuracy is proven."),
    el(
      "div",
      { className: "lab-grid" },
      el(
        "section",
        { className: "panel" },
        bankBar,
        el("p", { className: "section-label" }, "Hear the contrast"),
        toneChart,
        el("p", {}, "Which word do you hear?"),
        el("button", {
          className: "primary",
          type: "button",
          id: "play-tone",
          on: { click: () => speak(targetA ? pair.word : pair.contrast, 0.72) }
        }, "▶ Play target"),
        el("div", { className: "segmented" }, choiceA, choiceB),
        toneResult
      ),
      el(
        "aside",
        { className: "panel accent" },
        el("p", { className: "section-label" }, "Your mirror"),
        el("h2", {}, "Say both. Keep the difference."),
        el("p", { className: "hanzi-display", lang: "zh-CN" }, `${pair.word} ${pair.contrast}`),
        el("p", { className: "pinyin" }, `${pair.pinyin} / ${pair.contrastPinyin}`),
        el("p", { className: "muted", lang: "zh-CN" }, `In context: ${pair.sentence}`),
        el(
          "div",
          { className: "button-row" },
          el("button", { className: "primary", type: "button", id: "record-tone", on: { click: toggleRecording } }, "● Record"),
          playRecordingBtn
        ),
        el("p", { className: "disabled-reason", id: "play-recording-reason" }, recordingUrl ? "Local sample ready for playback." : "Play back stays disabled until you capture a local sample."),
        el("p", { className: "muted", id: "record-status", attrs: { role: "status" } }, "Your recording stays in this tab and disappears on refresh.")
      )
    ),
    createEvidenceNote(
      "The repeated need is hearing and maintaining contrasts, but learner reports also challenge the reliability of app speech scores.",
      "https://www.reddit.com/r/ChineseLanguage/comments/jjn306/can_i_trust_hellochinese_speech_recognition/"
    )
  );
}

async function toggleRecording() {
  const button = view.querySelector("#record-tone");
  const status = view.querySelector("#record-status");
  if (recordingSession) {
    const session = recordingSession;
    if (session.recorder?.state === "recording") {
      button.disabled = true;
      button.textContent = "Finishing…";
      try { session.recorder.stop(); }
      catch (err) { failRecording(session, err); }
    }
    return;
  }
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder !== "function") {
    status.textContent = "Recording is not available in this browser. Use localhost in Chrome or Safari.";
    showError(status.textContent);
    return;
  }
  const session = {
    button,
    status,
    playButton: view.querySelector("#play-recording"),
    reasonEl: view.querySelector("#play-recording-reason"),
    stream: null,
    recorder: null,
    chunks: []
  };
  recordingSession = session;
  recordingAudio?.pause();
  recordingAudio = null;
  button.disabled = true;
  button.setAttribute("aria-busy", "true");
  status.textContent = "Waiting for microphone permission…";
  try {
    session.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (recordingSession !== session || !button.isConnected || currentRoute !== "tone") {
      releaseRecordingStream(session);
      if (recordingSession === session) stopActiveRecording();
      return;
    }
    const recorder = new MediaRecorder(session.stream);
    session.recorder = recorder;
    recorder.addEventListener("dataavailable", (event) => {
      if (recordingSession === session && event.data.size > 0) session.chunks.push(event.data);
    });
    recorder.addEventListener("error", (err) => failRecording(session, err));
    recorder.addEventListener("stop", () => {
      releaseRecordingStream(session);
      if (recordingSession !== session) return;
      if (!button.isConnected || currentRoute !== "tone" || !session.chunks.length) {
        failRecording(session);
        return;
      }
      try {
        const url = URL.createObjectURL(new Blob(session.chunks, { type: recorder.mimeType }));
        clearRecordingPlayback();
        recordingUrl = url;
      } catch (err) { failRecording(session, err); return; }
      recordingSession = null;
      button.disabled = false;
      button.setAttribute("aria-busy", "false");
      button.textContent = "● Record again";
      session.playButton.disabled = false;
      session.playButton.title = "Play back your local recording";
      if (session.reasonEl) session.reasonEl.textContent = "Local sample ready for playback.";
      status.textContent = "Recorded. Listen once for the shape, once for the contrast.";
      clearPermissionBanner();
      complete("tone", "Recording captured locally.");
    });
    recorder.start();
    button.disabled = false;
    button.setAttribute("aria-busy", "false");
    button.textContent = "■ Stop";
    status.textContent = "Recording… say both words naturally.";
  } catch (err) {
    failRecording(session, err);
  }
}

function releaseRecordingStream(session) {
  session.stream?.getTracks().forEach((track) => track.stop());
  session.stream = null;
}

function failRecording(session, err) {
  if (recordingSession !== session) return;
  stopActiveRecording(false);
  const message = String(err?.message || err?.name || "");
  const isDenied = /NotAllowedError|PermissionDeniedError|permission|denied/i.test(message);
  if (isDenied) showPermissionDenied("microphone");
  if (session.status.isConnected) {
    session.status.textContent = isDenied
      ? "Microphone permission denied. Check site permissions and try again. The rest of the lab still works."
      : "Recording failed. Check microphone access and try again. The rest of the lab still works.";
  }
}

function clearRecordingPlayback() {
  recordingAudio?.pause();
  recordingAudio = null;
  if (recordingUrl) URL.revokeObjectURL(recordingUrl);
  recordingUrl = null;
}

async function playRecording() {
  if (!recordingUrl) return;
  recordingAudio?.pause();
  const audio = new Audio(recordingUrl);
  recordingAudio = audio;
  try { await audio.play(); }
  catch {
    if (recordingAudio === audio) {
      const msg = "Playback failed. Try playing the recording again.";
      showError(msg);
      showToast(msg);
    }
  }
}

function stopActiveRecording(discardPlayback = true) {
  const session = recordingSession;
  recordingSession = null;
  if (session) {
    releaseRecordingStream(session);
    if (session.recorder && session.recorder.state !== "inactive") {
      try { session.recorder.stop(); } catch { /* Tracks are already released. */ }
    }
    if (session.button.isConnected) {
      session.button.disabled = false;
      session.button.setAttribute("aria-busy", "false");
      session.button.textContent = "● Record";
      session.status.textContent = "Recording stopped. Start a new recording when you are ready.";
    }
  }
  if (discardPlayback) clearRecordingPlayback();
  const playButton = view.querySelector("#play-recording");
  if (playButton) {
    playButton.disabled = !recordingUrl;
    playButton.title = recordingUrl ? "Play back your local recording" : "Record a sample first to enable playback";
  }
}

/* ==========================================================================
   Route 3: Talk Rehearsal
   ========================================================================== */
function renderTalk() {
  if (talkTimer) clearInterval(talkTimer);
  talkTimer = null;
  hideDraftBanner();
  const product = products[2];
  const idx = talkQuestion % scenarios.length;
  const scenario = scenarios[idx];
  routeKicker.textContent = "Real scenario · time pressure · scaffold fade";

  const timerDisplay = el("div", { className: "timer", id: "talk-timer" }, "30");
  const scaffoldList = el("div", { className: "list", id: "talk-scaffold" });
  renderItem(scaffoldList, scenario.scaffold, (line, index) => el(
    "div",
    { className: "list-item" },
    el("span", { className: "muted" }, `${index + 1}. `),
    el("strong", { lang: "zh-CN" }, line)
  ));

  const bankBar = createBankBar(
    "Scenario bank",
    idx,
    scenarios.length,
    bankCompleted.talk,
    () => { if (talkQuestion > 0) { talkQuestion -= 1; renderTalk(); } },
    () => { if (talkQuestion < scenarios.length - 1) { talkQuestion += 1; renderTalk(); } }
  );

  replaceContent(
    view,
    createModuleHero(product, "Rehearse the moment before it becomes social. Start with a scaffold, then remove it and try again under light time pressure."),
    el(
      "div",
      { className: "lab-grid" },
      el(
        "section",
        { className: "panel accent" },
        bankBar,
        el("p", { className: "section-label" }, "Scenario"),
        el("h2", {}, scenario.title),
        el("p", { className: "muted" }, scenario.prompt),
        timerDisplay,
        el(
          "div",
          { className: "button-row" },
          el("button", {
            className: "primary",
            type: "button",
            id: "start-talk",
            on: {
              click: () => {
                clearInterval(talkTimer);
                let remaining = 30;
                timerDisplay.classList.add("is-running");
                timerDisplay.textContent = String(remaining);
                talkTimer = setInterval(() => {
                  remaining -= 1;
                  timerDisplay.textContent = String(remaining);
                  if (remaining <= 0) {
                    clearInterval(talkTimer);
                    talkTimer = null;
                    timerDisplay.classList.remove("is-running");
                    showToast("Time. Keep the message, not perfect grammar.");
                  }
                }, 1000);
              }
            }
          }, "Start 30 seconds"),
          el("button", {
            className: "secondary",
            type: "button",
            id: "new-talk",
            on: {
              click: () => {
                talkQuestion = (talkQuestion + 1) % scenarios.length;
                renderTalk();
              }
            }
          }, "Next scenario")
        )
      ),
      el(
        "aside",
        { className: "panel" },
        el("p", { className: "section-label" }, "Scaffold — remove it"),
        scaffoldList,
        el("button", {
          className: "secondary",
          type: "button",
          id: "hide-scaffold",
          on: {
            click: (event) => {
              const hidden = scaffoldList.hidden;
              scaffoldList.hidden = !hidden;
              event.currentTarget.textContent = hidden ? "Hide scaffold" : "Show scaffold";
            }
          }
        }, "Hide scaffold"),
        el(
          "details",
          { className: "prompt-card" },
          el("summary", {}, "Compare with one possible answer"),
          el("p", { lang: "zh-CN" }, scenario.sample)
        ),
        el("p", {}, "After speaking, could you finish the job without switching to English?"),
        el(
          "div",
          { className: "segmented" },
          el("button", {
            className: "choice-button",
            type: "button",
            dataset: { talkScore: "again" },
            on: { click: () => showToast("Good diagnosis. Reveal one scaffold line and try again.") }
          }, "Not yet"),
          el("button", {
            className: "choice-button",
            type: "button",
            dataset: { talkScore: "done" },
            on: {
              click: () => {
                bankCompleted.talk.add(idx);
                complete("talk", "Conversation rehearsal logged.");
              }
            }
          }, "Yes, with effort")
        )
      )
    ),
    createEvidenceNote(
      "Learners describe years of study alongside fear, shame or freezing in live conversation. Simulation can reduce rehearsal cost, but cannot replace a human transfer test.",
      "https://www.reddit.com/r/ChineseLanguage/comments/r4q6cn/how_do_i_overcome_increasing_fear_of_speaking/"
    )
  );
}

/* ==========================================================================
   Route 4: Fixbook (with CJK IME guards, draft recovery, search & pagination)
   ========================================================================== */
function renderFixbook() {
  const product = products[3];
  routeKicker.textContent = "Correction · source · retrieval";

  const originalInput = bindImeGuard(el("input", { id: "fix-original", required: true, lang: "zh-CN", placeholder: "我昨天去过超市。" }));
  const correctedInput = bindImeGuard(el("input", { id: "fix-corrected", required: true, lang: "zh-CN", placeholder: "我昨天去了超市。" }));
  const reasonInput = bindImeGuard(el("input", { id: "fix-reason", required: true, placeholder: "过 is experience; 了 is this completed event." }));
  const sourceSelect = el(
    "select",
    { id: "fix-source" },
    ["Teacher", "Native-speaking partner", "Dictionary / reference", "AI — unverified"].map((opt) => el("option", { value: opt }, opt))
  );
  sourceSelect.value = "Teacher";

  const restored = [
    bindDraft("fixbook", "fix-original", originalInput),
    bindDraft("fixbook", "fix-corrected", correctedInput),
    bindDraft("fixbook", "fix-reason", reasonInput)
  ].some(Boolean);
  if (restored) showDraftBanner("fixbook");
  else hideDraftBanner();

  const form = el(
    "form",
    {
      id: "fix-form",
      on: {
        submit: (event) => {
          event.preventDefault();
          const correction = {
            original: originalInput.value.trim(),
            corrected: correctedInput.value.trim(),
            reason: reasonInput.value.trim(),
            source: sourceSelect.value || "Teacher",
            created: new Date().toISOString()
          };
          if (!correction.original || !correction.corrected || !correction.reason) {
            const msg = "Enter the original, correction, and reason. Spaces alone cannot be saved.";
            showError(msg);
            showToast(msg);
            return;
          }
          const candidate = structuredClone(state);
          candidate.fixes.push(correction);
          if (!complete("fixbook", "Correction saved. It stays on this device.", candidate)) return;
          clearError();
          clearRouteDrafts("fixbook");
          uiFilters.fixbook.page = 1;
          renderFixbook();
        }
      }
    },
    el("div", { className: "field" }, el("label", { htmlFor: "fix-original" }, "What I said or wrote"), originalInput),
    el("div", { className: "field" }, el("label", { htmlFor: "fix-corrected" }, "Corrected version"), correctedInput),
    el("div", { className: "field" }, el("label", { htmlFor: "fix-reason" }, "Why it changed"), reasonInput),
    el("div", { className: "field" }, el("label", { htmlFor: "fix-source" }, "Correction source"), sourceSelect),
    el("button", { className: "primary", type: "submit" }, "Save to my fixbook")
  );

  const listHost = el(
    "div",
    { id: "fix-list-host" },
    createPaginatedList({
      idPrefix: "fix",
      items: state.fixes.slice().reverse(),
      filterState: uiFilters.fixbook,
      filterFn: (fix, q) =>
        fix.original.toLowerCase().includes(q) ||
        fix.corrected.toLowerCase().includes(q) ||
        fix.reason.toLowerCase().includes(q) ||
        fix.source.toLowerCase().includes(q),
      renderRow: (fix) => el(
        "details",
        { className: "list-item" },
        el("summary", { lang: "zh-CN" }, fix.original),
        el(
          "div",
          { className: "correction", lang: "zh-CN" },
          el("p", {}, fix.original),
          el("span", { className: "arrow", attrs: { "aria-hidden": "true" } }, "→"),
          el("p", {}, el("strong", {}, fix.corrected))
        ),
        el("p", { className: "muted" }, `${fix.reason} · ${fix.source}`)
      ),
      emptyText: "No corrections saved yet. Add one mistake from a real conversation.",
      emptySearchText: "No corrections match that search.",
      searchLabel: "Search corrections",
      searchPlaceholder: "Filter corrections by phrase, reason, or source…",
      capLabel: "corrections"
    })
  );

  replaceContent(
    view,
    createModuleHero(product, "A correction matters only if it changes the next attempt. Store the source, the reason, and a future retrieval cue."),
    el(
      "div",
      { className: "lab-grid" },
      el("section", { className: "panel" }, el("p", { className: "section-label" }, "Add a real correction"), form),
      el(
        "aside",
        { className: "panel accent" },
        el("p", { className: "section-label" }, "Recall, don't reread"),
        el("h2", {}, `${state.fixes.length} corrections kept`),
        listHost
      )
    ),
    createEvidenceNote(
      "Advanced and heritage learners explicitly ask for speaking/writing correction and for incorporating corrections into later output. AI-only corrections remain a trust risk.",
      "https://www.chinese-forums.com/forums/topic/54104-resources-for-advanced-heritage-learners/"
    )
  );
}

/* ==========================================================================
   Route 5: Sentence Forge
   ========================================================================== */
function renderSentence() {
  hideDraftBanner();
  const product = products[4];
  const idx = sentenceQuestion % sentenceTasks.length;
  const task = sentenceTasks[idx];
  sentenceAnswer = [];
  const shuffled = [...task.chunks].sort(() => Math.random() - 0.5);
  routeKicker.textContent = "Word order · reconstruction · explanation";

  const zone = el("div", { className: "sentence-zone", id: "sentence-zone", lang: "zh-CN", attrs: { "aria-label": "Your sentence", "aria-live": "polite" } }, "Choose chunks above.");
  const resultEl = el("p", { className: "result", id: "sentence-result", attrs: { "aria-live": "polite" } });
  const explanationEl = el("h2", { id: "sentence-explanation" }, "Retrieve first.");
  const undoReason = el("p", { className: "disabled-reason", id: "undo-reason" }, "Undo activates after you select at least one chunk.");

  const undoBtn = el("button", {
    className: "secondary",
    type: "button",
    id: "undo-sentence",
    disabled: true,
    title: "Select at least one chunk before undoing",
    attrs: { "aria-describedby": "undo-reason" }
  }, "Undo");

  const checkBtn = el("button", { className: "primary", type: "button", id: "check-sentence" }, "Check structure");

  const chunkButtons = shuffled.map((chunk, index) => el("button", {
    className: "chip",
    type: "button",
    lang: "zh-CN",
    dataset: { chunkIndex: String(index), chunk },
    on: {
      click: (event) => {
        const btn = event.currentTarget;
        sentenceAnswer.push(btn.dataset.chunk);
        btn.disabled = true;
        updateSentenceZone();
      }
    }
  }, chunk));

  undoBtn.addEventListener("click", () => {
    const removed = sentenceAnswer.pop();
    const disabledButtons = chunkButtons.filter((item) => item.disabled);
    const match = disabledButtons.reverse().find((item) => item.dataset.chunk === removed);
    if (match) match.disabled = false;
    updateSentenceZone();
  });

  checkBtn.addEventListener("click", () => {
    const answer = sentenceAnswer.join("");
    const ok = normalizeChinese(answer) === normalizeChinese(task.answer);
    resultEl.className = `result ${ok ? "ok" : "bad"}`;
    resultEl.textContent = ok
      ? `Correct: ${task.answer}`
      : "The pieces are right, but the information order is not. Undo from the end and try again.";
    explanationEl.textContent = ok ? task.note : "Think: who → when → how → action → where.";
    if (ok) {
      bankCompleted.sentence.add(idx);
      if (!complete("sentence", "Sentence reconstructed.")) return;
      chunkButtons.forEach((btn) => { btn.disabled = true; });
      undoBtn.disabled = true;
      checkBtn.disabled = true;
      advanceTimer = setTimeout(() => {
        if (currentRoute !== "sentence") return;
        sentenceQuestion = (sentenceQuestion + 1) % sentenceTasks.length;
        renderSentence();
      }, 1800);
    }
  });

  const bankBar = createBankBar(
    "Sentence bank",
    idx,
    sentenceTasks.length,
    bankCompleted.sentence,
    () => { if (sentenceQuestion > 0) { stopPractice(); sentenceQuestion -= 1; renderSentence(); } },
    () => { if (sentenceQuestion < sentenceTasks.length - 1) { stopPractice(); sentenceQuestion += 1; renderSentence(); } }
  );

  replaceContent(
    view,
    createModuleHero(product, "Build the sentence from meaning-bearing chunks. The explanation appears after retrieval, not before it."),
    el(
      "div",
      { className: "lab-grid" },
      el(
        "section",
        { className: "panel" },
        bankBar,
        el("p", { className: "section-label" }, "Build it in Chinese"),
        el("h2", {}, task.english),
        el("div", { className: "segmented", id: "sentence-bank" }, chunkButtons),
        zone,
        el("div", { className: "button-row" }, undoBtn, checkBtn),
        undoReason,
        resultEl
      ),
      el(
        "aside",
        { className: "panel accent" },
        el("p", { className: "section-label" }, "Structure, not translation"),
        explanationEl,
        el("p", { className: "muted" }, "Each chunk carries one job. Say the completed answer aloud after checking.")
      )
    ),
    createEvidenceNote(
      "Learners with strong passive Chinese still report assembling sentences in an English-shaped order; generic grammar explanations alone are often rejected as abstract.",
      "https://www.reddit.com/r/ChineseLanguage/comments/q8nulb/why_does_chinese_grammar_explanations_seem_to/"
    )
  );
}

function updateSentenceZone() {
  const zone = view.querySelector("#sentence-zone");
  const undoBtn = view.querySelector("#undo-sentence");
  const undoReason = view.querySelector("#undo-reason");
  if (zone) {
    if (sentenceAnswer.length) {
      renderItem(zone, sentenceAnswer, (chunk) => el("span", { className: "answer-chip", lang: "zh-CN" }, chunk));
    } else {
      replaceContent(zone, "Choose chunks above.");
    }
  }
  if (undoBtn) {
    const empty = sentenceAnswer.length === 0;
    undoBtn.disabled = empty;
    undoBtn.title = empty ? "Select at least one chunk before undoing" : "Remove the last chunk";
  }
  if (undoReason) {
    undoReason.textContent = sentenceAnswer.length === 0
      ? "Undo activates after you select at least one chunk."
      : `${sentenceAnswer.length} chunk(s) selected.`;
  }
}

/* ==========================================================================
   Route 6: Hanzi Hooks
   ========================================================================== */
function renderHanzi() {
  const product = products[5];
  const idx = hanziQuestion % hanziItems.length;
  const item = hanziItems[idx];
  routeKicker.textContent = "Components · confusables · active recall";

  const hanziDisplay = el("div", { className: "hanzi-display", lang: "zh-CN" }, item.char);
  const hanziResult = el("p", { className: "result", id: "hanzi-result", attrs: { "aria-live": "polite" } });

  const checkRecall = () => {
    const answer = meaningInput.value.trim().toLowerCase();
    const terms = item.meaning.toLowerCase().split(/\s*\/\s*/);
    const accepted = [item.meaning.toLowerCase(), ...terms.flatMap((term) => [term, term.replace(/^to\s+/, "")])];
    const ok = accepted.includes(answer);
    hanziResult.className = `result ${ok ? "ok" : "bad"}`;
    hanziResult.textContent = ok ? `Yes. ${item.cue}` : `Answer: ${item.meaning}. Rebuild it from ${item.parts}.`;
    if (ok) {
      bankCompleted.hanzi.add(idx);
      clearRouteDrafts("hanzi");
      complete("hanzi", "One character retrieved from its components.");
    }
  };

  const meaningInput = bindImeGuard(
    el("input", { id: "hanzi-meaning", autocomplete: "off", placeholder: "Enter English meaning" }),
    checkRecall
  );
  const restored = bindDraft("hanzi", "hanzi-meaning", meaningInput);
  if (restored) showDraftBanner("hanzi");
  else hideDraftBanner();

  const bankBar = createBankBar(
    "Character bank",
    idx,
    hanziItems.length,
    bankCompleted.hanzi,
    () => { if (hanziQuestion > 0) { hanziQuestion -= 1; renderHanzi(); } },
    () => { if (hanziQuestion < hanziItems.length - 1) { hanziQuestion += 1; renderHanzi(); } }
  );

  replaceContent(
    view,
    createModuleHero(product, "Use a component as a retrieval hook, then discriminate a confusable neighbor. Handwriting is optional; recall is not."),
    el(
      "div",
      { className: "lab-grid" },
      el(
        "section",
        { className: "panel accent" },
        bankBar,
        el("p", { className: "section-label" }, "Look for ten seconds"),
        hanziDisplay,
        el("p", { className: "pinyin" }, item.pinyin),
        el("h2", {}, item.meaning),
        el("p", {}, item.parts),
        el("p", { className: "muted" }, `Hook: ${item.cue}`),
        el("button", {
          className: "primary",
          type: "button",
          id: "hide-hanzi",
          on: {
            click: (event) => {
              const hiddenNow = hanziDisplay.textContent !== "?";
              hanziDisplay.textContent = hiddenNow ? "?" : item.char;
              event.currentTarget.textContent = hiddenNow ? "Reveal character" : "Hide and retrieve";
            }
          }
        }, "Hide and retrieve")
      ),
      el(
        "aside",
        { className: "panel" },
        el("p", { className: "section-label" }, "Confusable neighbor"),
        el("h2", { lang: "zh-CN" }, `${item.char} ≠ ${item.contrast}`),
        el(
          "div",
          { className: "field" },
          el("label", { htmlFor: "hanzi-meaning" }, `Without looking: what does ${item.char} mean?`),
          meaningInput
        ),
        el("button", { className: "secondary", type: "button", id: "check-hanzi", on: { click: checkRecall } }, "Check recall"),
        hanziResult
      )
    ),
    createEvidenceNote(
      "Learners repeatedly describe high character attrition and build their own combinations of SRS, components, mnemonics and contextual exposure. Existing mature tools are strong counterevidence to a generic flashcard clone.",
      "https://www.chinese-forums.com/forums/topic/17716-memorising-retaining-chinese-characters/"
    )
  );
}

/* ==========================================================================
   Route 7: Content Bridge
   ========================================================================== */
function renderBridge() {
  const product = products[6];
  const sample = "最近我开始坐地铁上班。刚开始的时候，我总是担心坐错方向，后来发现只要看清楚站名就没问题。现在我会利用路上的时间听中文播客。";
  routeKicker.textContent = "Your text · segment · reveal on demand";

  const bridgeInput = bindImeGuard(
    el("textarea", { id: "bridge-input", lang: "zh-CN", value: sample })
  );
  bridgeInput.value = sample;
  const restored = bindDraft("bridge", "bridge-input", bridgeInput, sample);
  if (restored) showDraftBanner("bridge");
  else hideDraftBanner();

  const metricsHost = el("div", { id: "bridge-metrics" });
  const outputHost = el(
    "div",
    { id: "bridge-output" },
    el("div", { className: "empty-state" }, "Your segmented text will appear here. Tap a sentence to reveal support.")
  );

  replaceContent(
    view,
    createModuleHero(product, "Bring the article you actually want to read. The bridge segments it, estimates character load, and keeps help one tap away."),
    el(
      "div",
      { className: "lab-grid" },
      el(
        "section",
        { className: "panel" },
        el("p", { className: "section-label" }, "Paste real Chinese"),
        el("div", { className: "field" }, el("label", { htmlFor: "bridge-input" }, "Article, message, caption or transcript"), bridgeInput),
        el("button", { className: "primary", type: "button", id: "analyze-bridge", on: { click: analyzeBridge } }, "Build my bridge"),
        metricsHost
      ),
      el(
        "aside",
        { className: "panel accent" },
        el("p", { className: "section-label" }, "Read one sentence at a time"),
        outputHost
      )
    ),
    createEvidenceNote(
      "Learners describe a sharp jump in vocabulary and sentence length between graded readers and native text. Existing graded libraries validate the job but argue against building another fixed content catalog.",
      "https://www.reddit.com/r/ChineseLanguage/comments/12vzknn/how_in_the_world_do_you_get_to_nativelevel_texts/"
    )
  );
}

function analyzeBridge() {
  const input = view.querySelector("#bridge-input");
  const text = input.value.trim();
  if (!text) {
    const msg = "Paste some Chinese first.";
    showError(msg);
    showToast(msg);
    return;
  }
  const chars = [...text].filter((char) => /[\u3400-\u9fff]/.test(char));
  const unique = new Set(chars);
  const unfamiliarProxy = [...unique].filter((char) => !commonChars.has(char));
  if (!chars.length) {
    const msg = "Add Chinese text before building a content bridge.";
    showError(msg);
    showToast(msg);
    return;
  }
  clearError();
  const sentences = (text.match(/[^。！？!?]+[。！？!?]?/g) || []).map((item) => item.trim()).filter(Boolean);
  const load = unique.size ? Math.round((unfamiliarProxy.length / unique.size) * 100) : 0;

  replaceContent(
    view.querySelector("#bridge-metrics"),
    el(
      "div",
      { className: "metric-strip" },
      el("div", { className: "metric" }, el("strong", {}, String(sentences.length)), el("span", {}, "sentence chunks")),
      el("div", { className: "metric" }, el("strong", {}, String(unique.size)), el("span", {}, "unique Hanzi")),
      el("div", { className: "metric" }, el("strong", {}, `${load}%`), el("span", {}, "uncommon-character proxy"))
    ),
    el("p", { className: "muted" }, "This is a rough character-frequency proxy, not an HSK level or comprehension score.")
  );

  const splitBox = el("div", { className: "split-text" });
  renderItem(splitBox, sentences, (sentence, index) => {
    const unknownInSentence = [...new Set([...sentence].filter((char) => unfamiliarProxy.includes(char)))].join("、") || "none";
    const btn = el(
      "button",
      {
        className: "sentence-line text-button",
        type: "button",
        dataset: { sentence: String(index) },
        on: { click: () => btn.classList.toggle("is-open") }
      },
      el("strong", { lang: "zh-CN" }, sentence),
      el("span", { className: "assist" }, `Pause at punctuation. Circle the main verb. Unknown-character candidates: ${unknownInSentence}`)
    );
    return btn;
  });
  replaceContent(view.querySelector("#bridge-output"), splitBox);
  complete("bridge", "A personal text bridge was built.");
}

/* ==========================================================================
   Route 8: Context Cards (safe cloze DOM + search/pagination library)
   ========================================================================== */
function renderCards() {
  const product = products[7];
  const now = Date.now();
  const dueCards = state.cards.filter((card) => card.due <= now);
  const active = dueCards[0] || null;
  const nextCard = state.cards.filter((card) => card.due > now).sort((a, b) => a.due - b.due)[0] || null;
  routeKicker.textContent = "Real context · cloze · spaced retrieval";

  const sentenceInput = bindImeGuard(el("input", { id: "card-sentence", required: true, lang: "zh-CN", placeholder: "开会前我得先准备一下。" }));
  const targetInput = bindImeGuard(el("input", { id: "card-target", required: true, lang: "zh-CN", placeholder: "准备" }));
  const meaningInput = bindImeGuard(el("input", { id: "card-meaning", required: true, placeholder: "to prepare" }));

  const restored = [
    bindDraft("cards", "card-sentence", sentenceInput),
    bindDraft("cards", "card-target", targetInput),
    bindDraft("cards", "card-meaning", meaningInput)
  ].some(Boolean);
  if (restored) showDraftBanner("cards");
  else hideDraftBanner();

  const cardForm = el(
    "form",
    {
      id: "card-form",
      on: {
        submit: (event) => {
          event.preventDefault();
          const sentence = sentenceInput.value.trim();
          const target = targetInput.value.trim();
          const meaning = meaningInput.value.trim();
          if (!sentence || !target || !meaning) {
            const msg = "Enter a sentence, target word, and meaning. Spaces alone cannot be saved.";
            showError(msg);
            showToast(msg);
            return;
          }
          if (!sentence.includes(target)) {
            const msg = "The target word must appear exactly in the sentence.";
            showError(msg);
            showToast(msg);
            return;
          }
          const candidate = structuredClone(state);
          candidate.cards.push({ sentence, target, meaning, due: 0, interval: 1 });
          if (!complete("cards", "Context card created.", candidate)) return;
          clearError();
          clearRouteDrafts("cards");
          renderCards();
        }
      }
    },
    el("div", { className: "field" }, el("label", { htmlFor: "card-sentence" }, "Real sentence"), sentenceInput),
    el("div", { className: "field" }, el("label", { htmlFor: "card-target" }, "Target word exactly as used"), targetInput),
    el("div", { className: "field" }, el("label", { htmlFor: "card-meaning" }, "Meaning in this context"), meaningInput),
    el("button", { className: "primary", type: "submit" }, "Create cloze card")
  );

  const rateCard = (rating) => {
    const candidate = structuredClone(state);
    const card = candidate.cards[state.cards.indexOf(active)];
    card.interval = rating === "good" ? Math.min((card.interval || 1) * 2, 30) : 1;
    card.due = Date.now() + card.interval * 86400000;
    if (!complete("cards", rating === "good" ? `Next review in ${card.interval} days.` : "Card returns tomorrow.", candidate)) return;
    renderCards();
  };

  const dueContent = active
    ? [
        el("h2", { lang: "zh-CN" }, active.sentence.split(active.target).join("＿＿")),
        el("p", { className: "muted" }, `Retrieve the missing Chinese word for “${active.meaning}”.`),
        el(
          "details",
          { className: "prompt-card" },
          el("summary", {}, "Reveal"),
          el("p", { className: "hanzi-display", lang: "zh-CN" }, active.target)
        ),
        el(
          "div",
          { className: "segmented" },
          el("button", { className: "choice-button", type: "button", dataset: { cardRating: "again" }, on: { click: () => rateCard("again") } }, "Again"),
          el("button", { className: "choice-button", type: "button", dataset: { cardRating: "good" }, on: { click: () => rateCard("good") } }, "Got it")
        )
      ]
    : nextCard
      ? [
          el("h2", {}, "Nothing is due."),
          el("p", { className: "muted" }, `Next review: ${new Date(nextCard.due).toLocaleDateString()}. Scheduling stays unchanged until then.`)
        ]
      : [el("div", { className: "empty-state" }, "No cards yet. Create one from a real sentence.")];

  const libraryHost = el(
    "div",
    { id: "cards-library-host" },
    createPaginatedList({
      idPrefix: "cards",
      items: state.cards.slice().reverse(),
      filterState: uiFilters.cards,
      filterFn: (card, q) =>
        card.sentence.toLowerCase().includes(q) ||
        card.target.toLowerCase().includes(q) ||
        card.meaning.toLowerCase().includes(q),
      renderRow: (card) => el(
        "div",
        { className: "list-item" },
        el("strong", { lang: "zh-CN" }, card.sentence),
        el("p", { className: "muted" }, `${card.target} · ${card.meaning} · interval ${card.interval}d`)
      ),
      emptyText: "No saved cards yet.",
      emptySearchText: "No cards match that filter.",
      searchLabel: "Search saved cards",
      searchPlaceholder: "Filter saved cards by sentence, target, or meaning…",
      capLabel: "cards"
    })
  );

  replaceContent(
    view,
    createModuleHero(product, "Only make a card from a sentence you wanted to understand or say. The context is the product; the scheduling is plumbing."),
    el(
      "div",
      { className: "lab-grid" },
      el(
        "section",
        { className: "panel" },
        el("p", { className: "section-label" }, "Make a context card"),
        cardForm,
        el("div", { className: "export-card" }, el("p", { className: "section-label" }, `Saved deck · ${state.cards.length}`), libraryHost)
      ),
      el(
        "aside",
        { className: "panel accent" },
        el("p", { className: "section-label" }, `Due now · ${dueCards.length}`),
        dueContent
      )
    ),
    createEvidenceNote(
      "SRS use is widespread, but users with thousands of cards still report a gap between vocabulary review and real comprehension or output. A generic deck would have weak differentiation.",
      "https://www.chinese-forums.com/forums/topic/54104-resources-for-advanced-heritage-learners/"
    )
  );
}

/* ==========================================================================
   Route 9: Next 15 (with Bottleneck-Matched zturnsgo.com UTM CTA)
   ========================================================================== */
function createPlanNodes(plan) {
  const times = ["0–5", "5–11", "11–15"];
  return [
    el("p", { className: "section-label" }, `Today · ${plan.area}`),
    el("h2", {}, plan.context),
    ...plan.tasks.map((task, index) => el(
      "div",
      { className: "plan-block" },
      el("span", { className: "plan-time" }, `${times[index]} min`),
      el("p", {}, task)
    )),
    el("p", { className: "muted" }, "Stop at 15 minutes. Record one ability proof, then export your study plan card.")
  ];
}

function renderNext() {
  const product = products[8];
  routeKicker.textContent = "One bottleneck · fifteen minutes · no resource shopping";

  const contextInput = bindImeGuard(
    el("input", { id: "plan-context", placeholder: "Tomorrow's team lunch / a podcast / HSK practice" })
  );
  const restored = bindDraft("next", "plan-context", contextInput);
  if (restored) showDraftBanner("next");
  else hideDraftBanner();

  const planOutput = el("aside", { className: "panel accent", id: "plan-output" });
  const renderPlanPanel = () => {
    if (state.lastPlan) {
      replaceContent(planOutput, createPlanNodes(state.lastPlan));
    } else {
      replaceContent(
        planOutput,
        el("p", { className: "section-label" }, "Partial diagnostic · waiting for plan"),
        el("h2", {}, "No curriculum. One next action."),
        el("div", { className: "empty-state" }, `Selected bottleneck: ${state.weakArea}. Add a real context and click “Build my next 15” to generate your closed loop.`)
      );
    }
  };
  renderPlanPanel();

  const ctaHost = el("div", { id: "next-cta-host" });
  const renderNextCta = () => {
    replaceContent(ctaHost, createCommercialCtaCard(state.weakArea, false));
  };
  renderNextCta();

  const areaButtons = Object.keys(planCatalog).map((area) => el("button", {
    className: `choice-button ${state.weakArea === area ? "is-active" : ""}`,
    type: "button",
    dataset: { area },
    on: {
      click: (event) => {
        if (!saveState({ ...state, weakArea: area })) return;
        areaButtons.forEach((btn) => btn.classList.toggle("is-active", btn === event.currentTarget));
        if (!state.lastPlan) renderPlanPanel();
        renderNextCta();
      }
    }
  }, area));

  replaceContent(
    view,
    createModuleHero(product, "A plan is useful only when it starts now. Pick the bottleneck; receive one closed 15-minute loop."),
    el(
      "div",
      { className: "lab-grid" },
      el(
        "section",
        { className: "panel" },
        el("p", { className: "section-label" }, "What failed most recently?"),
        el("div", { className: "segmented", id: "weak-area" }, areaButtons),
        el("div", { className: "field" }, el("label", { htmlFor: "plan-context" }, "Real context for today's practice"), contextInput),
        el("button", {
          className: "primary",
          type: "button",
          id: "make-plan",
          on: {
            click: () => {
              const context = contextInput.value.trim() || "your next real Chinese moment";
              const candidate = structuredClone(state);
              candidate.lastPlan = {
                area: state.weakArea,
                context,
                tasks: planCatalog[state.weakArea],
                created: new Date().toISOString()
              };
              if (!complete("next", "Your 15-minute loop is ready.", candidate)) return;
              clearRouteDrafts("next");
              renderPlanPanel();
              renderNextCta();
            }
          }
        }, "Build my next 15")
      ),
      planOutput
    ),
    ctaHost,
    createEvidenceNote(
      "Self-learners repeatedly request roadmaps amid many apps and resources, but free plans are abundant. The condition for value is immediate behavior, not more recommendations.",
      "https://www.reddit.com/r/ChineseLanguage/comments/hh2rd4/help_with_developing_a_study_plan/"
    )
  );
}

/* ==========================================================================
   Route 10: Proof of Progress + Dual JSON / Markdown / SVG Study Plan Export
   ========================================================================== */
function getActivePlan(currentState = state) {
  if (currentState.lastPlan) return currentState.lastPlan;
  const area = planCatalog[currentState.weakArea] ? currentState.weakArea : "listening";
  return {
    area,
    context: "Your next real Chinese conversation",
    tasks: planCatalog[area],
    created: new Date().toISOString()
  };
}

function buildProofJson(currentState = state) {
  const completedCount = products.filter((p) => currentState.completed[p.id]).length;
  return JSON.stringify({
    exported: new Date().toISOString(),
    weakArea: currentState.weakArea,
    completedCount,
    completed: currentState.completed,
    lastPlan: getActivePlan(currentState),
    fixes: currentState.fixes,
    cards: currentState.cards,
    proofs: currentState.proofs
  }, null, 2);
}

function buildStudyPlanMarkdown(currentState = state) {
  const plan = getActivePlan(currentState);
  const routing = BOTTLENECK_ROUTING[plan.area] || BOTTLENECK_ROUTING.listening;
  const offer = TOP_OFFERS.find((o) => o.id === routing.recommendedOfferId) || TOP_OFFERS[0];
  const completedCount = products.filter((p) => currentState.completed[p.id]).length;
  const times = ["0–5 min", "5–11 min", "11–15 min"];
  const lines = [
    "# Mandarin Bottleneck & 15-Min Study Plan Card",
    "",
    `- **Diagnosed Bottleneck**: ${escapeMarkdownHtml(plan.area)} (${escapeMarkdownHtml(routing.label)})`,
    `- **Target Context**: ${escapeMarkdownHtml(plan.context)}`,
    `- **Field Lab Progress**: ${completedCount}/10 tools tried · ${currentState.proofs.length} ability proof(s) logged`,
    "",
    "## Closed 15-Minute Loop",
    ...plan.tasks.map((task, idx) => `${idx + 1}. **${times[idx]}** — ${escapeMarkdownHtml(task)}`),
    "",
    "## Recommended Next Step (ZTurnsGo)",
    `- **${escapeMarkdownHtml(offer.title)} (${escapeMarkdownHtml(offer.price)})**: ${buildZturnsgoUrl({ offer: offer.id, utm_content: plan.area })}`,
    `- **${escapeMarkdownHtml(routing.packTitle)}**: ${buildZturnsgoUrl({ pack: routing.packSlug, utm_content: plan.area })}`,
    "- **Contact**: tony@zturnsgo.com"
  ];
  if (currentState.proofs.length) {
    lines.push("", "## Recent Ability Proofs");
    currentState.proofs.slice(-3).reverse().forEach((proof) => {
      lines.push(`- [${escapeMarkdownHtml(proof.area)}] ${escapeMarkdownHtml(proof.action)} (${escapeMarkdownHtml(proof.context)})`);
    });
  }
  return lines.join("\n") + "\n";
}

function buildStudyPlanSvg(currentState = state) {
  const plan = getActivePlan(currentState);
  const routing = BOTTLENECK_ROUTING[plan.area] || BOTTLENECK_ROUTING.listening;
  const offer = TOP_OFFERS.find((o) => o.id === routing.recommendedOfferId) || TOP_OFFERS[0];
  const completedCount = products.filter((p) => currentState.completed[p.id]).length;
  const times = ["0–5 min", "5–11 min", "11–15 min"];
  const clip = (text, max) => {
    const chars = Array.from(sanitizeSurrogates(text));
    return chars.length > max ? chars.slice(0, max - 1).join("") + "…" : chars.join("");
  };

  const stepsSvg = plan.tasks.map((task, idx) => {
    const y = 212 + idx * 54;
    return [
      `  <rect x="44" y="${y - 24}" width="712" height="44" rx="8" fill="#ffffff" stroke="#c3cbd3"/>`,
      `  <text x="64" y="${y + 3}" font-family="Avenir Next, PingFang SC, sans-serif" font-size="15" font-weight="700" fill="#1d5fa6">${escapeXML(times[idx])}</text>`,
      `  <text x="156" y="${y + 3}" font-family="Avenir Next, PingFang SC, sans-serif" font-size="15" fill="#13222b">${escapeXML(clip(task, 58))}</text>`
    ].join("\n");
  }).join("\n");

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="480" viewBox="0 0 800 480" role="img" aria-label="Mandarin Bottleneck and 15-Minute Study Plan Card">`,
    `  <rect width="800" height="480" rx="16" fill="#f4f6f8"/>`,
    `  <rect x="0" y="0" width="800" height="108" fill="#1b2f3b"/>`,
    `  <text x="44" y="46" font-family="Avenir Next, PingFang SC, sans-serif" font-size="14" font-weight="600" fill="#f4c561">中文起飞台 · Mandarin Field Lab</text>`,
    `  <text x="44" y="82" font-family="Avenir Next, PingFang SC, sans-serif" font-size="26" font-weight="700" fill="#ffffff">Mandarin Bottleneck &amp; 15-Min Study Plan</text>`,
    `  <text x="44" y="144" font-family="Avenir Next, PingFang SC, sans-serif" font-size="15" font-weight="700" fill="#1d5fa6">Bottleneck: ${escapeXML(plan.area)} · ${escapeXML(routing.label)}</text>`,
    `  <text x="44" y="170" font-family="Avenir Next, PingFang SC, sans-serif" font-size="15" fill="#4a5963">Context: ${escapeXML(clip(plan.context, 62))}</text>`,
    stepsSvg,
    `  <rect x="44" y="370" width="712" height="76" rx="10" fill="#e8ecf0"/>`,
    `  <text x="64" y="398" font-family="Avenir Next, PingFang SC, sans-serif" font-size="14" font-weight="700" fill="#13222b">Progress: ${completedCount}/10 tools tried · ${currentState.proofs.length} ability proof(s) logged</text>`,
    `  <text x="64" y="424" font-family="Avenir Next, PingFang SC, sans-serif" font-size="14" fill="#4a5963">Next step: ${escapeXML(offer.title)} (${escapeXML(offer.price)}) · zturnsgo.com · tony@zturnsgo.com</text>`,
    `</svg>`
  ].join("\n");
}

function downloadBlob(filename, content, mimeType) {
  if (typeof Blob !== "function" || typeof URL === "undefined" || typeof URL.createObjectURL !== "function") {
    showError("Direct file download is not supported in this environment.");
    return false;
  }
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = el("a", { href: url, attrs: { download: filename } });
  document.body.appendChild?.(link);
  link.click?.();
  link.remove?.();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

async function copyTextWithFallback(text, successMessage) {
  try {
    if (!navigator.clipboard?.writeText) throw new Error("Clipboard API unavailable");
    await navigator.clipboard.writeText(text);
    clearPermissionBanner();
    showToast(successMessage);
    return true;
  } catch {
    showPermissionDenied("clipboard");
    showToast("Clipboard unavailable. Use the Download button below instead.");
    return false;
  }
}

function renderProof() {
  const product = products[9];
  routeKicker.textContent = "Behavior · date · evidence";
  const counts = state.proofs.reduce((acc, proof) => {
    acc[proof.area] = (acc[proof.area] || 0) + 1;
    return acc;
  }, {});

  const areaSelect = el(
    "select",
    { id: "proof-area" },
    Object.keys(planCatalog).map((area) => el("option", { value: area }, area))
  );
  areaSelect.value = state.weakArea || "listening";

  const actionInput = bindImeGuard(
    el("textarea", { id: "proof-action", required: true, placeholder: "I understood a 20-second voice message without asking for the text." })
  );
  const contextInput = bindImeGuard(
    el("input", { id: "proof-context", required: true, placeholder: "Voice message from a colleague" })
  );

  const restored = [
    bindDraft("proof", "proof-action", actionInput),
    bindDraft("proof", "proof-context", contextInput)
  ].some(Boolean);
  if (restored) showDraftBanner("proof");
  else hideDraftBanner();

  const proofForm = el(
    "form",
    {
      id: "proof-form",
      on: {
        submit: (event) => {
          event.preventDefault();
          const proof = {
            area: areaSelect.value || "listening",
            action: actionInput.value.trim(),
            context: contextInput.value.trim(),
            created: new Date().toISOString()
          };
          if (!proof.action || !proof.context) {
            const msg = "Enter an ability and its evidence or context. Spaces alone cannot be saved.";
            showError(msg);
            showToast(msg);
            return;
          }
          const candidate = structuredClone(state);
          candidate.proofs.push(proof);
          if (!complete("proof", "Ability proof added to your local ledger.", candidate)) return;
          clearError();
          clearRouteDrafts("proof");
          uiFilters.proof.page = 1;
          renderProof();
        }
      }
    },
    el("div", { className: "field" }, el("label", { htmlFor: "proof-area" }, "Ability"), areaSelect),
    el("div", { className: "field" }, el("label", { htmlFor: "proof-action" }, "What can you do now?"), actionInput),
    el("div", { className: "field" }, el("label", { htmlFor: "proof-context" }, "Evidence or context"), contextInput),
    el("button", { className: "primary", type: "submit" }, "Keep this proof")
  );

  const activePlan = getActivePlan(state);
  const planPreview = el(
    "div",
    { className: "plan-card-preview", id: "plan-card-preview" },
    el("p", { className: "section-label" }, "Shareable card preview"),
    el("h3", {}, `Bottleneck: ${activePlan.area} · ${activePlan.context}`),
    el("ol", {}, activePlan.tasks.map((task) => el("li", {}, task))),
    el("p", { className: "muted" }, `Progress: ${products.filter((p) => state.completed[p.id]).length}/10 tools tried · ${state.proofs.length} proof(s)`)
  );

  const exportBox = el(
    "div",
    { className: "export-card" },
    el("p", { className: "section-label" }, "Export backup & 15-min study plan card"),
    el(
      "div",
      { className: "export-actions" },
      el("button", {
        className: "secondary",
        type: "button",
        id: "export-proof",
        on: { click: () => copyTextWithFallback(buildProofJson(state), "Progress JSON copied.") }
      }, "Copy JSON backup"),
      el("button", {
        className: "secondary",
        type: "button",
        id: "download-proof-json",
        on: {
          click: () => {
            if (downloadBlob("mandarin-field-lab-backup.json", buildProofJson(state), "application/json")) {
              showToast("JSON backup downloaded.");
            }
          }
        }
      }, "Download JSON"),
      el("button", {
        className: "secondary",
        type: "button",
        id: "copy-plan-md",
        on: { click: () => copyTextWithFallback(buildStudyPlanMarkdown(state), "Study plan Markdown card copied.") }
      }, "Copy Markdown card"),
      el("button", {
        className: "primary",
        type: "button",
        id: "download-plan-svg",
        on: {
          click: () => {
            if (downloadBlob("mandarin-15min-study-plan.svg", buildStudyPlanSvg(state), "image/svg+xml")) {
              showToast("Study plan SVG card downloaded.");
            }
          }
        }
      }, "Download SVG card")
    ),
    planPreview
  );

  const ledgerHost = el(
    "div",
    { id: "proof-list-host" },
    createPaginatedList({
      idPrefix: "proof",
      items: state.proofs.slice().reverse(),
      filterState: uiFilters.proof,
      filterFn: (proof, q) =>
        proof.action.toLowerCase().includes(q) ||
        proof.context.toLowerCase().includes(q) ||
        proof.area.toLowerCase().includes(q),
      renderRow: (proof) => el(
        "div",
        { className: "list-item" },
        el("strong", {}, proof.action),
        el("p", { className: "muted" }, `${proof.area} · ${proof.context} · ${new Date(proof.created).toLocaleDateString()}`)
      ),
      emptyText: "No proof yet. A completed lesson is not automatically an ability change.",
      emptySearchText: "No proofs match that search.",
      searchLabel: "Search ability proofs",
      searchPlaceholder: "Filter proofs by skill, action, or context…",
      capLabel: "proofs"
    })
  );

  const metricsStrip = el(
    "div",
    { className: "metric-strip proof-metrics" },
    ["listening", "tones", "speaking", "grammar", "characters"].map((area) =>
      el("div", { className: "metric" }, el("strong", {}, String(counts[area] || 0)), el("span", {}, area))
    )
  );

  replaceContent(
    view,
    createModuleHero(product, "Do not ask whether you felt productive. Record one thing you can now do in Chinese that you could not reliably do before."),
    el(
      "div",
      { className: "lab-grid" },
      el(
        "section",
        { className: "panel" },
        el("p", { className: "section-label" }, "Add ability evidence"),
        proofForm,
        exportBox
      ),
      el(
        "aside",
        { className: "panel accent" },
        el("p", { className: "section-label" }, `Ability ledger · ${state.proofs.length}`),
        metricsStrip,
        ledgerHost
      )
    ),
    createCommercialCtaCard(state.weakArea, false),
    createEvidenceNote(
      "Learners report motivation dropping when accumulated review feels like a heavy backpack. This prototype tracks observable capability, not an unbroken streak.",
      "https://www.chinese-forums.com/forums/topic/57637-what-is-a-realistic-timetable-for-learning-chinese/"
    )
  );
}

/* ==========================================================================
   Accessible In-App <dialog> Evidence & Methodology Modal
   ========================================================================== */
function openEvidence(triggerEl) {
  const dialog = document.querySelector("#evidence-dialog");
  if (!dialog) return;
  lastEvidenceTrigger = triggerEl || document.activeElement || document.querySelector("#open-evidence");
  if (typeof dialog.showModal === "function") {
    if (!dialog.open) dialog.showModal();
  } else {
    dialog.open = true;
    dialog.setAttribute("open", "");
  }
  document.querySelector("#close-evidence")?.focus?.();
}

function closeEvidence() {
  const dialog = document.querySelector("#evidence-dialog");
  if (!dialog) return;
  if (typeof dialog.close === "function") {
    if (dialog.open) dialog.close();
  } else {
    dialog.open = false;
    dialog.removeAttribute?.("open");
  }
  restoreEvidenceFocus();
}

function restoreEvidenceFocus() {
  const target = lastEvidenceTrigger;
  lastEvidenceTrigger = null;
  if (target && target.isConnected && typeof target.focus === "function") {
    target.focus();
  }
}

/* ==========================================================================
   Router & App Bootstrap
   ========================================================================== */
function render() {
  document.body.dataset.route = currentRoute;
  renderNav();
  const renderers = {
    home: renderHome,
    flow: renderFlow,
    tone: renderTone,
    talk: renderTalk,
    fixbook: renderFixbook,
    sentence: renderSentence,
    hanzi: renderHanzi,
    bridge: renderBridge,
    cards: renderCards,
    next: renderNext,
    proof: renderProof
  };
  (renderers[currentRoute] || renderHome)();
}

document.querySelector("#open-evidence")?.addEventListener("click", (event) => openEvidence(event.currentTarget));
document.querySelector("#close-evidence")?.addEventListener("click", closeEvidence);

const evidenceDialog = document.querySelector("#evidence-dialog");
if (evidenceDialog) {
  evidenceDialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeEvidence();
  });
  evidenceDialog.addEventListener("click", (event) => {
    if (event.target === evidenceDialog) closeEvidence();
  });
  evidenceDialog.addEventListener("close", restoreEvidenceFocus);
  evidenceDialog.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeEvidence();
    }
  });
}

document.querySelector("#cancel-draft-restore")?.addEventListener("click", (event) => {
  const targetRoute = event.currentTarget.dataset.routeId || currentRoute;
  clearRouteDrafts(targetRoute);
  render();
  showToast("Draft cleared.");
});

document.querySelector("#reset-data")?.addEventListener("click", () => {
  const confirmed = window.confirm("Delete only this prototype's local learning data?");
  if (!confirmed) return;
  try {
    localStorage.removeItem(STORE_KEY);
    if (typeof sessionStorage !== "undefined") sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    showError("Reset failed: browser storage is unavailable.");
    showToast("Reset failed: browser storage is unavailable.", true);
    return;
  }
  stopPractice();
  clearError();
  clearPermissionBanner();
  hideDraftBanner();
  recoverySnapshot = null;
  Object.values(bankCompleted).forEach((set) => set.clear());
  state = structuredClone(defaultState);
  render();
  showToast("Local prototype data reset.");
});

window.addEventListener("hashchange", () => {
  const id = location.hash.slice(1) || "home";
  const valid = id === "home" || products.some((product) => product.id === id);
  if (!valid) {
    history.replaceState(null, "", `#${currentRoute}`);
    return;
  }
  if (id !== currentRoute) {
    stopPractice();
    clearError();
    clearPermissionBanner();
    currentRoute = id;
    render();
  }
});

window.addEventListener("online", () => {
  syncOnlineStatus();
  showToast("Back online.");
});
window.addEventListener("offline", () => {
  syncOnlineStatus();
  showToast("Offline mode active. Local drills remain available.");
});
window.addEventListener("beforeunload", stopPractice);
window.addEventListener("pagehide", stopPractice);

syncOnlineStatus();
render();
if (recoveryWarning) {
  showError(recoveryWarning);
  showToast(recoveryWarning, true);
}
