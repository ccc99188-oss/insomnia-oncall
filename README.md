# 值班常見主訴：病人睡不著怎麼辦？

給實習醫學生的值班講義網站：https://ccc99188-oss.github.io/insomnia-oncall/

## 從 Claude Doc 講義更新網站

1. 把講義匯出成 markdown，存成檔案（例如 `handout.md`，不要放進這個 repo，裡面有院內藥碼）。
2. `node tools/sync-from-doc.js handout.md`：刪除藥碼與缺藥標示、加上章節錨點、計算器、藥物搜尋、已查證的出處，寫入 `content/content.md`。仍有藥碼時會停下來，不寫入。加 `--check` 只比對、不寫入。
3. `node tools/build.js`：產生 `index.html`、`pocket.html`、`sw.js`。
4. commit、push，GitHub Pages 約 1 分鐘後更新。

## 檔案

- `content/content.md`：網站內文（由 sync 產生，`{#id}` 是錨點，`{{...}}` 是互動元件位置）
- `content/cases.js`：案例題庫（只在網站，不來自講義）
- `tools/calculators.js`：4AT、PAWSS、CIWA-Ar 題目；`calc.js`：計分
- `app.js`：互動案例與藥物搜尋
- `tools/make-icons.js`：App 圖示；`tools/og.html`：LINE 分享預覽圖的原稿（用 Edge headless 截成 `og-image.png`）
