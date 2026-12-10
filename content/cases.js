// 案例練習題庫。文字可用 **粗體** 與 [出處] 標籤（與 content.md 相同寫法）。
// ok: true = 最佳處置；"partial" = 不算錯但不是最佳；false = 不建議
module.exports = [
  {
    title: "髖部骨折術後，吵著要回家",
    stem: "82 歲女性，右側髖部骨折術後第 2 天。凌晨 1 點護理師來電：「病人睡不著，一直吵著要回家，可以開安眠藥嗎？」白天護理紀錄寫「整天昏昏欲睡」。",
    options: [
      { text: "電話中先開 Zolpidem 5 mg，讓她晚上好好睡", ok: false, why: "白天嗜睡、晚上躁動是譫妄的警訊。Z-drug 會讓譫妄惡化、增加跌倒，65 歲以上本來就該避免 [Beers 2023]。" },
      { text: "給 Lorazepam 0.5 mg 讓她安靜下來", ok: false, why: "BZD 會加重譫妄。除了酒精或 BZD 戒斷，譫妄不給 BZD [NICE CG103]。" },
      { text: "去床邊用 4AT 或 CAM 評估，找原因，先做非藥物處置", ok: true, why: "這是 hyperactive delirium 合併晝夜顛倒，處理重點是找原因與非藥物處置。" },
      { text: "先約束，避免她下床跌倒", ok: false, why: "約束會讓譫妄更嚴重，只在其他方法都無效、而且有立即危險時才短暫使用。" },
    ],
    answer: "這是譫妄，不是失眠",
    explain: [
      "白天嗜睡、晚上躁動、想回家，是典型的 hyperactive delirium 合併晝夜顛倒。給 BZD 或 Z-drug 會讓譫妄惡化，增加跌倒與再骨折的風險 [Beers 2023]。",
      "處置：去看病人，用 CAM 評估。找原因，包括疼痛、尿滯留、便秘、感染、電解質、低血氧、用藥（opioid、anticholinergic）。先做非藥物處置，例如家屬陪伴、定向、調暗燈光。躁動危及安全時，才考慮低劑量 haloperidol 或 quetiapine [臨床經驗]。",
    ],
  },
  {
    title: "蜂窩性組織炎住院第 2 天，焦躁冒汗",
    stem: "45 歲男性，因蜂窩性組織炎住院第 2 天。凌晨 2 點護理師來電：「病人睡不著，很焦躁，一直流汗。」生命徵象：HR 118，BP 162/94，BT 37.6。",
    options: [
      { text: "給 Zolpidem 10 mg 幫助入睡", ok: false, why: "心跳快、血壓高、冒汗、焦躁不是單純失眠，要先想到酒精戒斷。安眠藥蓋掉症狀，戒斷會繼續惡化。" },
      { text: "問飲酒史，用 CIWA-Ar 評分，依症狀給 BZD，並給 thiamine", ok: true, why: "時間點與自主神經亢進都符合酒精戒斷，這是少數應該給 BZD 的情況 [ASAM 2020]。" },
      { text: "給 Haloperidol 讓他鎮靜", ok: false, why: "Antipsychotic 不能單獨用來處理酒精戒斷，只能作為 BZD 之外的輔助 [ASAM 2020]。" },
      { text: "先觀察，天亮再請 primary team 處理", ok: false, why: "酒精戒斷可能進展成癲癇或震顫性譫妄（DT），值班時就要評估和處理。" },
    ],
    answer: "這是酒精戒斷",
    explain: [
      "住院第 2 天、心跳快、血壓高、冒汗、焦躁，時間點符合酒精戒斷（最後一次喝酒後 6–72 小時）。這是少數應該給 BZD 的情況 [ASAM 2020]。",
      "處置：詢問飲酒史（或問家屬），看有沒有手抖、幻覺。用 CIWA-Ar 評分，依症狀給 lorazepam 或 diazepam。給 thiamine，注意電解質與血糖。CIWA 高分或有癲癇、幻覺時，考慮升高照護層級。",
    ],
  },
  {
    title: "化療住院，在家都有吃安眠藥",
    stem: "35 歲女性，乳癌化療住院。晚上 11 點護理師來電：「病人睡不著，說在家都有吃安眠藥。」病人意識清楚，生命徵象穩定，沒有疼痛或噁心。",
    options: [
      { text: "確認居家用藥後補開原本的安眠藥，病歷寫出排除了什麼，交班", ok: true, why: "排除紅旗後，這是居家安眠藥漏開。補回原藥，並交班請 primary team 加回常規醫囑。" },
      { text: "拒絕開藥，住院期間剛好可以把安眠藥停掉", ok: false, why: "長期使用者突然停藥會造成反彈性失眠甚至戒斷；住院急性期不是減藥的時機 [BZD Tapering 2025]。" },
      { text: "改開 Lorazepam 1 mg", ok: false, why: "沒有理由換成另一種 BZD。居家用藥有效，就補回原藥。" },
      { text: "改開 Trazodone 50 mg", ok: "partial", why: "不算錯，但沒有必要換藥。病人原本的藥有效、又是低風險，補回原藥最單純。" },
    ],
    answer: "居家安眠藥漏開，屬於單純失眠",
    explain: [
      "確認居家用藥：病人在家每晚服用 zolpidem 10 mg，已持續 2 年，住院時沒有續開。另外確認化療前置用藥是否含 dexamethasone，steroid 也會造成失眠。",
      "處置：排除紅旗後，補開居家藥物。年輕、低風險，可給原劑量或先給 5 mg。病歷寫出排除了哪些原因，交班請 primary team 把居家安眠藥加回常規醫囑。長期 BZD 或 Z-drug 使用者住院時不要突然停藥 [BZD Tapering 2025]。",
    ],
  },
  {
    title: "肺炎老先生，家屬說他整晚沒睡",
    stem: "78 歲男性，肺炎住院第 3 天。晚上 11 點護理師來電：「家屬說病人昨晚整夜沒睡、一直喃喃自語，希望今晚開安眠藥。」白天護理紀錄：整天嗜睡，叫得醒但很快又睡著，晚餐只吃兩口。現在 BT 37.9，SpO₂ 92%（room air）。",
    options: [
      { text: "開 Zolpidem 5 mg，讓他今晚睡好", ok: false, why: "整天嗜睡、晚上喃喃自語、進食變差，是 hypoactive delirium 的表現。Z-drug 會讓譫妄惡化 [Beers 2023]。" },
      { text: "開 Quetiapine 12.5 mg，預防晚上躁動", ok: false, why: "沒有躁動就沒有用 antipsychotic 的理由；也不建議用 antipsychotic 預防譫妄 [NICE CG103]。" },
      { text: "去床邊做 4AT，找原因：肺炎是否惡化、缺氧、電解質、血糖、用藥", ok: true, why: "先辨認 hypoactive delirium，再找原因。SpO₂ 92% 和發燒提示肺炎可能在惡化。" },
      { text: "告訴家屬老人家晚上本來就睡得少，明天再評估", ok: false, why: "Hypoactive delirium 最容易被漏掉，預後不比 hyperactive 型好。急性變化要當晚處理。" },
    ],
    answer: "這是 hypoactive delirium，不是失眠",
    explain: [
      "病人安靜、嗜睡、反應慢、進食變差，加上晚上喃喃自語，是 hypoactive delirium 的典型表現。它最常被當成「很乖」或「年紀大」而漏掉 [NICE CG103]。",
      "4AT：Alertness 明顯嗜睡 4 分，加上急性變化 4 分，總分已經 ≥4，可能是譫妄。",
      "處置：評估呼吸狀態，必要時給氧、抽血（CBC、電解質、血糖、BUN/Cr），懷疑 CO₂ retention 時做 ABG；看 MAR 找新加的鎮靜或 anticholinergic 藥物。做非藥物處置（家屬陪伴、定向、白天拉開窗簾）。不給安眠藥，也不給 antipsychotic。交班請 primary team 追蹤肺炎治療反應 [臨床經驗]。",
    ],
  },
  {
    title: "COPD 合併 OSA，喘到睡不著",
    stem: "68 歲男性，COPD 急性惡化住院第 2 天，有 OSA，在家睡覺用 CPAP，這次住院沒帶來。凌晨 0:30 護理師來電：「病人說睡不著，一直坐起來，想要安眠藥。」SpO₂ 88%（nasal cannula 2 L/min），RR 26。",
    options: [
      { text: "給 Lorazepam 0.5 mg，讓他放鬆比較好睡", ok: false, why: "BZD 會抑制呼吸，在 COPD、OSA、可能有 CO₂ retention 的病人很危險。" },
      { text: "給 Trazodone 25 mg 就好，比 BZD 安全", ok: "partial", why: "Trazodone 對呼吸的影響比 BZD 小，但這位病人的問題是喘和缺氧，沒處理之前，任何鎮靜藥都不是第一步。" },
      { text: "去床邊評估喘的原因，做 ABG，處理 COPD 惡化，安排 CPAP 或 BiPAP；不給 BZD", ok: true, why: "喘和缺氧是「次發原因」紅旗。先處理原因，睡不著常會跟著改善。" },
      { text: "給 Zolpidem 5 mg，Z-drug 比較不會抑制呼吸", ok: false, why: "Z-drug 同樣作用在 GABA-A receptor，在呼吸衰竭邊緣的病人一樣要避免。" },
    ],
    answer: "喘和缺氧是次發原因，先處理呼吸",
    explain: [
      "SpO₂ 88%、RR 26、一直坐起來，代表呼吸狀況不穩，「睡不著」是結果不是原因。COPD 加上 OSA 的病人，給 BZD 或 Z-drug 可能造成 CO₂ 上升、意識變差 [臨床經驗]。",
      "處置：看病人、聽診，評估是 COPD 惡化、痰多、肺炎、心衰竭或氣胸；做 ABG 看 CO₂。依病況調整 bronchodilator，必要時使用 BiPAP；住院時也要提供 CPAP。也要看 steroid 的給藥時間，晚上給的 steroid 會造成失眠，可和 primary team 討論改到早上 [臨床經驗]。",
      "呼吸穩定後如果仍需要助眠藥，避免 BZD；必要時考慮低劑量 trazodone [臨床經驗]。",
    ],
  },
  {
    title: "膝關節置換術後，痛到睡不著",
    stem: "70 歲女性，全膝關節置換術後第 1 天，使用 morphine PCA。凌晨 1 點護理師來電：「病人睡不著，說膝蓋很痛，想要安眠藥。」病人意識清楚，4AT 0 分，疼痛 NRS 7 分。",
    options: [
      { text: "加開 Zolpidem 5 mg", ok: false, why: "疼痛沒處理，安眠藥沒有用。已用 opioid 的老人再加 Z-drug，呼吸抑制和跌倒風險都會上升 [Beers 2023]。" },
      { text: "加開 Lorazepam 0.5 mg", ok: false, why: "Opioid 合併 BZD 有呼吸抑制的風險，FDA 在 2016 年對此加上 boxed warning。" },
      { text: "先處理疼痛：確認 PCA 使用狀況、加上非鴉片類止痛與冰敷抬高，依院內 PCA 規範聯絡麻醉科", ok: true, why: "睡不著的原因是疼痛。疼痛控制好之後再評估是否還需要助眠。" },
      { text: "給 Diphenhydramine（Benamine）幫助入睡", ok: false, why: "第一代抗組織胺 anticholinergic 作用強，老人容易譫妄、尿滯留 [Beers 2023]。" },
    ],
    answer: "疼痛是次發原因，先止痛",
    explain: [
      "NRS 7 分的疼痛足以讓人睡不著，這是「次發原因」紅旗。已在用 opioid 的病人，要避免再加 BZD（FDA 2016 boxed warning），老人也要避免 Z-drug 和第一代抗組織胺 [Beers 2023]。",
      "處置：看病人，確認 PCA 有沒有在按、設定是否合適、管路是否通暢；排除傷口或下肢的併發症（腔室症候群、深部靜脈栓塞）。加上非鴉片類止痛（依腎功能與禁忌選擇），冰敷、抬高患肢。PCA 設定依院內規範由麻醉科或疼痛團隊調整 [臨床經驗]。",
      "交班：疼痛控制情形、PCA 使用量，請 primary team 調整白天的止痛計畫。",
    ],
  },
  {
    title: "凌晨 3 點就醒，提不起勁",
    stem: "55 歲男性，糖尿病足住院第 5 天。凌晨 4 點護理師來電：「病人 3 點多就醒了，睡不回去，想要安眠藥。」病人說這兩個月都這樣，對什麼都提不起勁，吃不下，覺得自己拖累家人。",
    options: [
      { text: "給 Zolpidem 10 mg，讓他再睡一下", ok: false, why: "凌晨 4 點距離起床不到 7–8 小時，給 zolpidem 會造成隔天殘留與跌倒 [臨床經驗]；也沒有處理背後的問題。" },
      { text: "今晚不給一般安眠藥；直接詢問有沒有想死或傷害自己的念頭，評估憂鬱，交班會診", ok: true, why: "太早醒是憂鬱的典型症狀，「覺得拖累家人」要直接問自殺意念。" },
      { text: "給 Lorazepam 1 mg，讓他放鬆", ok: false, why: "BZD 不會治療憂鬱，而且半夜給藥會殘留到白天。" },
      { text: "告訴護理師只是睡不著，等白天再說", ok: false, why: "錯過了評估憂鬱與自殺風險的機會。病人主動說出負面想法時，值班就要問。" },
    ],
    answer: "太早醒合併憂鬱症狀，要問自殺意念",
    explain: [
      "清晨早醒、兩個月的興趣減低、食慾差、覺得拖累家人，要想到憂鬱症。太早醒是憂鬱的典型症狀之一 [臨床經驗]。",
      "處置：直接、平靜地問「最近有沒有覺得活著很辛苦，或想過要結束生命？」詢問自殺意念不會增加自殺風險。有自殺意念時，依院內自殺防治流程處理：環境安全、密切觀察，並通知主治醫師、會診精神科。",
      "今晚：做非藥物處置，陪病人談一談。不在凌晨給一般劑型的安眠藥。交班請 primary team 評估憂鬱，必要時會診精神科；合併食慾差、失眠時，白天團隊可考慮 mirtazapine [臨床經驗]。",
    ],
  },
];
