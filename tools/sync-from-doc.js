// Turn a markdown export of the Claude Doc handout into content/content.md.
// Usage: node tools/sync-from-doc.js <exported.md> [--check]
//   --check  only compare with the current content.md, write nothing
// Website-only changes (no drug codes, anchors, calculators, cases from content/cases.js,
// verified citations) are re-applied here, so the doc stays the single source of the text.
const fs = require("fs");
const path = require("path");

const [, , src, flag] = process.argv;
if (!src) { console.error("usage: node tools/sync-from-doc.js <exported.md> [--check]"); process.exit(1); }
const out = path.join(__dirname, "..", "content", "content.md");
let s = fs.readFileSync(src, "utf8").replace(/\r\n/g, "\n");
const notes = [];

// patch helpers: must = fail if the anchor text is gone; opt = skip quietly (doc may already contain the fix)
function must(a, b, label) {
  if (!s.includes(a)) throw new Error(`找不到要修改的段落：${label}\n  「${a.slice(0, 60)}…」\n講義這段可能改過了，請更新 tools/sync-from-doc.js。`);
  s = s.split(a).join(b);
}
function opt(a, b, label) {
  if (s.includes(a)) s = s.split(a).join(b); else notes.push(`略過（講義已不同）：${label}`);
}

// 1. markdown escapes from the export
s = s.replace(/&#91;/g, "[").replace(/\\\[/g, "[").replace(/\\\]/g, "]");

// 2. byline date → ISO
const MON = { Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12 };
s = s.replace(/^(實習醫學生教學講義 · )(\w{3}) (\d{1,2}), (\d{4})/m, (m, p, mo, d, y) => `${p}${y}-${String(MON[mo]).padStart(2, "0")}-${d.padStart(2, "0")}`);

// 3. public site: no hospital drug codes, no shortage flags
s = s.replace(/（[A-Z]{2,3}\d{2,3}，查詢時標示缺藥）/g, "");
s = s.replace(/（[A-Z]{2,3}\d{2,3}）/g, "");
s = s.replace(/，[A-Z]{2,3}\d{2,3}(?=[）；])/g, "");
s = s.replace(/中榮品項（藥碼）/g, "台中榮總品項").replace(/中榮品項/g, "台中榮總品項");
s = s.replace(/院內只有/g, "台中榮總只有").replace(/請查藥品手冊/g, "請查院內藥品資料").replace(/院內未收載/g, "台中榮總未收載");
s = s.replace(/\*\*台中榮總品項來源\*\*：.*\n/, "**台中榮總品項**：依[臺中榮總藥品手冊查詢系統](https://www3.vghtc.gov.tw:8443/pharmacyHandbook/#/handbook/search)整理（2026-12-09），品項與供貨會變動；其他醫院請依自己的處方集。Suvorexant、Hydroxyzine、Triazolam、Oxazepam、Temazepam 台中榮總未收載。\n");

// 4. flowchart widget → drawn by build.js
s = s.replace(/^\[embedded content:[^\n]*\n/m, "{{FLOWCHART}}\n");

// 5. cases come from content/cases.js
const ca = s.indexOf("## 案例練習"), cb = s.indexOf("## 參考文獻");
if (ca < 0 || cb < 0) throw new Error("找不到「案例練習」或「參考文獻」章節");
s = s.slice(0, ca) + "## 案例練習\n\n七個案例的主訴都是「睡不著」，但處置完全不同。先選你會怎麼做，看完回饋再打開完整解說。\n\n{{CASES}}\n\n" + s.slice(cb);

// 6. stable heading anchors
const IDS = {
  "## 口袋卡：值班五步驟": "pocket", "## 值班流程": "flow", "### 接到電話時，先問護理師": "phone",
  "### 床邊排除紅旗": "red-flags", "### 非藥物處置": "non-drug", "## 藥物選擇：依風險分層": "drugs",
  "### 先問睡眠型態：決定短效或中效": "sleep-pattern", "### 第一層：一般成人、低風險": "tier1",
  "### 第二層：高風險病人": "tier2", "## 特殊族群速查": "special", "## 譫妄（delirium）：值班時的辨認與處理": "delirium",
  "### 篩檢工具": "delirium-screen", "## 戒斷（withdrawal）：值班時的辨認與處理": "withdrawal", "### 酒精戒斷": "alcohol",
  "### BZD 與 Z-drug 戒斷": "bzd-withdrawal", "## 醫囑、病歷、交班範本": "orders", "## 指引對照表與三個矛盾": "guidelines",
  "## 案例練習": "cases", "## 參考文獻": "references", "## 延伸：助眠藥有效，卻減不下來時": "eight-factors",
};
for (const [h, id] of Object.entries(IDS)) {
  const re = new RegExp("^" + h.replace(/[.*+?^${}()|[\]\\（）]/g, "\\$&") + "$", "m");
  if (!re.test(s)) throw new Error(`找不到標題：${h}（講義標題改過的話，請更新 IDS 對照表）`);
  s = s.replace(re, `${h} {#${id}}`);
}

// 7. in-page links, tool slots
must("這一頁值班時對照用，詳細理由見後面各節。\n", "這一頁值班時對照用，詳細理由見後面各節。\n\n**一頁版**：[開啟一頁式口袋卡](pocket.html)，可以存到手機主畫面，或印成一張 A4 放在值班室。\n", "口袋卡一頁版連結");
must("用 4AT 或 CAM 評估，找原因；不給 BZD（詳見「譫妄」一節）", "用 [4AT](#calc-4at) 或 CAM 評估，找原因；不給 BZD（詳見[「譫妄」一節](#delirium)）", "紅旗表：譫妄");
must("用 CIWA-Ar 評估嚴重度，依症狀給 BZD（詳見「戒斷」一節）", "用 [CIWA-Ar](#calc-ciwa) 評估嚴重度，依症狀給 BZD（詳見[「戒斷」一節](#withdrawal)）", "紅旗表：戒斷");
must("高風險病人盡量避開作用在 GABA-A receptor 的藥物。\n", "高風險病人盡量避開作用在 GABA-A receptor 的藥物。\n\n{{DRUGSEARCH}}\n", "藥物搜尋");
must("0 分不太可能是譫妄或嚴重認知障礙。\n", "0 分不太可能是譫妄或嚴重認知障礙。\n\n{{CALC:4at}}\n", "4AT 計算器");
must("≥4 分表示發生嚴重戒斷的風險高 [ASAM 2020]。\n", "≥4 分表示發生嚴重戒斷的風險高 [ASAM 2020]。\n\n{{CALC:pawss}}\n", "PAWSS 計算器");
must("改用 RASS 等鎮靜評估工具。\n", "改用 RASS 等鎮靜評估工具。\n\n{{CALC:ciwa}}\n", "CIWA-Ar 計算器");

// 8. citations verified on PubMed (2026-12-10); skipped if the doc already has them
opt("6. American Geriatrics Society Beers Criteria Update Expert Panel. American Geriatrics Society 2023 updated AGS Beers Criteria for potentially inappropriate medication use in older adults. *J Am Geriatr Soc.* 2023.",
  "6. American Geriatrics Society Beers Criteria Update Expert Panel. [American Geriatrics Society 2023 updated AGS Beers Criteria for potentially inappropriate medication use in older adults](https://pubmed.ncbi.nlm.nih.gov/37139824/). *J Am Geriatr Soc.* 2023;71(7):2052–2081.", "Beers 2023 出處");
opt("13. Devlin JW, et al. Clinical practice guidelines for the prevention and management of pain, agitation/sedation, delirium, immobility, and sleep disruption in adult patients in the ICU (PADIS).",
  "13. Devlin JW, et al. [Clinical practice guidelines for the prevention and management of pain, agitation/sedation, delirium, immobility, and sleep disruption in adult patients in the ICU (PADIS)](https://pubmed.ncbi.nlm.nih.gov/30113379/).", "PADIS 2018 連結");
opt("14. Girard TD, et al. Haloperidol and ziprasidone for treatment of delirium in critical illness (MIND-USA). *N Engl J Med.* 2018;379:2506–2516.",
  "14. Girard TD, et al. [Haloperidol and ziprasidone for treatment of delirium in critical illness (MIND-USA)](https://pubmed.ncbi.nlm.nih.gov/30346242/). *N Engl J Med.* 2018;379(26):2506–2516.", "MIND-USA 出處");
if (!s.includes("pubmed.ncbi.nlm.nih.gov/2597811")) {
  must("(https://www.nice.org.uk/guidance/cg100/chapter/1-Guidance). 2010, updated 2017.\n",
    "(https://www.nice.org.uk/guidance/cg100/chapter/1-Guidance). 2010, updated 2017.\n" +
    "17. Sullivan JT, et al. [Assessment of alcohol withdrawal: the revised Clinical Institute Withdrawal Assessment for Alcohol scale (CIWA-Ar)](https://pubmed.ncbi.nlm.nih.gov/2597811/). *Br J Addict.* 1989;84(11):1353–1357.\n" +
    "18. Maldonado JR, et al. [Prospective validation study of the Prediction of Alcohol Withdrawal Severity Scale (PAWSS) in medically ill inpatients](https://pubmed.ncbi.nlm.nih.gov/25999438/). *Alcohol Alcohol.* 2015;50(5):509–518.\n" +
    "19. [4AT – rapid clinical test for delirium：User guide](https://www.the4at.com/userguide).\n", "量表出處");
}
// the site footer already carries the dosing disclaimer
opt("\n藥物劑量為一般成人起始劑量的參考值。實際使用請依仿單、院內處方集與病人狀況調整。\n", "\n", "重複的劑量聲明");

// 9. safety net: the public site must not carry internal codes
const leak = s.match(/[（，][A-Z]{2,3}\d{2,3}[）；，]|缺藥|藥碼/);
if (leak) throw new Error(`仍有院內藥碼或缺藥標示：「${leak[0]}」，未寫入。`);

const cur = fs.existsSync(out) ? fs.readFileSync(out, "utf8").replace(/\r\n/g, "\n") : "";
if (flag === "--check") {
  console.log(cur === s ? "與目前 content.md 完全相同" : "與目前 content.md 不同");
} else {
  fs.writeFileSync(out, s);
  console.log(cur === s ? "content.md 沒有變化" : "content.md 已更新");
}
notes.forEach(n => console.log("  " + n));
