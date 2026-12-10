# 值班常見主訴：病人睡不著怎麼辦？

給實習醫學生的值班講義網站：https://ccc99188-oss.github.io/insomnia-oncall/

- 內容來源：`content/content.md`（`{#id}` 是章節錨點，`{{CALC:x}}` 是計算器位置）
- 計算器題目：`tools/calculators.js`；計分：`calc.js`
- 案例題庫：`content/cases.js`；案例互動與藥物搜尋：`app.js`
- 一頁式口袋卡 `pocket.html`：由 build 從 content.md 的口袋卡與「接到電話時」段落產生
- 產生網頁：`node tools/build.js`（輸出 `index.html` 與 `sw.js`，離線快取版本會自動更新）
- 重畫圖示：`node tools/make-icons.js`
