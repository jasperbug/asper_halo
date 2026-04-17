import {
  buildRuleMockResult,
  getFixtureResults,
  normalizeInferenceResult,
  schemaVersion,
  validateInferenceResult
} from "/shared/inference-contract.mjs";
import {
  applyTranslations,
  getLocale,
  onLocaleChange,
  setLocale,
  t
} from "/src/i18n.js?v=10";

const sampleIds = ["clear_path", "low_quality", "butterfly_like", "polymer_disc"];
const sampleImages = {
  clear_path: "/assets/scene-clear.svg",
  low_quality: "/assets/scene-blur.svg",
  butterfly_like: "/assets/scene-butterfly.svg",
  polymer_disc: "/assets/scene-disc.svg"
};

const els = {
  // Capture view
  previewImage: document.querySelector("#previewImage"),
  cameraPreview: document.querySelector("#cameraPreview"),
  captureCanvas: document.querySelector("#captureCanvas"),
  imageInput: document.querySelector("#imageInput"),
  uploadButton: document.querySelector("#uploadButton"),
  cameraButton: document.querySelector("#cameraButton"),
  samplesButton: document.querySelector("#samplesButton"),
  shutterButton: document.querySelector("#shutterButton"),
  settingsBtn: document.querySelector("#settingsBtn"),
  modeChip: document.querySelector("#modeChip"),
  modeChipLabel: document.querySelector("#modeChipLabel"),
  vfHint: document.querySelector("#vfHint"),
  vfTitle: document.querySelector("#vfTitle"),
  vfLoading: document.querySelector("#vfLoading"),
  vfLoadingText: document.querySelector("#vfLoadingText"),

  // Result view
  resultBackBtn: document.querySelector("#resultBackBtn"),
  resultMenuBtn: document.querySelector("#resultMenuBtn"),
  resultHeroImg: document.querySelector("#resultHeroImg"),
  riskBand: document.querySelector("#riskBand"),
  riskTitle: document.querySelector("#riskTitle"),
  riskSub: document.querySelector("#riskSub"),
  confRingProgress: document.querySelector("#confRingProgress"),
  confPct: document.querySelector("#confPct"),
  evidenceChips: document.querySelector("#evidenceChips"),
  actionCard: document.querySelector("#actionCard"),
  actionIcon: document.querySelector("#actionIcon"),
  actionText: document.querySelector("#actionText"),
  explanationText: document.querySelector("#explanationText"),
  modelMeta: document.querySelector("#modelMeta"),
  patternMeta: document.querySelector("#patternMeta"),
  latencyMeta: document.querySelector("#latencyMeta"),
  disclaimerText: document.querySelector("#disclaimerText"),
  analyzeAgainBtn: document.querySelector("#analyzeAgainBtn"),
  saveReportBtn: document.querySelector("#saveReportBtn"),

  // Drawers
  settingsDrawer: document.querySelector("#settingsDrawer"),
  samplesDrawer: document.querySelector("#samplesDrawer"),
  reportDrawer: document.querySelector("#reportDrawer"),

  // Settings drawer
  langToggle: document.querySelector("#langToggle"),
  modeSelect: document.querySelector("#modeSelect"),
  endpointInput: document.querySelector("#endpointInput"),
  sceneSelect: document.querySelector("#sceneSelect"),
  qualitySelect: document.querySelector("#qualitySelect"),
  shapeSelect: document.querySelector("#shapeSelect"),
  invalidButton: document.querySelector("#invalidButton"),
  runBenchmarkButton: document.querySelector("#runBenchmarkButton"),
  benchmarkArea: document.querySelector("#benchmarkArea"),
  benchmarkSummary: document.querySelector("#benchmarkSummary"),
  benchmarkBody: document.querySelector("#benchmarkBody"),

  // Samples drawer
  sampleStrip: document.querySelector("#sampleStrip"),

  // Report drawer
  historySummary: document.querySelector("#historySummary"),
  reportText: document.querySelector("#reportText"),
  copyReportButton: document.querySelector("#copyReportButton"),
  downloadReportButton: document.querySelector("#downloadReportButton"),

  // Misc
  toast: document.querySelector("#toast")
};

const state = {
  selectedSample: "clear_path",
  hintState: "default",
  imageDataUrl: null,
  cameraStream: null,
  lastResult: null,
  currentMetadata: {
    source_type: "synthetic_render",
    render_style: "abstract_fixture"
  },
  benchmark: null,
  history: []
};

const CONF_CIRCUMFERENCE = 163.36;

/* =================== View toggle =================== */
function setView(name) {
  document.body.dataset.view = name;
  if (name === "result") window.scrollTo({ top: 0, behavior: "instant" });
}

/* =================== Drawer =================== */
function openDrawer(drawer) {
  drawer.hidden = false;
  document.body.style.overflow = "hidden";
}

function closeDrawer(drawer) {
  drawer.hidden = true;
  document.body.style.overflow = "";
}

function closeAllDrawers() {
  [els.settingsDrawer, els.samplesDrawer, els.reportDrawer].forEach((d) => {
    if (!d.hidden) closeDrawer(d);
  });
}

for (const el of document.querySelectorAll("[data-close-drawer]")) {
  el.addEventListener("click", (event) => {
    const drawer = event.currentTarget.closest(".drawer");
    if (drawer) closeDrawer(drawer);
  });
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeAllDrawers();
});

/* =================== Toast =================== */
let toastTimer = null;
function showToast(text, duration = 1800) {
  els.toast.textContent = text;
  els.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { els.toast.hidden = true; }, duration);
}

/* =================== Inference mode chip =================== */
function setInferenceMode(mode) {
  els.modeSelect.value = mode;
  const labels = {
    dev_server: "dev_server",
    fixture: "fixture",
    rule_mock: "rule_mock"
  };
  els.modeChipLabel.textContent = labels[mode] ?? mode;
}

function normalizeEndpoint(endpoint) {
  const trimmed = String(endpoint ?? "").trim();
  if (trimmed === "http://127.0.0.1:8080/analyze" || trimmed === "http://localhost:8080/analyze") {
    return "http://127.0.0.1:5173/analyze";
  }
  return trimmed || "http://127.0.0.1:5173/analyze";
}

/* =================== Language toggle =================== */
function syncLangToggle() {
  const current = getLocale();
  for (const btn of els.langToggle.querySelectorAll(".lang-btn")) {
    const active = btn.dataset.lang === current;
    btn.setAttribute("aria-checked", String(active));
    btn.classList.toggle("active", active);
  }
}

els.langToggle.addEventListener("click", (event) => {
  const btn = event.target.closest(".lang-btn");
  if (!btn) return;
  setLocale(btn.dataset.lang);
});

/* =================== Hint text =================== */
function refreshHint() {
  switch (state.hintState) {
    case "sampleLoaded": {
      const sampleTitle = t(`sample.${state.selectedSample}.title`);
      els.vfHint.textContent = t("app.hint.sampleLoaded", { title: sampleTitle });
      break;
    }
    case "uploaded":
      els.vfHint.textContent = t("app.hint.uploaded");
      break;
    case "cameraReady":
      els.vfHint.textContent = t("app.hint.cameraReady");
      break;
    default:
      els.vfHint.textContent = t("app.hint.default");
  }
}

/* =================== Samples =================== */
function renderSamples() {
  els.sampleStrip.innerHTML = "";
  for (const id of sampleIds) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "sample-card";
    button.dataset.sampleId = id;
    button.dataset.active = String(id === state.selectedSample);
    const img = document.createElement("img");
    img.alt = "";
    img.src = sampleImages[id];
    const titleEl = document.createElement("span");
    titleEl.textContent = t(`sample.${id}.title`);
    const hintEl = document.createElement("small");
    hintEl.textContent = t(`sample.${id}.hint`);
    button.append(img, titleEl, hintEl);
    button.addEventListener("click", () => {
      selectSample(id);
      closeDrawer(els.samplesDrawer);
    });
    els.sampleStrip.append(button);
  }
}

function selectSample(id) {
  const sampleId = sampleIds.includes(id) ? id : sampleIds[0];
  state.selectedSample = sampleId;
  state.imageDataUrl = null;
  state.currentMetadata = {
    source_type: "synthetic_render",
    render_style: "abstract_fixture"
  };
  els.previewImage.src = sampleImages[sampleId];
  els.previewImage.hidden = false;
  els.cameraPreview.hidden = true;
  els.sceneSelect.value = sampleId;
  els.qualitySelect.value = sampleId === "low_quality" ? "poor" : "good";
  els.shapeSelect.value =
    sampleId === "polymer_disc"
      ? "polymer_disc_like"
      : sampleId === "butterfly_like"
        ? "butterfly_like"
        : "none";
  state.hintState = "sampleLoaded";
  refreshHint();
  renderSamples();
}

/* =================== Camera =================== */
async function startCamera() {
  if (!navigator.mediaDevices?.getUserMedia) {
    showToast(t("toast.cameraUnavailable"));
    return;
  }

  stopCamera();
  try {
    state.cameraStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" } },
      audio: false
    });
    els.cameraPreview.srcObject = state.cameraStream;
    await els.cameraPreview.play();
    els.previewImage.hidden = true;
    els.cameraPreview.hidden = false;
    state.hintState = "cameraReady";
    refreshHint();
  } catch (error) {
    showToast(t("toast.cameraBlocked"));
    console.warn(error);
  }
}

function stopCamera() {
  if (!state.cameraStream) return;
  for (const track of state.cameraStream.getTracks()) track.stop();
  state.cameraStream = null;
}

function captureCameraFrame() {
  if (!state.cameraStream) return false;
  const video = els.cameraPreview;
  const canvas = els.captureCanvas;
  canvas.width = video.videoWidth || 1280;
  canvas.height = video.videoHeight || 720;
  const context = canvas.getContext("2d");
  context.drawImage(video, 0, 0, canvas.width, canvas.height);
  state.imageDataUrl = canvas.toDataURL("image/jpeg", 0.88);
  els.previewImage.src = state.imageDataUrl;
  els.previewImage.hidden = false;
  els.cameraPreview.hidden = true;
  state.currentMetadata = {
    source_type: "live_capture",
    render_style: "unknown"
  };
  stopCamera();
  return true;
}

/* =================== Upload =================== */
function readUploadedImage(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.addEventListener("load", () => {
    state.imageDataUrl = String(reader.result);
    state.selectedSample = "upload";
    state.currentMetadata = {
      source_type: "uploaded",
      render_style: "unknown"
    };
    setInferenceMode("dev_server");
    els.previewImage.src = state.imageDataUrl;
    els.previewImage.hidden = false;
    els.cameraPreview.hidden = true;
    state.hintState = "uploaded";
    refreshHint();
    renderSamples();
  });
  reader.readAsDataURL(file);
}

/* =================== Analyze =================== */
async function getCurrentImageDataUrl() {
  const image = els.previewImage;
  await waitForImage(image);
  if (!image.complete || !image.naturalWidth) return null;

  const canvas = els.captureCanvas;
  const maxSide = 768;
  const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
  canvas.width = Math.max(96, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(96, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext("2d");
  context.fillStyle = "#f7f8f5";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.88);
}

function waitForImage(image) {
  if (image.complete && image.naturalWidth > 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      cleanup();
      reject(new Error("image did not finish loading"));
    }, 2500);
    const cleanup = () => {
      window.clearTimeout(timeout);
      image.removeEventListener("load", onLoad);
      image.removeEventListener("error", onError);
    };
    const onLoad = () => { cleanup(); resolve(); };
    const onError = () => { cleanup(); reject(new Error("image failed to load")); };
    image.addEventListener("load", onLoad, { once: true });
    image.addEventListener("error", onError, { once: true });
  });
}

async function runDevServerInference(start) {
  const imageDataUrl = await getCurrentImageDataUrl();
  els.endpointInput.value = normalizeEndpoint(els.endpointInput.value);
  const payload = {
    schema_version: schemaVersion,
    image_data_url: imageDataUrl,
    selected_sample: state.selectedSample,
    scene: els.sceneSelect.value,
    quality: els.qualitySelect.value,
    shape: els.shapeSelect.value,
    source_type: state.currentMetadata.source_type,
    render_style: state.currentMetadata.render_style,
    locale: getLocale()
  };

  const response = await fetch(els.endpointInput.value, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload)
  });

  if (!response.ok) throw new Error(`dev_server returned ${response.status}`);
  const result = await response.json();
  return normalizeInferenceResult(result, performance.now() - start, getLocale());
}

async function analyze() {
  if (state.cameraStream) captureCameraFrame();

  const mode = els.modeSelect.value;
  const start = performance.now();
  els.shutterButton.disabled = true;
  els.vfLoading.hidden = false;
  els.vfLoadingText.textContent =
    mode === "dev_server" ? t("app.loading.gemma") : t("app.loading.generic");

  try {
    let result;
    if (mode === "fixture") {
      const fixtures = getFixtureResults(getLocale());
      result = fixtures[state.selectedSample] ?? fixtures.low_quality;
    } else if (mode === "rule_mock") {
      result = buildRuleMockResult({
        scene: els.sceneSelect.value,
        quality: els.qualitySelect.value,
        shape: els.shapeSelect.value,
        locale: getLocale()
      });
    } else {
      result = await runDevServerInference(start);
    }

    const normalized = normalizeInferenceResult(result, performance.now() - start, getLocale());
    renderResult(normalized);
    setView("result");
  } catch (error) {
    const fallback = normalizeInferenceResult(
      {
        risk_level: "UNCERTAIN",
        suspected_pattern: "unknown",
        confidence: 0.3,
        visible_evidence: ["context", "image_quality"],
        explanation: t("fallback.explanation", { msg: error.message }),
        recommended_action: t("fallback.action"),
        limitations: t("fallback.limits"),
        output_locale: getLocale(),
        model_id: "dev-server-fallback",
        latency_ms: Math.round(performance.now() - start)
      },
      performance.now() - start,
      getLocale()
    );
    renderResult(fallback);
    setView("result");
    showToast(t("toast.gemmaFallback"));
  } finally {
    els.shutterButton.disabled = false;
    els.vfLoading.hidden = true;
  }
}

function injectInvalidJson() {
  const badResult = normalizeInferenceResult({
    risk_level: "SAFE",
    confidence: "very high"
  }, 0, getLocale());
  renderResult(badResult);
  setView("result");
  closeDrawer(els.settingsDrawer);
  showToast(t("toast.invalidJson"));
}

/* =================== Render result =================== */
function renderResult(result) {
  state.lastResult = result;
  state.history.unshift({
    timestamp: new Date().toISOString(),
    sample: state.selectedSample,
    mode: els.modeSelect.value,
    source_type: state.currentMetadata.source_type,
    render_style: state.currentMetadata.render_style,
    locale: getLocale(),
    result
  });
  state.history = state.history.slice(0, 12);

  const validation = validateInferenceResult(result);

  const heroSrc =
    state.imageDataUrl ||
    (state.selectedSample && sampleImages[state.selectedSample]) ||
    els.previewImage?.src ||
    "";
  if (heroSrc) els.resultHeroImg.src = heroSrc;

  els.riskBand.dataset.risk = result.risk_level;
  els.riskTitle.textContent = t(`risk.${result.risk_level}`);
  els.riskSub.textContent =
    result.suspected_pattern && result.suspected_pattern !== "none" && result.suspected_pattern !== "unknown"
      ? `${t(`pattern.${result.suspected_pattern}`)} · ${result.suspected_pattern}`
      : t(`pattern.${result.suspected_pattern}`);

  const confPct = Math.round(result.confidence * 100);
  els.confPct.textContent = `${confPct}%`;
  const offset = CONF_CIRCUMFERENCE * (1 - result.confidence);
  els.confRingProgress.style.strokeDashoffset = String(offset);

  els.evidenceChips.dataset.risk = result.risk_level;
  els.evidenceChips.innerHTML = "";
  if (!result.visible_evidence?.length) {
    const empty = document.createElement("span");
    empty.className = "chip";
    empty.textContent = "—";
    els.evidenceChips.append(empty);
  } else {
    for (const key of result.visible_evidence) {
      const chip = document.createElement("span");
      chip.className = "chip";
      const dot = document.createElement("span");
      dot.className = "dot";
      const label = document.createElement("span");
      label.textContent = t(`evidence.${key}`);
      chip.append(dot, label);
      els.evidenceChips.append(chip);
    }
  }

  els.actionCard.dataset.risk = result.risk_level;
  els.actionIcon.textContent = actionGlyph(result.risk_level);
  els.actionText.textContent = result.recommended_action;

  els.explanationText.textContent = result.explanation;

  els.modelMeta.textContent = modelLabel(result.model_id);
  els.patternMeta.textContent = t(`pattern.${result.suspected_pattern}`);
  els.latencyMeta.textContent = `${result.latency_ms}ms`;

  els.disclaimerText.textContent = validation.ok
    ? (result.limitations || t("result.disclaimer.default"))
    : t("schemaIssue", { errors: validation.errors.join("; ") });

  renderReport();
}

function actionGlyph(risk) {
  return {
    CLEAR: "✓",
    UNCERTAIN: "?",
    SUSPECT: "!",
    HIGH_RISK: "!"
  }[risk] ?? "•";
}

function modelLabel(modelId) {
  if (modelId === "gemma-4-e4b-local") return t("model.gemma");
  if (modelId?.includes("fallback")) return t("model.fallback");
  if (modelId?.startsWith("fixture-mock")) return t("model.fixture");
  return modelId ?? "—";
}

/* =================== Report =================== */
function renderReport() {
  const counts = state.history.reduce(
    (acc, item) => {
      acc[item.result.risk_level] += 1;
      return acc;
    },
    { CLEAR: 0, UNCERTAIN: 0, SUSPECT: 0, HIGH_RISK: 0 }
  );

  if (state.history.length === 0) {
    els.historySummary.textContent = t("report.empty");
  } else {
    els.historySummary.textContent = t("report.summary", {
      total: state.history.length,
      high: counts.HIGH_RISK,
      sus: counts.SUSPECT,
      unc: counts.UNCERTAIN
    });
  }

  els.reportText.value = JSON.stringify(
    {
      generated_at: new Date().toISOString(),
      schema_version: schemaVersion,
      locale: getLocale(),
      disclaimer:
        "Training demo only. This report is not a professional explosive ordnance assessment.",
      summary: counts,
      source_type: state.currentMetadata.source_type,
      render_style: state.currentMetadata.render_style,
      last_result: state.lastResult,
      recent_runs: state.history,
      benchmark: state.benchmark
    },
    null,
    2
  );
}

async function copyReport() {
  await navigator.clipboard.writeText(els.reportText.value);
  showToast(t("toast.reportCopied"));
}

function downloadReport() {
  const blob = new Blob([els.reportText.value], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `asper-halo-report-${Date.now()}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

/* =================== Benchmark =================== */
async function runBenchmark() {
  els.runBenchmarkButton.disabled = true;
  els.benchmarkArea.hidden = false;
  els.benchmarkSummary.textContent = t("settings.benchmark.running");
  els.benchmarkBody.innerHTML = "";

  try {
    const response = await fetch("/benchmark", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ locale: getLocale() })
    });
    if (!response.ok) throw new Error(`benchmark returned ${response.status}`);

    const benchmark = await response.json();
    state.benchmark = benchmark;
    renderBenchmark(benchmark);
    renderReport();
    showToast(t("toast.benchmarkDone", {
      pass: benchmark.summary.pass,
      total: benchmark.summary.total
    }));
  } catch (error) {
    els.benchmarkSummary.textContent = t("settings.benchmark.failed", { msg: error.message });
    showToast(t("toast.benchmarkFailed"));
  } finally {
    els.runBenchmarkButton.disabled = false;
  }
}

function renderBenchmark(benchmark) {
  els.benchmarkSummary.textContent = t("settings.benchmark.summary", {
    total: benchmark.summary.total,
    pass: benchmark.summary.pass,
    fail: benchmark.summary.fail,
    ms: benchmark.duration_ms
  });
  els.benchmarkBody.innerHTML = "";
  for (const item of benchmark.results) {
    const row = document.createElement("tr");
    row.dataset.pass = String(item.pass);
    const expectedLabels = item.expected_risk_levels.map((lvl) => t(`risk.${lvl}`)).join(" / ");
    const resultLabel = t(`risk.${item.result.risk_level}`);
    const status = item.pass
      ? t("settings.benchmark.pass")
      : t("settings.benchmark.fail", { errors: item.errors.join("; ") });
    row.innerHTML = `
      <td>${escapeHtml(item.label)}<br><small style="color:var(--ink-dim)">${escapeHtml(item.id)}</small></td>
      <td>${escapeHtml(expectedLabels)}</td>
      <td>${escapeHtml(resultLabel)}<br><small style="color:var(--ink-dim)">${item.result.latency_ms}ms</small></td>
      <td>${escapeHtml(status)}</td>
    `;
    els.benchmarkBody.append(row);
  }
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

/* =================== Service worker =================== */
function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("/service-worker.js").then((registration) => {
    registration.waiting?.postMessage("SKIP_WAITING");
    registration.addEventListener("updatefound", () => {
      registration.installing?.addEventListener("statechange", () => {
        if (registration.waiting) registration.waiting.postMessage("SKIP_WAITING");
      });
    });
  }).catch((error) => {
    console.warn("Service worker registration failed", error);
  });
}

/* =================== Event wiring =================== */
els.uploadButton.addEventListener("click", () => els.imageInput.click());
els.imageInput.addEventListener("change", (event) => readUploadedImage(event.target.files?.[0]));
els.cameraButton.addEventListener("click", startCamera);
els.samplesButton.addEventListener("click", () => openDrawer(els.samplesDrawer));
els.settingsBtn.addEventListener("click", () => openDrawer(els.settingsDrawer));
els.modeChip.addEventListener("click", () => openDrawer(els.settingsDrawer));
els.shutterButton.addEventListener("click", analyze);

els.modeSelect.addEventListener("change", (e) => setInferenceMode(e.target.value));

els.resultBackBtn.addEventListener("click", () => setView("capture"));
els.resultMenuBtn.addEventListener("click", () => openDrawer(els.settingsDrawer));
els.analyzeAgainBtn.addEventListener("click", () => setView("capture"));
els.saveReportBtn.addEventListener("click", () => openDrawer(els.reportDrawer));

els.invalidButton.addEventListener("click", injectInvalidJson);
els.runBenchmarkButton.addEventListener("click", runBenchmark);

els.copyReportButton.addEventListener("click", copyReport);
els.downloadReportButton.addEventListener("click", downloadReport);

/* =================== Locale change =================== */
onLocaleChange(() => {
  applyTranslations();
  syncLangToggle();
  renderSamples();
  refreshHint();
  if (state.lastResult) renderResult(state.lastResult);
  else renderReport();
});

/* =================== Init =================== */
applyTranslations();
syncLangToggle();
renderSamples();
selectSample("clear_path");
state.hintState = "default";
refreshHint();
setInferenceMode("dev_server");
renderReport();
registerServiceWorker();
