# ASPER HALO 本機模擬器

[English](./README.md) · **繁體中文**

ASPER HALO 是一套本機優先 (local-first) 的訓練展示系統,用單張手機影像評估可疑物件的視覺風險。本專案起始於可執行的 Web/PWA 模擬器與 Android 骨架,兩者共用同一份 Gemma 風格 JSON 契約。

## 啟動 Web/PWA 模擬器

在第一個終端機啟動本機 Gemma 4 伺服器:

```sh
npm run gemma
```

在另一個終端機啟動模擬器 bridge 與 UI:

```sh
npm run dev
```

打開 `http://127.0.0.1:5173`。

Web 模擬器支援:

- 相機拍攝或圖片上傳
- 抽象訓練場景樣本 (fixture)
- `fixture`、`rule_mock`、`dev_server` 三種推論模式
- `dev_server` 透過 `http://127.0.0.1:5173/analyze` 呼叫本機 Gemma 4 E4B
- Schema 驗證與安全 fallback 至 `UNCERTAIN`
- Demo 報告產生

### UI 版面

模擬器為手機優先設計 (桌面顯示為 Pixel 8 尺寸的手機外框,最大 412×915):

- **拍攝頁 (Capture view)** — 深色全螢幕取景框 + 中央快門 + 左右「上傳/樣本」按鈕;頂端為推論模式 chip 與齒輪圖示。
- **結果頁 (Result view)** — 淺色版面,以色帶呈現風險等級 (`CLEAR`/`UNCERTAIN`/`SUSPECT`/`HIGH_RISK` → 綠/琥珀/橘/紅)、信心度環、evidence chips、建議動作卡,以及 AI 說明。**不產生影像 overlay 或 bounding box**,模型回傳純文字。
- **Drawer (底部抽屜)** — 開發選項 (推論模式 / dev endpoint / rule_mock 輸入 / 壞 JSON 注入 / fixture 批次評估)、訓練樣本、Demo 報告 JSON 都收入底部抽屜,需要時才拉出。

點快門開始分析,成功或進入 schema fallback 時會自動切到結果頁。

## 驗證契約

```sh
npm test
```

## 執行 Fixture 批次評估

保持 `npm run gemma` 與 `npm run dev` 在跑,另開終端機:

```sh
npm run benchmark:fixtures
```

批次評估讀取 `tests/fixtures/manifest.json`。正向 (類地雷渲染) fixture **不可** 被判成 `CLEAR`。

目前簡短跑分摘要見 [`docs/model-benchmark-summary.md`](./docs/model-benchmark-summary.md)。

## Android 骨架

`android/` 資料夾內為 Kotlin + Compose + CameraX 骨架,具備三層可替換引擎:

- `MockGemmaEngine`
- `DevServerGemmaEngine`
- `LiteRtGemmaEngine`

目前這台機器仍需先安裝 JDK 與 Android SDK 才能建置 Android 專案。詳見 `docs/android-emulator-setup.md`。

## 安全邊界

本專案是**訓練與 Hackathon 展示環境**。它不辨識真實爆裂物、不取代專業排雷流程、也不提供製造、處置或操作指引。所有安全相關文案都刻意保持高層級、不涉及具體技術細節。

## 目前使用的模型

真實本機模型路徑為 Gemma 4 E4B GGUF,透過 `llama-server` 提供:

- 模型:`ggml-org/gemma-4-E4B-it-GGUF:Q4_K_M`
- 本機 endpoint:`http://127.0.0.1:8080/v1/chat/completions`
- 模擬器 bridge:`http://127.0.0.1:5173/analyze`
- reasoning:已關閉,因此 bridge 收到的 JSON 直接放在 `message.content`
- 媒體路徑:`/tmp/asper-halo-media`,上傳影像以本機 `file://` 方式交給 Gemma,避免 data URL 過長易碎

若 Gemma 無法使用、回傳格式錯誤、或收到的影像太小無法過 vision 前處理,bridge 會 fallback 到保守原型模型,並在結果中明確標示。
