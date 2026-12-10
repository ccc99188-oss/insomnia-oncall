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
  "### 篩檢工具": "delirium-screen", "### 找原因：值班時的檢查清單": "delirium-causes",
  "### 第一線：非藥物處置": "delirium-nondrug", "### 藥物：只用在特定情況": "delirium-drugs", "## 戒斷（withdrawal）：值班時的辨認與處理": "withdrawal", "### 酒精戒斷": "alcohol",
  "### BZD 與 Z-drug 戒斷": "bzd-withdrawal", "### Opioid 與尼古丁": "opioid-nicotine", "## 醫囑、病歷、交班範本": "orders", "## 指引對照表與三個矛盾": "guidelines",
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

// 10. delirium chapter laid out for the night shift (same text, new order; nothing clinical added)
{
  const D0 = s.indexOf("## 譫妄（delirium）"), D1 = s.indexOf("## 戒斷（withdrawal）");
  if (D0 < 0 || D1 < 0) throw new Error("找不到「譫妄」或「戒斷」章節");
  let d = s.slice(D0, D1);
  const dmust = (a, b, label) => {
    if (!d.includes(a)) throw new Error(`譫妄章找不到：${label}\n  「${a.slice(0, 60)}…」\n請更新 tools/sync-from-doc.js 第 10 段。`);
    d = d.split(a).join(b);
  };
  // pull one table row out by its first cells, returning its cells
  const takeRow = (prefix, label) => {
    const m = d.match(new RegExp("^" + prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ".*\\n", "m"));
    if (!m) throw new Error(`譫妄章找不到表格列：${label}`);
    d = d.replace(m[0], "");
    return m[0].trim().replace(/^\||\|$/g, "").split("|").map(c => c.trim());
  };
  const block = (start, end, label) => { // text from start up to (not including) end
    const a = d.indexOf(start), b = d.indexOf(end, a + 1);
    if (a < 0 || b < 0) throw new Error(`譫妄章找不到段落：${label}`);
    const t = d.slice(a, b); d = d.slice(0, a) + d.slice(b); return t;
  };

  // a. 5-minute action card under the chapter intro
  dmust("除了戒斷，不用 BZD [NICE CG103]。\n",
    "除了戒斷，不用 BZD [NICE CG103]。\n\n<div class=\"action-card\">\n**值班 5 分鐘：四步**\n\n" +
    "1. **辨認**：做 [4AT](#calc-4at)，≥4 分可能是譫妄；問家屬或護理師「和他平常比，有沒有不一樣？」\n" +
    "2. **床邊先查**：指尖血糖、SpO₂、生命徵象、尿滯留；看 MAR 新加的藥。[找原因 ›](#delirium-causes)\n" +
    "3. **非藥物處置**：定向、戴回眼鏡與助聽器、夜間關燈、移除不必要的管路與約束。[第一線 ›](#delirium-nondrug)\n" +
    "4. **藥物只在危及安全時**：短期、低劑量 haloperidol；除了戒斷，不給 BZD。[藥物 ›](#delirium-drugs)\n\n</div>\n",
    "章首段落");

  // b. the 4AT item text repeats the calculator below it
  const t4 = block("**4AT 四個項目**", "判讀：**≥4 分可能是譫妄**", "4AT 四個項目");
  if (!/Alertness/.test(t4)) throw new Error("4AT 四個項目段落內容不符");

  // c. cause checklist: what you can do at the bedside first, then what needs an order
  const hdr = "| 類別 | 要想到的 | 值班可以做的 |";
  const ta = d.indexOf(hdr);
  if (ta < 0) throw new Error("譫妄章找不到「找原因」表格");
  let tb = ta; while (tb < d.length && d[tb] === "|") tb = d.indexOf("\n", tb) + 1;
  const rows = Object.fromEntries(d.slice(ta, tb).trim().split("\n").slice(2)
    .map(r => r.replace(/^\||\|$/g, "").split("|").map(c => c.trim())).map(c => [c[0], c]));
  for (const k of ["藥物", "戒斷", "感染", "代謝與缺氧", "中樞神經", "身體不適", "環境"]) if (!rows[k]) throw new Error(`找原因表少了：${k}`);
  const causes =
    "**床邊馬上能做**（不用等報告）\n\n" +
    "- **生命徵象、指尖血糖、SpO₂**\n" +
    `- **藥物**：${rows["藥物"][2]}。要想到：${rows["藥物"][1]}\n` +
    `- **身體不適**：${rows["身體不適"][2]}。要想到：${rows["身體不適"][1]}\n` +
    "- **神經學檢查**：有沒有局部症狀\n" +
    `- **戒斷**：${rows["戒斷"][2].replace("CIWA-Ar", "[CIWA-Ar](#calc-ciwa)")}。要想到：${rows["戒斷"][1]}\n` +
    `- **環境**：${rows["環境"][2]}。要想到：${rows["環境"][1]}\n\n` +
    "**需要開單**（依懷疑的原因）\n\n" +
    "| 類別 | 要想到的 | 檢查 |\n| --- | --- | --- |\n" +
    ["感染", "代謝與缺氧", "中樞神經"].map(k => `| ${k} | ${rows[k][1]} | ${rows[k][2].replace(/^(生命徵象、|指尖血糖、SpO₂、|神經學檢查；)+/, "")} |`).join("\n") + "\n";
  d = d.slice(0, ta) + causes + d.slice(tb);

  // d. drug table keeps the ward rows; withdrawal points to its chapter, ICU folds away
  const lz = takeRow("| 酒精或 BZD 戒斷 |", "戒斷 lorazepam");
  const dx = takeRow("| ICU 躁動", "ICU dexmedetomidine");
  dmust("### 不要做的事\n", "§DONT§### 不要做的事\n", "不要做的事");
  const tbl = d.lastIndexOf("|", d.indexOf("§DONT§"));
  const afterTbl = d.indexOf("\n", tbl) + 1;
  d = d.slice(0, afterTbl) +
    `\n- **${lz[0]}**：${lz[4].split("；")[0]}。${lz[1]} ${lz[3]}（台中榮總品項：${lz[2]}），${lz[4].split("；").slice(1).join("；")}。詳見[「戒斷」一節](#withdrawal)。\n\n` +
    `<details class="fold">\n<summary>ICU 情境：${dx[0].replace(/^ICU\s*/, "")}</summary>\n\n${dx[1]}（台中榮總品項：${dx[2]}），劑量${dx[3]} ${dx[4]}。\n\n</details>\n` +
    d.slice(afterTbl);
  d = d.replace("§DONT§", "");

  // e. "don't" list moves above the drug section, as a red box
  const dont = block("### 不要做的事\n", "### 病歷與交班", "不要做的事");
  const body = dont.replace("### 不要做的事\n", "").trim();
  const H = "### 藥物：只用在特定情況 {#delirium-drugs}\n";
  dmust(H, `### 不要做的事\n\n<div class="dont-box">\n\n${body}\n\n</div>\n\n${H}`, "藥物小節");

  s = s.slice(0, D0) + d + s.slice(D1);
}

// 11. withdrawal chapter laid out for the night shift (same text, new order) + COWS calculator
{
  const W0 = s.indexOf("## 戒斷（withdrawal）"), W1 = s.indexOf("## 醫囑、病歷、交班範本");
  if (W0 < 0 || W1 < 0) throw new Error("找不到「戒斷」或「醫囑」章節");
  let w = s.slice(W0, W1);
  const wmust = (a, b, label) => {
    if (!w.includes(a)) throw new Error(`戒斷章找不到：${label}\n  「${a.slice(0, 60)}…」\n請更新 tools/sync-from-doc.js 第 11 段。`);
    w = w.split(a).join(b);
  };
  const cut = (start, end, label) => { // remove text from start up to (not including) end, return it
    const a = w.indexOf(start), b = w.indexOf(end, a + 1);
    if (a < 0 || b < 0) throw new Error(`戒斷章找不到段落：${label}`);
    const t = w.slice(a, b); w = w.slice(0, a) + w.slice(b); return t;
  };
  const items = t => t.split("\n").filter(l => /^\d+\. /.test(l)).map(l => l.replace(/^\d+\. /, ""));

  // a. 5-minute action card: alcohol vs. a long-term BZD user whose drug was not continued
  wmust("**不是**用來診斷戒斷 [ASAM 2020]。\n",
    "**不是**用來診斷戒斷 [ASAM 2020]。\n\n<div class=\"action-card\">\n**值班 5 分鐘：先分兩條路**\n\n" +
    "**酒精**\n\n" +
    "1. **先問**：最後一次喝酒是什麼時候；過去戒斷有沒有發生過癲癇或 DT。\n" +
    "2. **評估風險**：入院時做 [PAWSS](#calc-pawss)，≥4 分表示嚴重戒斷風險高。\n" +
    "3. **追蹤嚴重度**：[CIWA-Ar](#calc-ciwa) 評分，依症狀給 BZD。\n" +
    "4. **支持性照顧與 thiamine**：矯正 K、Mg、phosphate 與血糖；營養不良或嚴重戒斷給 parenteral thiamine。[處理 ›](#alcohol)\n\n" +
    "**長期吃 BZD 或安眠藥，住院沒續開**\n\n" +
    "- 補回原藥與原劑量；無法口服時改用 lorazepam 注射劑，並監測意識與呼吸。[BZD 戒斷 ›](#bzd-withdrawal)\n\n" +
    "Opioid 用 [COWS](#calc-cows) 評估、尼古丁可給貼片：[見下方 ›](#opioid-nicotine)\n\n</div>\n",
    "章首段落");

  // b. escalation criteria move up, as a red box right before the alcohol section
  const esc = cut("### 什麼時候要升級處理", "### 病歷與交班", "什麼時候要升級處理");
  const escBody = esc.replace(/^### 什麼時候要升級處理[^\n]*\n/, "").trim();
  wmust("### 酒精戒斷 {#alcohol}\n",
    `### 什麼時候要升級處理 {#withdrawal-escalate}\n\n<div class="dont-box">\n\n${escBody}\n\n</div>\n\n### 酒精戒斷 {#alcohol}\n`, "酒精戒斷標題");

  // c. CIWA-Ar item list repeats the calculator
  cut("CIWA-Ar 有 10 個項目", "| CIWA-Ar | 嚴重度 | 處置方向 |", "CIWA-Ar 項目說明");

  // d. six treatment points → routine care / severe cases
  const tx = cut("**處理**\n", "| 用途 | 藥物 |", "處理六點");
  const pts = items(tx);
  if (pts.length !== 6 || !/^\*\*支持性照顧/.test(pts[0]) || !/^\*\*震顫性譫妄/.test(pts[5])) throw new Error("戒斷章「處理」不是預期的六點，請更新第 11 段");

  // e. "don't" list becomes a red box above the drug table
  const dont = cut("### 不要做的事\n", "### 病歷與交班", "不要做的事");
  const dontBody = dont.replace("### 不要做的事\n", "").trim();
  wmust("| 用途 | 藥物 |",
    "**一般處置**\n\n" + pts.slice(0, 3).map((p, i) => `${i + 1}. ${p}`).join("\n") + "\n\n" +
    "**嚴重情況**（同時看[升級條件](#withdrawal-escalate)）\n\n" + pts.slice(3).map((p, i) => `${i + 1}. ${p}`).join("\n") + "\n\n" +
    `<div class="dont-box">\n\n**不要做的事**\n\n${dontBody}\n\n</div>\n\n| 用途 | 藥物 |`, "藥物表");

  // f. COWS calculator under the opioid line
  wmust("- **Opioid**：用 COWS 評估。", "- **Opioid**：用 [COWS](#calc-cows) 評估。", "Opioid COWS");
  const on = w.indexOf("### Opioid 與尼古丁");
  const next = w.indexOf("\n### ", on + 5);
  if (on < 0 || next < 0) throw new Error("戒斷章找不到「Opioid 與尼古丁」");
  w = w.slice(0, next) + "\n\n{{CALC:cows}}\n" + w.slice(next);

  s = s.slice(0, W0) + w + s.slice(W1);
  if (!s.includes("pubmed.ncbi.nlm.nih.gov/12924748"))
    must("(https://www.the4at.com/userguide).\n", "(https://www.the4at.com/userguide).\n" +
      "20. Wesson DR, Ling W. [The Clinical Opiate Withdrawal Scale (COWS)](https://pubmed.ncbi.nlm.nih.gov/12924748/). *J Psychoactive Drugs.* 2003;35(2):253–259.\n", "COWS 出處");
}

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
