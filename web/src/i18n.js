const dictionaries = {
  "zh-Hant": {
    "app.title": "本機地雷風險訓練模擬器",
    "app.hint.default": "選樣本或上傳圖片,保持 30cm 以上距離",
    "app.hint.sampleLoaded": "已載入樣本 · {title}",
    "app.hint.uploaded": "已載入圖片 · 點快門分析",
    "app.hint.cameraReady": "相機開啟 · 點快門進行分析",
    "app.loading.gemma": "Gemma 分析中,約需 15-30 秒...",
    "app.loading.generic": "分析中...",

    "capture.upload": "上傳",
    "capture.samples": "樣本",
    "capture.camera": "開啟相機",
    "capture.shutter.aria": "分析照片",
    "capture.settings.aria": "開發選項",

    "result.back.aria": "返回",
    "result.menu.aria": "選單",
    "drawer.close.aria": "關閉",

    "result.breadcrumb.capture": "擷取",
    "result.breadcrumb.analyze": "分析",
    "result.breadcrumb.result": "結果",
    "result.riskLabel": "RISK LEVEL",
    "result.waiting": "等待分析",
    "result.card.evidence": "Evidence · 可見依據",
    "result.card.action": "Recommended action · 建議動作",
    "result.card.explanation": "AI 說明",
    "result.meta.model": "推論來源",
    "result.meta.pattern": "疑似樣態",
    "result.meta.latency": "延遲",
    "result.disclaimer.default": "此工具是訓練展示,不是實地排雷系統。",
    "result.cta.again": "重新分析",
    "result.cta.save": "存入報告",

    "risk.CLEAR": "低風險",
    "risk.UNCERTAIN": "不確定",
    "risk.SUSPECT": "疑似風險",
    "risk.HIGH_RISK": "高風險",

    "pattern.none": "未見明顯樣態",
    "pattern.butterfly_like": "翼狀可疑樣態",
    "pattern.star_like": "星狀可疑樣態",
    "pattern.polymer_disc_like": "聚合物盤狀樣態",
    "pattern.unknown": "無法判定",

    "evidence.shape": "形狀",
    "evidence.material": "材質外觀",
    "evidence.surface_position": "地表位置",
    "evidence.occlusion": "遮蔽",
    "evidence.image_quality": "影像品質",
    "evidence.context": "場景脈絡",
    "evidence.negative_control": "負例控制",

    "model.gemma": "Gemma 4 E4B",
    "model.fallback": "保守 fallback",
    "model.fixture": "固定 mock",

    "settings.title": "開發選項",
    "settings.language": "語言 · Language",
    "settings.mode": "推論模式",
    "settings.mode.dev_server": "dev_server · Gemma 4 E4B",
    "settings.mode.fixture": "fixture · 固定假資料",
    "settings.mode.rule_mock": "rule_mock · 規則假資料",
    "settings.endpoint": "Dev server endpoint",
    "settings.ruleMock.title": "RULE MOCK 輸入",
    "settings.scene": "場景",
    "settings.scene.clear_path": "清楚地表",
    "settings.scene.butterfly_like": "翼狀可疑物",
    "settings.scene.polymer_disc": "盤狀可疑物",
    "settings.scene.low_quality": "低品質影像",
    "settings.quality": "影像品質",
    "settings.quality.good": "清楚",
    "settings.quality.poor": "模糊/遮蔽",
    "settings.shape": "可疑形狀",
    "settings.shape.none": "沒有明顯可疑形狀",
    "settings.shape.butterfly_like": "翼狀",
    "settings.shape.star_like": "星狀",
    "settings.shape.polymer_disc_like": "聚合物盤狀",
    "settings.invalidJson": "注入壞 JSON",
    "settings.benchmark": "跑 fixture 批次評估",
    "settings.benchmark.waiting": "尚未執行。",
    "settings.benchmark.running": "批次評估中,Gemma 可能需要 30 秒以上。",
    "settings.benchmark.summary": "總數 {total} · 通過 {pass} · 失敗 {fail} · {ms}ms",
    "settings.benchmark.failed": "批次評估失敗:{msg}",
    "settings.benchmark.th.sample": "樣本",
    "settings.benchmark.th.expected": "預期",
    "settings.benchmark.th.result": "結果",
    "settings.benchmark.th.status": "狀態",
    "settings.benchmark.pass": "✓ 通過",
    "settings.benchmark.fail": "✗ {errors}",

    "samples.title": "訓練樣本",
    "samples.sub": "抽象、非功能性視覺樣態,只用於 UI 與 schema 模擬。",
    "sample.clear_path.title": "清楚地表",
    "sample.clear_path.hint": "負例控制",
    "sample.low_quality.title": "低品質",
    "sample.low_quality.hint": "應輸出不確定",
    "sample.butterfly_like.title": "翼狀可疑物",
    "sample.butterfly_like.hint": "疑似",
    "sample.polymer_disc.title": "盤狀可疑物",
    "sample.polymer_disc.hint": "高風險",

    "report.title": "Demo report",
    "report.empty": "尚無分析紀錄。",
    "report.summary": "共 {total} 筆 · 高風險 {high} · 疑似 {sus} · 不確定 {unc}",
    "report.copy": "複製報告",
    "report.download": "下載 JSON",

    "toast.reportCopied": "報告已複製",
    "toast.cameraUnavailable": "相機無法使用",
    "toast.cameraBlocked": "相機權限被拒",
    "toast.gemmaFallback": "Gemma 連線失敗,顯示 fallback",
    "toast.invalidJson": "已注入壞 JSON · schema fallback",
    "toast.benchmarkDone": "批次完成 {pass}/{total}",
    "toast.benchmarkFailed": "批次評估失敗",

    "fallback.explanation": "dev_server 無法使用:{msg}",
    "fallback.action": "影像尚未通過可靠模型判讀。請停止、不要觸碰可疑物,改用 fixture 或 rule_mock 繼續展示。",
    "fallback.limits": "這是開發環境 fallback,不代表模型推論結果。",
    "schemaIssue": "Schema issue: {errors}"
  },
  en: {
    "app.title": "Landmine Risk Training Simulator",
    "app.hint.default": "Pick a sample or upload an image. Stay 30 cm or more away.",
    "app.hint.sampleLoaded": "Sample loaded · {title}",
    "app.hint.uploaded": "Image loaded · tap the shutter",
    "app.hint.cameraReady": "Camera live · tap the shutter to analyze",
    "app.loading.gemma": "Running Gemma · 15-30s...",
    "app.loading.generic": "Analyzing...",

    "capture.upload": "Upload",
    "capture.samples": "Samples",
    "capture.camera": "Open camera",
    "capture.shutter.aria": "Analyze photo",
    "capture.settings.aria": "Developer settings",

    "result.back.aria": "Back",
    "result.menu.aria": "Menu",
    "drawer.close.aria": "Close",

    "result.breadcrumb.capture": "Capture",
    "result.breadcrumb.analyze": "Analyze",
    "result.breadcrumb.result": "Result",
    "result.riskLabel": "RISK LEVEL",
    "result.waiting": "Waiting for analysis",
    "result.card.evidence": "Evidence",
    "result.card.action": "Recommended action",
    "result.card.explanation": "AI explanation",
    "result.meta.model": "Inference source",
    "result.meta.pattern": "Suspected pattern",
    "result.meta.latency": "Latency",
    "result.disclaimer.default": "This tool is a training demo, not a real demining system.",
    "result.cta.again": "Analyze again",
    "result.cta.save": "Save to report",

    "risk.CLEAR": "Clear",
    "risk.UNCERTAIN": "Uncertain",
    "risk.SUSPECT": "Suspect",
    "risk.HIGH_RISK": "High Risk",

    "pattern.none": "No clear pattern",
    "pattern.butterfly_like": "Butterfly-like pattern",
    "pattern.star_like": "Star-like pattern",
    "pattern.polymer_disc_like": "Polymer disc-like pattern",
    "pattern.unknown": "Unable to determine",

    "evidence.shape": "Shape",
    "evidence.material": "Material",
    "evidence.surface_position": "Surface position",
    "evidence.occlusion": "Occlusion",
    "evidence.image_quality": "Image quality",
    "evidence.context": "Scene context",
    "evidence.negative_control": "Negative control",

    "model.gemma": "Gemma 4 E4B",
    "model.fallback": "Conservative fallback",
    "model.fixture": "Fixture mock",

    "settings.title": "Developer settings",
    "settings.language": "Language · 語言",
    "settings.mode": "Inference mode",
    "settings.mode.dev_server": "dev_server · Gemma 4 E4B",
    "settings.mode.fixture": "fixture · static mock",
    "settings.mode.rule_mock": "rule_mock · rule-based mock",
    "settings.endpoint": "Dev server endpoint",
    "settings.ruleMock.title": "RULE MOCK INPUTS",
    "settings.scene": "Scene",
    "settings.scene.clear_path": "Clear ground",
    "settings.scene.butterfly_like": "Butterfly-like object",
    "settings.scene.polymer_disc": "Disc-like object",
    "settings.scene.low_quality": "Low-quality image",
    "settings.quality": "Image quality",
    "settings.quality.good": "Good",
    "settings.quality.poor": "Blurred / occluded",
    "settings.shape": "Suspicious shape",
    "settings.shape.none": "None",
    "settings.shape.butterfly_like": "Butterfly-like",
    "settings.shape.star_like": "Star-like",
    "settings.shape.polymer_disc_like": "Polymer disc-like",
    "settings.invalidJson": "Inject invalid JSON",
    "settings.benchmark": "Run fixture benchmark",
    "settings.benchmark.waiting": "Not run yet.",
    "settings.benchmark.running": "Benchmark running · Gemma may take 30s+...",
    "settings.benchmark.summary": "Total {total} · Pass {pass} · Fail {fail} · {ms}ms",
    "settings.benchmark.failed": "Benchmark failed: {msg}",
    "settings.benchmark.th.sample": "Sample",
    "settings.benchmark.th.expected": "Expected",
    "settings.benchmark.th.result": "Result",
    "settings.benchmark.th.status": "Status",
    "settings.benchmark.pass": "✓ Pass",
    "settings.benchmark.fail": "✗ {errors}",

    "samples.title": "Training samples",
    "samples.sub": "Abstract non-functional visual patterns. UI and schema simulation only.",
    "sample.clear_path.title": "Clear ground",
    "sample.clear_path.hint": "Negative control",
    "sample.low_quality.title": "Low quality",
    "sample.low_quality.hint": "Expect uncertain",
    "sample.butterfly_like.title": "Butterfly-like",
    "sample.butterfly_like.hint": "Suspect",
    "sample.polymer_disc.title": "Disc-like",
    "sample.polymer_disc.hint": "High risk",

    "report.title": "Demo report",
    "report.empty": "No analysis runs yet.",
    "report.summary": "{total} runs · {high} high · {sus} suspect · {unc} uncertain",
    "report.copy": "Copy report",
    "report.download": "Download JSON",

    "toast.reportCopied": "Report copied",
    "toast.cameraUnavailable": "Camera unavailable",
    "toast.cameraBlocked": "Camera permission denied",
    "toast.gemmaFallback": "Gemma unreachable · showing fallback",
    "toast.invalidJson": "Invalid JSON injected · schema fallback",
    "toast.benchmarkDone": "Benchmark {pass}/{total}",
    "toast.benchmarkFailed": "Benchmark failed",

    "fallback.explanation": "dev_server unavailable: {msg}",
    "fallback.action": "This image did not pass reliable inference. Stop, do not touch the suspicious object. Switch to fixture or rule_mock to continue the demo.",
    "fallback.limits": "This is a development fallback and does not represent model inference.",
    "schemaIssue": "Schema issue: {errors}"
  }
};

const SUPPORTED = ["zh-Hant", "en"];
const STORAGE_KEY = "asper-halo.locale";
let currentLocale = detectInitialLocale();
const listeners = new Set();

function detectInitialLocale() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && SUPPORTED.includes(stored)) return stored;
  } catch (_) { /* ignore */ }
  return "en";
}

export function getLocale() {
  return currentLocale;
}

export function setLocale(locale) {
  if (!SUPPORTED.includes(locale) || locale === currentLocale) return;
  currentLocale = locale;
  try { localStorage.setItem(STORAGE_KEY, locale); } catch (_) { /* ignore */ }
  document.documentElement.setAttribute("lang", locale);
  applyTranslations(document);
  for (const listener of listeners) listener(locale);
}

export function onLocaleChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function t(key, vars) {
  const dict = dictionaries[currentLocale] ?? dictionaries["zh-Hant"];
  let value = dict[key];
  if (value === undefined) value = dictionaries["zh-Hant"][key] ?? key;
  if (vars) {
    for (const [name, val] of Object.entries(vars)) {
      value = value.replaceAll(`{${name}}`, String(val));
    }
  }
  return value;
}

export function applyTranslations(root = document) {
  for (const el of root.querySelectorAll("[data-i18n]")) {
    el.textContent = t(el.dataset.i18n);
  }
  for (const el of root.querySelectorAll("[data-i18n-aria]")) {
    el.setAttribute("aria-label", t(el.dataset.i18nAria));
  }
  for (const el of root.querySelectorAll("[data-i18n-placeholder]")) {
    el.setAttribute("placeholder", t(el.dataset.i18nPlaceholder));
  }
  for (const opt of root.querySelectorAll("option[data-i18n]")) {
    opt.textContent = t(opt.dataset.i18n);
  }
}

document.documentElement.setAttribute("lang", currentLocale);
