// HTML for the three bedside scales. Scoring logic lives in ../calc.js.
// Sources: 4AT user guide (the4at.com/userguide); PAWSS form, Maldonado et al. 2015;
// CIWA-Ar, Sullivan et al. Br J Addict 1989;84:1353-7; COWS, Wesson & Ling J Psychoactive Drugs 2003;35:253-9.

const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function radios(name, options) {
  // options: [{v, label, hint}]
  return `<div class="opts">${options.map((o, i) => `<label class="opt"><input type="radio" name="${name}" value="${o.v}" data-i="${i}"><span class="opt-v">${esc(o.label)}</span>${o.hint ? `<span class="opt-h">${esc(o.hint)}</span>` : ""}</label>`).join("")}</div>`;
}

function shell(id, title, intro, body, note, meta) {
  // collapsed by default; the summary shows the score once something is filled in
  return `<details class="calc-box" id="calc-${id}">
<summary><span class="calc-badge">計算器</span><span class="calc-sum"><span class="calc-sum-title">${title}</span><span class="calc-sum-meta">${meta}<span class="calc-hint">・點開計分</span></span></span><span class="calc-sum-score" hidden></span><span class="calc-chev" aria-hidden="true"></span></summary>
<form class="calc" data-calc="${id}" autocomplete="off" onsubmit="return false">
<p class="calc-intro">${intro}</p>
${body}
<div class="calc-result" aria-live="polite">
  <div class="calc-score"><span class="calc-total">–</span><span class="calc-max"></span></div>
  <div class="calc-text">請逐項點選</div>
  <button type="reset" class="calc-reset">清除</button>
</div>
<p class="calc-note">${note}</p>
</form>
</details>`;
}

// ---------- 4AT ----------
function fourAT(inline) {
  const items = [
    { n: "alert", t: "1. Alertness 清醒程度", s: "觀察整個評估過程。病人睡著時，用說話或輕拍肩膀叫醒，請他說出姓名和地址。", o: [
      { v: 0, label: "0", hint: "正常：全程清醒，不躁動" },
      { v: 0, label: "0", hint: "叫醒後輕微嗜睡 <10 秒，之後正常" },
      { v: 4, label: "4", hint: "明顯異常：明顯嗜睡或躁動" }] },
    { n: "amt4", t: "2. AMT4", s: "問年齡、出生日期、現在在哪裡（醫院或建築物名稱）、今年是哪一年。", o: [
      { v: 0, label: "0", hint: "全對" },
      { v: 1, label: "1", hint: "錯 1 題" },
      { v: 2, label: "2", hint: "錯 2 題以上，或無法測" }] },
    { n: "attn", t: "3. Attention 注意力：倒數月份", s: "「請從 12 月開始，倒著說出月份。」可以提示一次「12 月的前一個月是幾月？」", o: [
      { v: 0, label: "0", hint: "正確說出 7 個月以上" },
      { v: 1, label: "1", hint: "開始了但不到 7 個月，或拒絕" },
      { v: 2, label: "2", hint: "無法測：太不舒服、嗜睡或無法專注而無法開始" }] },
    { n: "acute", t: "4. Acute change or fluctuating course 急性變化或起伏", s: "過去 2 週內清醒程度、認知或其他精神功能（如妄想、幻覺）有明顯變化或起伏，且過去 24 小時內仍可見。可問家屬、護理師或看病歷。", o: [
      { v: 0, label: "0", hint: "沒有" },
      { v: 4, label: "4", hint: "有" }] },
  ];
  const body = items.map(it => `<fieldset class="item"><legend>${it.t}</legend><p class="item-s">${it.s}</p>${radios("q_" + it.n, it.o)}</fieldset>`).join("");
  return shell("4at", "4AT 譫妄快速篩檢", "四題，約 2 分鐘。病人無法配合測驗也能評分（無法測的題目給 2 分）。",
    body, `依 <a href="https://www.the4at.com/userguide" target="_blank" rel="noopener">4AT 官方使用說明</a>。篩檢結果不等於診斷，陽性時仍要做臨床評估並找原因。本頁不會儲存任何輸入。`, "4 題・約 2 分鐘");
}

// ---------- PAWSS ----------
function pawss() {
  const B = [
    "過去 30 天內是否曾喝醉？",
    "是否曾接受酒癮治療或戒酒課程？（住院、門診或戒酒無名會）",
    "是否曾有任何酒精戒斷，不論嚴重程度？",
    "是否曾喝到斷片（blackout）？",
    "是否曾發生酒精戒斷癲癇？",
    "是否曾發生震顫性譫妄（DT）？",
    "過去 90 天內是否曾合併使用酒精和 BZD、barbiturate 等鎮靜藥物？",
    "過去 90 天內是否曾合併使用酒精和其他成癮物質？",
  ];
  const C = [
    "到院時血中酒精濃度（BAL）≥200 mg/dL？",
    "有自主神經亢進的證據？（如 HR >120、手抖、冒汗、躁動、噁心）",
  ];
  const cb = (q, i) => `<label class="check"><input type="checkbox" name="p${i}" value="1"><span>${i}. ${q}</span></label>`;
  const body = `<fieldset class="item"><legend>A. 門檻條件（不計分）</legend><p class="item-s">過去 30 天內有喝任何酒，<strong>或</strong>到院時血中酒精濃度為陽性？</p>
${radios("gate", [{ v: 1, label: "是", hint: "繼續計分" }, { v: 0, label: "否", hint: "不需計分" }])}</fieldset>
<fieldset class="item pawss-scored"><legend>B. 問病人（每項 1 分）</legend>${B.map((q, i) => cb(q, i + 1)).join("")}</fieldset>
<fieldset class="item pawss-scored"><legend>C. 臨床證據（每項 1 分）</legend>${C.map((q, i) => cb(q, i + 9)).join("")}</fieldset>`;
  return shell("pawss", "PAWSS 嚴重酒精戒斷風險", "入院時用來預測哪些人會發生中重度（併發症）酒精戒斷，總分 0–10 分。",
    body, `題目依 <a href="https://pubmed.ncbi.nlm.nih.gov/25999438/" target="_blank" rel="noopener">Maldonado 等人 2015 年</a> PAWSS 表單翻譯。PAWSS 是篩檢工具，用來決定誰需要密切監測或預防性治療，不是用來診斷戒斷 <span class="tag">ASAM 2020</span>。本頁不會儲存任何輸入。`, "10 題・入院時評估風險");
}

// ---------- CIWA-Ar ----------
function ciwa() {
  const seven = (a0, a1, a4, a7) => [a0, a1, "介於 1 與 4 之間", "介於 1 與 4 之間", a4, "介於 4 與 7 之間", "介於 4 與 7 之間", a7];
  const sens = kind => ["沒有", `非常輕微的${kind}`, `輕微的${kind}`, `中度的${kind}`, "中重度幻覺", "重度幻覺", "極重度幻覺", "持續出現幻覺"];
  const items = [
    { n: "nausea", t: "1. 噁心、嘔吐", s: "問：「你會想吐嗎？有吐過嗎？」並觀察。", a: seven("沒有噁心、沒有嘔吐", "輕微噁心，沒有嘔吐", "間歇性噁心，伴隨乾嘔", "持續噁心，頻繁乾嘔和嘔吐") },
    { n: "tremor", t: "2. 顫抖", s: "請病人雙臂向前伸直、手指張開，觀察。", a: seven("沒有顫抖", "看不出來，但用指尖碰觸可以感覺到", "中度：手臂伸直時看得到", "重度：手臂沒伸直也看得到") },
    { n: "sweat", t: "3. 陣發性出汗", s: "觀察。", a: seven("看不出有出汗", "幾乎看不出，手掌潮濕", "額頭有明顯汗珠", "全身大汗淋漓") },
    { n: "anxiety", t: "4. 焦慮", s: "問：「你會覺得緊張嗎？」並觀察。", a: seven("沒有焦慮，很放鬆", "輕微焦慮", "中度焦慮，或防衛、拘謹，推斷有焦慮", "相當於重度譫妄或急性精神病的恐慌狀態") },
    { n: "agitation", t: "5. 躁動", s: "觀察。", a: seven("活動正常", "比平常稍微活動多一些", "中度坐立不安", "會談中大部分時間來回踱步，或一直翻來覆去") },
    { n: "tactile", t: "6. 觸覺異常", s: "問：「有沒有覺得癢、針刺感、灼熱感、麻木，或像有蟲在皮膚上爬？」", a: sens("癢、刺痛、灼熱或麻木感") },
    { n: "auditory", t: "7. 聽覺異常", s: "問：「對周圍的聲音有沒有比較敏感？會不會比較刺耳？會不會讓你嚇一跳？有沒有聽到讓你不安的聲音，或明知不存在的聲音？」", a: sens("聲音刺耳或易受驚嚇") },
    { n: "visual", t: "8. 視覺異常", s: "問：「光線看起來會不會太亮？顏色有沒有不一樣？會不會刺眼？有沒有看到讓你不安的東西，或明知不存在的東西？」", a: sens("光線敏感") },
    { n: "headache", t: "9. 頭痛、頭脹", s: "問：「頭的感覺跟平常不一樣嗎？像有東西箍住頭嗎？」不評估頭暈或頭重腳輕，只評嚴重度。", a: ["沒有", "非常輕微", "輕微", "中度", "中重度", "重度", "非常重度", "極度嚴重"] },
    { n: "orient", t: "10. 定向感與意識清晰度", s: "問：「今天幾月幾號？這裡是哪裡？我是誰？」", a: ["定向正常，能做連續加法", "無法做連續加法，或不確定日期", "日期錯，但差距 ≤2 天", "日期錯，差距 >2 天", "地點或人物定向錯誤"] },
  ];
  const body = items.map(it => `<fieldset class="item item-ciwa"><legend>${it.t}</legend><p class="item-s">${it.s}</p>
${radios("q_" + it.n, it.a.map((h, v) => ({ v, label: String(v), hint: h })))}</fieldset>`).join("");
  return shell("ciwa", "CIWA-Ar 酒精戒斷嚴重度", "10 項，總分 0–67 分。病人需要能回答問題；給藥後約 1 小時重新評分。",
    body, `題目依 Sullivan 等人 1989 年 CIWA-Ar 原版翻譯（對照 <a href="https://adai.uw.edu/instruments/pdf/Clinical_Institute_Withdrawal_Assessment_for_Alcohol_Revised_67.pdf" target="_blank" rel="noopener">華盛頓大學 ADAI 版表單</a>）；分級依 <span class="tag">ASAM 2020</span>，給藥門檻與重評間隔請依院內 protocol。CIWA-Ar 是追蹤嚴重度用的，<strong>不是</strong>用來診斷戒斷：感染、疼痛、焦慮都會讓分數升高。本頁不會儲存任何輸入。`, "10 項・總分 0–67");
}

// ---------- COWS ----------
function cows() {
  const items = [
    { n: "pulse", t: "1. 靜止心跳", s: "病人坐著或躺著 1 分鐘後測量。", o: [[0, "≤80 次/分"], [1, "81–100 次/分"], [2, "101–120 次/分"], [4, ">120 次/分"]] },
    { n: "sweat", t: "2. 出汗", s: "過去半小時內，排除室溫或活動造成的。", o: [[0, "沒有畏寒或潮紅"], [1, "自述畏寒或潮紅"], [2, "臉潮紅，或看得到臉上濕潤"], [3, "額頭或臉上有汗珠"], [4, "汗水從臉上流下"]] },
    { n: "restless", t: "3. 坐立不安", s: "評估過程中觀察。", o: [[0, "能安靜坐著"], [1, "自述很難坐著，但做得到"], [3, "手腳頻繁變換姿勢或有多餘動作"], [5, "無法安坐超過幾秒"]] },
    { n: "pupil", t: "4. 瞳孔大小", s: "依室內光線判斷。", o: [[0, "縮小如針尖，或以室內光線來說大小正常"], [1, "可能比室內光線下應有的大"], [2, "中度放大"], [5, "極度放大，只看得到虹膜邊緣"]] },
    { n: "ache", t: "5. 骨頭或關節痠痛", s: "原本就有疼痛的病人，只計戒斷造成的增加部分。", o: [[0, "沒有"], [1, "輕微、瀰漫性不適"], [2, "自述嚴重的瀰漫性關節或肌肉痠痛"], [4, "一直搓揉關節或肌肉，不舒服到無法安坐"]] },
    { n: "nose", t: "6. 流鼻水或流淚", s: "排除感冒或過敏造成的。", o: [[0, "沒有"], [1, "鼻塞，或眼睛異常濕潤"], [2, "流鼻水或流淚"], [4, "鼻水流不停，或眼淚流下臉頰"]] },
    { n: "gi", t: "7. 腸胃不適", s: "過去半小時內。", o: [[0, "沒有腸胃症狀"], [1, "胃痙攣"], [2, "噁心或稀便"], [3, "嘔吐或腹瀉"], [5, "多次腹瀉或嘔吐"]] },
    { n: "tremor", t: "8. 顫抖", s: "請病人雙手向前伸直，觀察。", o: [[0, "沒有顫抖"], [1, "摸得到，但看不到"], [2, "看得到輕微顫抖"], [4, "明顯顫抖或肌肉抽動"]] },
    { n: "yawn", t: "9. 打哈欠", s: "評估過程中觀察。", o: [[0, "沒有"], [1, "評估中打 1–2 次"], [2, "評估中打 3 次以上"], [4, "每分鐘好幾次"]] },
    { n: "anxiety", t: "10. 焦慮或易怒", s: "", o: [[0, "沒有"], [1, "自述越來越煩躁或焦慮"], [2, "明顯煩躁或焦慮"], [4, "煩躁或焦慮到難以完成評估"]] },
    { n: "goose", t: "11. 起雞皮疙瘩", s: "", o: [[0, "皮膚平滑"], [3, "摸得到雞皮疙瘩，或手臂汗毛豎起"], [5, "明顯的雞皮疙瘩"]] },
  ];
  const body = items.map(it => `<fieldset class="item item-ciwa"><legend>${it.t}</legend>${it.s ? `<p class="item-s">${it.s}</p>` : ""}
${radios("q_" + it.n, it.o.map(([v, h]) => ({ v, label: String(v), hint: h })))}</fieldset>`).join("");
  return shell("cows", "COWS 鴉片類戒斷嚴重度", "11 項，由臨床人員評分，總分 0–48 分。只計和 opioid 戒斷有關的部分，例如剛走動造成的心跳快不計分。",
    body, `題目依 Wesson 與 Ling 2003 年 COWS 原版翻譯（對照 <a href="https://nida.nih.gov/sites/default/files/ClinicalOpiateWithdrawalScale.pdf" target="_blank" rel="noopener">NIDA 發布的表單</a>）；分級依原表：5–12 輕度、13–24 中度、25–36 中重度、>36 重度。處置請依院內 protocol。本頁不會儲存任何輸入。`, "11 項・總分 0–48");
}

module.exports = {
  "4at": () => fourAT(),
  pawss: () => pawss(),
  ciwa: () => ciwa(),
  cows: () => cows(),
};
