# au-auspost-size 接手紀錄

## 專案定位與地區標記
- **產品名稱**：Australia Post Size & Rate（中文：澳洲郵政尺寸與運費試算）
- **Slug / Repo**：`au-auspost-size` / `peterkuo/au-auspost-size`
- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2 地區代碼：**`AU`**（公開清單 `webApps` 標記 `data-region="AU"`）。
- **語系政策**：依 `webapp-kit/languages.md` 規範與 Beta 階段派工規格，產品內文 UI 支援 `en`（不支援之瀏覽器首選語系自動回退 `en`）；`tools/directory-names.json` 已填齊全部 18 語系簡短名稱並附澳洲地區標示。
- **目前版本**：`v002 · Beta`（`version.js` 為 `v002`，頁首純文字低調顯示 `v002 · Beta by TaiOne`；已封存 `history/v001.html`）。

## 檔案分工、雙導流與離線單檔
- `calc.js`：Australia Post 2025–2026 國內信件（Small/Large）、體積重（`L×W×H × 250`）、Prepaid Satchels（`XS`–`XL`）、Flat-Rate Boxes（`S`–`XL`）與 Own Packaging（≤5 kg 均一級距 / >5 kg 分區計費 / 22 kg·105 cm·0.25 m³ 上限）純數學引擎。
- `app.js` / `index.html` / `style.css`：主畫面即時試算與 SVG 重量／尺寸比對圖，含 5 個快速預設、mm/cm 與 g/kg 切換、Parcel vs Express 並排比價、Copy summary、Reset + Undo；「？」彈窗頂端放 `#share`（R053 個人工具分流），底部放 `#moreApps`（`https://peterkuo.github.io/webApps/`）與 `#feedback`（`https://peterkuo.github.io/webApps/feedback/`）。
- `offline.html`：由 `node tools/prepare-preview.mjs` 建置之單檔零 CDN 離線版，僅白名單保留 `#moreApps` 與 `#feedback`，含完整 MIT License。

## 本機預覽、測試與共用閘門
```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```
共用庫品質閘門：
```sh
node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs au-auspost-size --strict
node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs au-auspost-size
```

## GitHub 儲存庫、Pages 與公開目錄狀態
- **目前狀態**：**已完成本機驗收與乾淨 `git commit`（`main` 分支），待「GH 發布員」統一單線建倉、推送、啟用 Pages 與投遞 `directory-queue`**（依 GH 單線解耦規範，開發對話不自行呼叫 `gh repo create` 或等待 `gh-throttle`）。
- **預定 GitHub 儲存庫**：`https://github.com/peterkuo/au-auspost-size`（Public，主分支 `main`）
- **預定 Pages 正式網址**：`https://peterkuo.github.io/au-auspost-size/`（`main` `/` 根目錄部署，HTTPS 強制）
- **公開清單預定標記**：`data-region="AU"`、`Beta` 標籤、`tools/directory-names.json` 已齊備 18 語系。
- **Local 測試清單**：已透過 `catalog.mjs --add au-auspost-size "Australia Post Size & Rate"` 登記。

## 已測項目與結果
- `node tools/icons.mjs`：PASS（產出 `icons/app-180.png`、`app-192.png`、`app-512.png`）
- `node tools/prepare-preview.mjs`：PASS（確認 `v001`，同步產出 `offline.html`）
- `node --test tools/verify.mjs`：19/19 PASS（含 `calc.js` 信件邊界／體積重／郵袋省錢／最大限制單元測試、`en` 回退、18 語 `directory-names.json`、離線白名單與 SW 一致性）
- `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs au-auspost-size --strict`：PASS（0 error, 0 warn）
- `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs au-auspost-size`：PASS（5/5 gates）

## 免責與法規常數依據
- 主畫面結果區與「？」說明頁均明示「僅供本機試算參考，非正式郵政／法律／稅務／財務意見」。
- 模型依據：Australia Post 2025–2026 國內零售費率與規格常數（含 2026 年 7 月調整：$1.85 Small Letter、$3.70/$5.55/$9.00 Large Letter、250 kg/m³ 體積重公式、XS–XL Prepaid Satchels $10.55–$24.95 Parcel / $13.55–$33.45 Express、≤5 kg 均一價上限與 22 kg / 105 cm / 0.25 m³ 標準上限）。

## 已知限制與下一步
- 超過 5 kg（實重或體積重）且放不下 5 kg 均一價郵袋／郵箱時，Australia Post 依寄件與收件郵遞區號距離分區計費，本工具僅顯示基本起跳價並提示前往 `auspost.com.au` 查詢確切郵區費率。
- 待「GH 發布員」建倉、推送、啟用 Pages 並投遞 `directory-queue`（`data-region="AU"`）。
- 待未來轉正（移除 `Beta`）前補齊 5 角色黑盒假人驗貨（Persona QA）與全 18 語系評估。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T18:55:00.413Z
- **GitHub 儲存庫**：https://github.com/peterkuo/au-auspost-size（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/au-auspost-size/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs au-auspost-size --sync --queue` 投遞至 `webApps` 待合批收錄。

## Wave 3 底線修繕紀錄（v002）
- 補齊全域 `[hidden] { display: none !important; }`（R105）與 `#toast:not(:popover-open):not(.show) { display: none }`（R154）。
- 修正 `locales.js` 中 `savingTipAmount`（`${amt} AUD` → `AUD {amt}`）與 `letterFallbackNote`（`(${cost})` → `({cost})`，消除 `fmtAud` 雙重 `$`）。
- 封存 `v001`（`700ff94`）至 `history/v001.html`，重建 `offline.html`；`verify.mjs` 19/19 PASS、`stability-lint` 0 error、`stability-smoke` 8/8 gates PASS。
