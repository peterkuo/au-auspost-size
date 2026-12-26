# au-auspost-size 專案知識庫

> 最後壓縮日期：2026-12-27
> 本檔為 `au-auspost-size` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後建議 ≤ 150 行）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 專案願景與「為什麼要做」
- 讓在澳洲寄信或寄國內包裹的使用者，輸入長寬高與重量後 1 秒看懂是否符合 Small/Large Letter、Own Packaging 的 250 kg/m³ 體積重是否暴增、以及改用 5 kg 均一價 Prepaid Satchel 是否更省錢。

### 🏛️ 不可動憲法原則
- **(A) 類硬地區限定 (`AU`)**：僅針對澳洲（Australia / `AU`）Australia Post 國內寄件規格與費率設計，公開清單標記 `data-region="AU"`。
- **語系規則**：產品內文 UI 支援 `en`（不支援之瀏覽器首選語系回退 `en`）；`tools/directory-names.json` 維持全 18 語系並註明適用澳洲。
- **雙導流與極簡品味**：`#moreApps` 僅放「？」底部、`#share` 放「？」頂端（R053 個人工具）；零外部 CDN、零上傳、數字 `tabular-nums` 不抖動。
- **100% 本機試算＋明確免責**：結果區與「？」頁面明示「僅供本機試算參考，非正式郵政／法律／稅務／財務意見」及 2025–2026 官方常數依據。

### 🗣️ 真人關鍵原話摘錄
- `2026-12-27`：「Australia Post domestic letter (small/large) and parcel weight/cubic-weight tiers (up to 5kg flat-rate satchels & boxes, Parcel Post vs Express Post)」

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- `2026-12-27`｜Prepaid Satchel 3D 裝袋幾何近似｜平面郵袋標示尺寸（如 Small 355 × 225 mm）無法直接套用 2D `L ≤ 355 && W ≤ 225`，因為盒體厚度 `h` 會吃掉長寬周長各約 `h`。｜將三邊排序 `h ≤ w ≤ l`，以 `w + h ≤ satchelShort` 且 `l + h ≤ satchelLong` 估算實際裝袋寬裕度，避免誤判塞不下。
- `2026-12-27`｜體積重陷阱（Cubic Trap）偵測｜Australia Post 自備外箱按 `max(實重, L×W×H(m)×250)` 計費；但 5 kg 以下 Prepaid Satchel / Flat-Rate Box 只要封口貼平就**不計體積重**。｜引擎主動比對 `own[service]` 與 `bestSatchel[service]`，當郵袋避開體積重跳級或避開 >5 kg 分區計費時立即於 Hero 卡片提示可省金額。

## ⭐ 第三層：核心決策與踩坑解法

### 關鍵決策
- `2026-12-27`｜內聯 SVG 雙欄圖表（Weight Gauge + Footprint Fit）｜左欄以橫條對比實際重 vs 體積重與 5 kg 均一上限線，右欄繪製物品折疊投影與推薦信封／郵袋外框，零外部相依且離線單檔完整可用。

### 🚫 故意不做／已否決方案
- 不內建全澳 4 位數郵遞區號矩陣表（>5 kg 分區計費依寄收雙方郵編組別跳表，體積龐大且每年浮動；改採明確提示 `>5 kg Zone Pricing` 並顯示基本起跳價）。

## 📥 第四層：近期討論收件區（待壓縮）

（目前無）
