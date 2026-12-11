// Build index.html from content/content.md.
// Usage: node tools/build.js
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const calcs = require("./calculators.js");
const crypto = require("crypto");
const md = fs.readFileSync(path.join(root, "content", "content.md"), "utf8");

const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// ---------- inline ----------
function inline(text) {
  const codes = [];
  let s = text.replace(/`([^`]+)`/g, (m, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });
  s = esc(s);
  s = s.replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, (m, t, u) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`);
  s = s.replace(/\[([^\]]+)\]\((#[\w-]+|[\w-]+\.html(?:#[\w-]+)?)\)/g, (m, t, u) => `<a href="${u}">${t}</a>`);
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)/g, "$1<em>$2</em>");
  // evidence tags like [AASM 2017] / [臨床經驗]
  s = s.replace(/\[([^\]<>]{2,40})\](?!\()/g, (m, t) => {
    const cls = t === "臨床經驗" ? "tag tag-exp" : "tag";
    return `<span class="${cls}">${t}</span>`;
  });
  s = s.replace(/\u0000(\d+)\u0000/g, (m, i) => {
    const c = codes[+i];
    const cls = c === "[臨床經驗]" ? "tag tag-exp" : "tag";
    return /^\[.*\]$/.test(c) ? `<span class="${cls}">${esc(c.slice(1, -1))}</span>` : `<code>${esc(c)}</code>`;
  });
  return s;
}

// ---------- blocks ----------
const slug = (() => { let n = 0; return () => `s${++n}`; })();
const toc = [];

function renderList(lines) {
  // lines: [{indent, ordered, text}]
  let html = "";
  const stack = [];
  for (const it of lines) {
    while (stack.length && stack[stack.length - 1].indent > it.indent) {
      html += `</li></${stack.pop().tag}>`;
    }
    const top = stack[stack.length - 1];
    if (!top || it.indent > top.indent) {
      const tag = it.ordered ? "ol" : "ul";
      stack.push({ indent: it.indent, tag });
      html += `<${tag}><li>`;
    } else {
      html += `</li><li>`;
    }
    html += inline(it.text);
  }
  while (stack.length) html += `</li></${stack.pop().tag}>`;
  return html;
}

function renderTable(rows) {
  const cells = r => r.replace(/^\||\|$/g, "").split("|").map(c => c.trim());
  const head = cells(rows[0]);
  const body = rows.slice(2).map(cells);
  let h = `<div class="table-wrap"><table><thead><tr>${head.map(c => `<th>${inline(c)}</th>`).join("")}</tr></thead><tbody>`;
  // data-label lets phones show each row as a card ("欄位：內容")
  const label = i => esc(head[i].replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\*\*/g, ""));
  for (const r of body) h += `<tr>${r.map((c, i) => `<td data-label="${label(i)}"${c === "—" || !c ? " data-empty" : ""}><span class="cell">${inline(c)}</span></td>`).join("")}</tr>`;
  return h + "</tbody></table></div>";
}

function render(src) {
  const lines = src.split("\n");
  let out = "";
  let i = 0;
  let sectionOpen = false;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    if (line === "{{FLOWCHART}}") { out += flowchart(); i++; continue; }
    if (line === "{{CASES}}") { out += renderCases(); i++; continue; }
    if (line === "{{DRUGSEARCH}}") { out += drugSearch(); i++; continue; }
    const cm = line.match(/^\{\{CALC:(\w+)\}\}$/);
    if (cm) { out += calcs[cm[1]](inline); i++; continue; }
    if (line.startsWith("```")) {
      const buf = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) buf.push(lines[i++]);
      i++;
      out += `<pre><code>${esc(buf.join("\n"))}</code></pre>`;
      continue;
    }
    if (/^<\/?(details|summary|div)/.test(line)) {
      out += line.replace(/<summary>(.*)<\/summary>/, (m, t) => `<summary>${inline(t)}</summary>`);
      i++;
      continue;
    }
    let m;
    if ((m = line.match(/^(#{1,3}) (.*)$/))) {
      const level = m[1].length;
      let text = m[2];
      if (level === 1) { i++; continue; } // title is in the header
      let id = slug();
      const idm = text.match(/^(.*?)\s*\{#([\w-]+)\}$/);
      if (idm) { text = idm[1]; id = idm[2]; }
      if (level === 2) {
        if (sectionOpen) out += "</section>";
        out += `<section class="chapter" id="${id}">`;
        sectionOpen = true;
        toc.push({ id, text, sub: [] });
      } else if (toc.length) {
        toc[toc.length - 1].sub.push({ id, text });
      }
      out += `<h${level} id="${id}">${inline(text)}</h${level}>`;
      i++;
      continue;
    }
    if (line.startsWith("|")) {
      const buf = [];
      while (i < lines.length && lines[i].startsWith("|")) buf.push(lines[i++]);
      out += renderTable(buf);
      continue;
    }
    if (line.startsWith(">")) {
      const buf = [];
      while (i < lines.length && lines[i].startsWith(">")) buf.push(lines[i++].replace(/^>\s?/, ""));
      out += `<blockquote>${inline(buf.join(" "))}</blockquote>`;
      continue;
    }
    if (/^\s*([-*]|\d+\.) /.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*([-*]|\d+\.) /.test(lines[i])) {
        const mm = lines[i].match(/^(\s*)([-*]|\d+\.) (.*)$/);
        items.push({ indent: mm[1].length, ordered: /\d/.test(mm[2]), text: mm[3] });
        i++;
      }
      out += renderList(items);
      continue;
    }
    const buf = [];
    while (i < lines.length && lines[i].trim() && !/^(#|\||>|```|\s*([-*]|\d+\.) |<\/?(details|summary|div)|\{\{)/.test(lines[i])) buf.push(lines[i++]);
    out += `<p>${inline(buf.join(" "))}</p>`;
  }
  if (sectionOpen) out += "</section>";
  return out;
}

// ---------- interactive cases ----------
function renderCases() {
  const cases = require("../content/cases.js");
  const letters = "ABCDEFG";
  let h = `<div class="cases" data-cases>
<div class="case-top"><p class="case-progress" aria-live="polite">已答對 <b>0</b> / ${cases.length} 題</p>
<div class="case-dots" role="tablist" aria-label="選擇案例">${cases.map((c, n) => `<button type="button" role="tab" data-go="${n}" aria-label="案例 ${n + 1}">${n + 1}</button>`).join("")}</div></div>`;
  cases.forEach((c, n) => {
    const id = `case-${n + 1}`;
    const title = `案例 ${n + 1}：${c.title}`;
    if (toc.length) toc[toc.length - 1].sub.push({ id, text: title });
    h += `<article class="case" data-case>
<h3 id="${id}">${inline(title)}</h3>
<p class="case-stem">${inline(c.stem)}</p>
<p class="case-q">你會怎麼做？</p>
<div class="case-opts">${c.options.map((o, k) => `<div class="case-item">
<button type="button" class="case-opt" data-ok="${o.ok}"><span class="case-letter">${letters[k]}</span><span>${inline(o.text)}</span></button>
<div class="case-fb" hidden><b class="case-verdict"></b>${inline(o.why)}</div></div>`).join("")}</div>
<details class="answer"><summary>完整解說：${inline(c.answer)}</summary>${c.explain.map(p => `<p>${inline(p)}</p>`).join("")}</details>
</article>`;
  });
  h += `<div class="case-nav"><button type="button" data-step="-1">‹ 上一題</button><span class="case-pos"></span><button type="button" data-step="1">下一題 ›</button></div>
<p class="case-reset-row"><button type="button" class="case-reset">清除作答紀錄</button></p>
</div>`;
  return h;
}

// ---------- drug search box (filled by app.js) ----------
function drugSearch() {
  return `<div class="drug-search" id="drug-search" role="search">
<label for="drug-q"><b>查藥物</b>：輸入學名、商品名或中文名，例如 Stilnox、美舒鬱、haloperidol</label>
<div class="drug-input"><input id="drug-q" type="search" placeholder="搜尋藥物…" autocomplete="off" enterkeyhint="search"><button type="button" class="drug-clear" aria-label="清除搜尋">×</button></div>
<div class="drug-results" aria-live="polite"></div>
</div>`;
}

// ---------- flowchart (same layout as the handout's drawing) ----------
// One source for both drawings: the wide SVG (tablet/desktop) and the vertical list (phones).
const FLOW = {
  title: "先看病人：排除四類紅旗後才是單純失眠",
  call: "護理師來電：病人睡不著",
  phone: { name: "電話中先問護理師", sub: "生命徵象、意識狀態、今晚是否給過 PRN、居家安眠藥", href: "phone" },
  bedside: { name: "到床邊看病人", sub: "排除四類紅旗", href: "red-flags" },
  flags: [
    { name: "譫妄", a: "找原因", b: "不給 BZD", href: "delirium" },
    { name: "戒斷", a: "CIWA-Ar 評估", b: "給 BZD", href: "withdrawal" },
    { name: "次發原因", a: "疼痛、喘、尿滯留", b: "處理原因", href: "red-flags" },
    { name: "漏開居家藥", a: "補回原藥", b: "與原劑量", href: "bzd-withdrawal" },
  ],
  clear: { name: "無紅旗", a: "單純失眠", b: "往下處理", href: "non-drug" },
  nondrug: { name: "非藥物處置", sub: "調暗燈光、減少干擾、耳塞眼罩", href: "non-drug" },
  tiers: [
    { name: "一般成人、低風險", a: "入睡困難：Zolpidem", b: "易醒：Zopiclone、Eszopiclone", href: "tier1" },
    { name: "高風險：≥65 歲、譫妄、OSA", a: "Trazodone 25–50 mg", b: "避免 BZD、Z-drug", href: "tier2" },
  ],
  write: { name: "寫醫囑、病歷、交班", href: "orders" },
};

function flowchart() {
  const F = FLOW;
  const box = (cx, y, w, h, k) =>
    `<rect class="fc-box ${k}" x="${cx - w / 2}" y="${y}" width="${w}" height="${h}" rx="8"/>`;
  const t = (x, y, s, cls = "") => `<text class="${cls}" x="${x}" y="${y}" text-anchor="middle">${s}</text>`;
  const arrow = d => `<path d="${d}" marker-end="url(#fc-arrow)"/>`;
  const plain = d => `<path d="${d}"/>`;
  const link = (href, inner, label) => `<a class="fc-link" href="#${href}" aria-label="${label}"><title>${label}</title>${inner}</a>`;
  const flag = (cx, f, k = "warn") =>
    link(f.href, box(cx, 308, 128, 72, k) + t(cx, 332, f.name, "fc-name") + t(cx, 352, f.a, "fc-small") + t(cx, 368, f.b, "fc-small"), `跳到：${f.name}`);
  // wide layout: the "no red flag" box sits in the middle of the five
  const row = [F.flags[0], F.flags[1], null, F.flags[2], F.flags[3]];
  const xs = [92, 236, 380, 524, 668];
  const svg = `<svg class="flow-wide" viewBox="0 0 760 684" role="img" aria-label="值班流程：${F.title}">
<defs><marker id="fc-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="fc-head"/></marker></defs>
<text class="fc-title" x="24" y="34">${F.title}</text>
<g class="fc-lines">
${arrow("M380 104V122")}${arrow("M380 186V204")}${plain("M380 252V284")}${plain("M92 284H668")}
${xs.map(x => arrow(`M${x} 284V308`)).join("")}
${arrow("M380 380V404")}${plain("M380 452V474")}${plain("M250 474H510")}${arrow("M250 474V496")}${arrow("M510 474V496")}
${plain("M250 568V590H510")}${plain("M510 568V590")}${arrow("M380 590V612")}
</g>
${box(380, 56, 300, 48, "plain")}${t(380, 84, F.call)}
${link(F.phone.href, box(380, 122, 440, 64, "plain") + t(380, 146, F.phone.name, "fc-name") + t(380, 168, F.phone.sub, "fc-small fc-quiet"), `跳到：${F.phone.name}`)}
${link(F.bedside.href, box(380, 204, 240, 48, "accent") + t(380, 232, F.bedside.name, "fc-name"), "跳到：床邊排除紅旗")}
<text class="fc-small fc-quiet" x="390" y="276">紅旗分流</text>
${row.map((f, i) => f ? flag(xs[i], f) : flag(xs[i], F.clear, "plain")).join("\n")}
${link(F.nondrug.href, box(380, 404, 380, 48, "plain") + t(380, 432, `${F.nondrug.name}：${F.nondrug.sub}`), `跳到：${F.nondrug.name}`)}
<text class="fc-small fc-quiet" x="390" y="468">依風險選藥</text>
${F.tiers.map((r, i) => { const x = [250, 510][i]; return link(r.href, box(x, 496, 240, 72, "plain") + t(x, 520, r.name, "fc-name") + t(x, 540, r.a, "fc-small") + t(x, 556, r.b, "fc-small"), `跳到：${r.name}`); }).join("\n")}
${link(F.write.href, box(380, 612, 300, 48, "plain") + t(380, 640, F.write.name, "fc-name"), `跳到：${F.write.name}`)}
</svg>`;

  // phone layout: one column, same text, every box is a full-width link
  const step = (o, cls = "") => `<a class="vf-box ${cls}" href="#${o.href}"><b>${o.name}</b>${o.sub ? `<span>${o.sub}</span>` : ""}<i aria-hidden="true">›</i></a>`;
  const card = (o, cls) => `<a class="vf-box ${cls}" href="#${o.href}"><b>${o.name}</b><span>${o.a}；${o.b}</span><i aria-hidden="true">›</i></a>`;
  const vflow = `<div class="flow-tall" role="list" aria-label="值班流程（直式）">
<p class="vf-title">${F.title}</p>
<div class="vf-step" role="listitem"><div class="vf-box vf-start"><b>${F.call}</b></div></div>
<div class="vf-step" role="listitem">${step(F.phone)}</div>
<div class="vf-step" role="listitem">${step(F.bedside, "vf-accent")}</div>
<div class="vf-step vf-branch" role="listitem"><p class="vf-label">紅旗：任一成立就不是單純失眠</p>
<div class="vf-flags">${F.flags.map(f => card(f, "vf-warn")).join("")}</div></div>
<div class="vf-step" role="listitem"><p class="vf-label">都沒有 → ${F.clear.a}</p>${step(F.nondrug)}</div>
<div class="vf-step vf-branch" role="listitem"><p class="vf-label">依風險選藥</p>
<div class="vf-tiers">${F.tiers.map(r => card(r, "")).join("")}</div></div>
<div class="vf-step" role="listitem">${step(F.write, "vf-end")}</div>
</div>`;

  return `<figure class="flow">
${svg}
${vflow}
<figcaption>值班流程：看病人 → 紅旗分流 → 選藥 → 交班。橘框為四類紅旗，任一成立就不是單純失眠。<strong>點方框可以跳到對應章節。</strong></figcaption>
</figure>`;
}

// ---------- page ----------
const title = md.match(/^# (.*)$/m)[1];
const byline = md.split("\n")[2];
// long reference blocks start folded on the page (headings stay visible for the TOC)
function foldAfter(src, heading, label) {
  const lines = src.split("\n");
  const h = lines.findIndex(l => l.startsWith(heading));
  if (h < 0) throw new Error("fold: heading not found: " + heading);
  let a = h + 1;
  while (a < lines.length && !lines[a].trim()) a++;
  const isTable = lines[a].startsWith("|");
  const re = isTable ? /^\|/ : /^(\s*[-*]|\s*\d+\.) /;
  let b = a;
  while (b < lines.length && re.test(lines[b])) b++;
  const n = isTable ? b - a - 2 : b - a;
  lines.splice(b, 0, "", "</details>");
  lines.splice(a, 0, `<details class="fold">`, `<summary>${label.replace("{n}", n)}</summary>`, "");
  return lines.join("\n");
}
// fold everything under a heading up to the next heading of the same or higher level
function foldSection(src, heading, label) {
  const lines = src.split("\n");
  const h = lines.findIndex(l => l.startsWith(heading));
  if (h < 0) throw new Error("fold: heading not found: " + heading);
  const level = heading.match(/^#+/)[0].length;
  let b = h + 1;
  while (b < lines.length && !(/^#+ /.test(lines[b]) && lines[b].match(/^#+/)[0].length <= level)) b++;
  while (b > h + 1 && !lines[b - 1].trim()) b--;
  lines.splice(b, 0, "", "</details>");
  lines.splice(h + 1, 0, "", `<details class="fold">`, `<summary>${label}</summary>`);
  return lines.join("\n");
}
let pageMd = md.split("\n").slice(3).join("\n");
pageMd = foldSection(pageMd, "## 特殊族群速查", "展開 9 類特殊族群的選藥顧慮（老人、肝腎、OSA、opioid、懷孕等）");
pageMd = foldSection(pageMd, "## 譫妄（delirium）", "展開譫妄：辨認、4AT 篩檢、找原因、處置與交班");
pageMd = foldSection(pageMd, "## 戒斷（withdrawal）", "展開戒斷：酒精（PAWSS、CIWA-Ar）、BZD、opioid（COWS）、升級時機");
pageMd = foldSection(pageMd, "## 案例練習", "展開 7 題互動案例（作答紀錄會保留）");
pageMd = foldSection(pageMd, "## 延伸：助眠藥有效，卻減不下來時", "展開干擾睡眠的八大因素與衛教連結");
pageMd = foldAfter(pageMd, "### 為什麼值班醫師一定要會", "展開：盛行率、後果與 hypoactive 型（{n} 點）");
pageMd = foldAfter(pageMd, "**Antipsychotic 處理的是躁動帶來的安全問題", "展開各指引與臨床試驗的立場（{n} 項）");
pageMd = foldAfter(pageMd, "### 常見戒斷物質與時間", "展開 {n} 種物質的戒斷時間與表現");
pageMd = foldAfter(pageMd, "### 失眠治療主指引", "展開 {n} 份失眠治療指引的重點");
pageMd = foldAfter(pageMd, "### 值班情境搭配的指引", "展開 {n} 份值班情境指引的重點");
pageMd = foldAfter(pageMd, "## 參考文獻", "展開 {n} 筆參考文獻");
pageMd = foldSection(pageMd, "### 三個矛盾（教學討論用）", "展開三個矛盾與討論題");
pageMd = foldSection(pageMd, "### 酒精戒斷", "展開酒精戒斷：先問清楚、PAWSS、CIWA-Ar、處置與用藥");
pageMd = foldSection(pageMd, "### BZD 與 Z-drug 戒斷", "展開漏開居家 BZD 怎麼補、出現戒斷怎麼辦");
pageMd = foldSection(pageMd, "### Opioid 與尼古丁", "展開 opioid（COWS）與尼古丁戒斷");
const body = render(pageMd);

const tocHtml = toc.map(c =>
  `<li><a href="#${c.id}">${inline(c.text)}</a>` +
  (c.sub.length ? `<ul>${c.sub.map(s => `<li><a href="#${s.id}">${inline(s.text)}</a></li>`).join("")}</ul>` : "") +
  `</li>`).join("");

const read = f => fs.readFileSync(path.join(root, f));
const assetVer = crypto.createHash("sha1").update(read("style.css")).update(read("calc.js")).update(read("app.js")).digest("hex").slice(0, 8);

const html = `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>值班失眠處置｜實習醫學生講義</title>
<meta name="description" content="值班時病人睡不著怎麼辦？從排除譫妄、戒斷與次發原因，到依睡眠型態與風險選擇助眠藥，附國際指引出處、互動案例練習、藥物搜尋與 4AT、PAWSS、CIWA-Ar、COWS 計算器。">
<meta property="og:type" content="website">
<meta property="og:site_name" content="林俊言醫師作品集">
<meta property="og:title" content="值班常見主訴：病人睡不著怎麼辦？">
<meta property="og:description" content="實習醫學生值班講義：先排除譫妄、戒斷與次發原因，再依睡眠型態與風險選藥。附 7 個互動案例、藥物搜尋與 4AT、PAWSS、CIWA-Ar、COWS 計算器。">
<meta property="og:url" content="https://chunyenlin.com/insomnia-oncall/">
<meta property="og:image" content="https://chunyenlin.com/insomnia-oncall/og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="zh_TW">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#2f5d8a">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="icon-180.png">
<link rel="manifest" href="manifest.webmanifest">
<meta name="apple-mobile-web-app-title" content="值班失眠">
<link rel="stylesheet" href="style.css?v=${assetVer}">
</head>
<body>
<a class="skip" href="#main">跳到主要內容</a>
<header class="hero">
  <div class="hero-inner">
    <a class="back" href="https://chunyenlin.com/">← 回作品集</a>
    <p class="kicker">學習資源・值班常見主訴</p>
    <h1>${esc(title)}</h1>
    <p class="byline">${esc(byline)}</p>
    <p class="quick"><span>快速工具：</span><a href="pocket.html">一頁口袋卡</a><a href="#drug-search">查藥物</a><a href="#cases">案例練習</a><a href="#calc-4at">4AT</a><a href="#calc-pawss">PAWSS</a><a href="#calc-ciwa">CIWA-Ar</a><a href="#calc-cows">COWS</a></p>
    <p class="legend"><span class="tag">指引出處</span> 有國際指引根據　<span class="tag tag-exp">臨床經驗</span> 沒有直接證據，屬臨床經驗</p>
  </div>
</header>
<div class="layout">
  <nav class="toc" id="toc" aria-label="目錄">
    <details open>
      <summary>目錄</summary>
      <ol>${tocHtml}</ol>
    </details>
  </nav>
  <main id="main">
${body}
  </main>
</div>
<footer class="site-footer">
  <p>本頁為醫學教育用途，內容整理自所列國際指引與臨床經驗，不能取代個別病人的臨床判斷。藥物劑量為一般成人起始劑量參考，實際使用請依仿單、院內處方集與病人狀況調整。台中榮總品項依該院藥品手冊整理，品項與供貨會變動。</p>
  <p>最後更新 2026-12-10 ・ <a href="https://chunyenlin.com/">回作品集</a></p>
</footer>
<button class="to-top" type="button" aria-label="回到頁首" onclick="window.scrollTo({top:0,behavior:'smooth'})">↑</button>
<div class="sheet-backdrop" aria-hidden="true"></div>
<div class="sheet calc-sheet" id="calc-sheet" role="dialog" aria-label="量表計算器">
  <p class="sheet-title">量表計算器</p>
  <a href="#calc-4at"><b>4AT</b><span>譫妄快速篩檢・4 題</span></a>
  <a href="#calc-pawss"><b>PAWSS</b><span>嚴重酒精戒斷風險・入院時</span></a>
  <a href="#calc-ciwa"><b>CIWA-Ar</b><span>酒精戒斷嚴重度・給藥後重評</span></a>
  <a href="#calc-cows"><b>COWS</b><span>鴉片類戒斷嚴重度</span></a>
</div>
<nav class="tabbar" aria-label="快速工具">
  <button type="button" data-sheet="toc" aria-expanded="false" aria-controls="toc"><span class="ti">☰</span>目錄</button>
  <a href="#drug-search"><span class="ti">⌕</span>查藥</a>
  <button type="button" data-sheet="calc" aria-expanded="false" aria-controls="calc-sheet"><span class="ti">±</span>量表</button>
  <a href="pocket.html"><span class="ti">▤</span>口袋卡</a>
  <button type="button" data-top><span class="ti">↑</span>頂端</button>
</nav>
<script>
(function(){
  var links = Array.prototype.slice.call(document.querySelectorAll('.toc a'));
  var map = {}; links.forEach(function(a){ map[a.getAttribute('href').slice(1)] = a; });
  var heads = Array.prototype.slice.call(document.querySelectorAll('main h2, main h3'));
  function onScroll(){
    var cur = null;
    for (var i = 0; i < heads.length; i++) { if (heads[i].getBoundingClientRect().top < 120) cur = heads[i].id; else break; }
    links.forEach(function(a){ a.classList.remove('active'); });
    if (cur && map[cur]) map[cur].classList.add('active');
    document.querySelector('.to-top').classList.toggle('show', window.scrollY > 600);
  }
  window.addEventListener('scroll', onScroll, {passive:true}); onScroll();
  // phones: the TOC and the scale list are sheets opened from the bottom tab bar
  var body = document.body;
  function closeSheets(){ body.classList.remove('sheet-toc', 'sheet-calc'); each('.tabbar [aria-expanded]', function(b){ b.setAttribute('aria-expanded', 'false'); }); }
  function each(sel, fn){ Array.prototype.forEach.call(document.querySelectorAll(sel), fn); }
  function toggle(name, btn){
    var on = !body.classList.contains('sheet-' + name);
    closeSheets();
    if (on) {
      body.classList.add('sheet-' + name); btn.setAttribute('aria-expanded', 'true');
      if (name === 'toc') { var act = document.querySelector('.toc a.active'); if (act) act.scrollIntoView({block: 'center'}); }
    }
  }
  each('.tabbar [data-sheet]', function(b){ b.addEventListener('click', function(){ toggle(b.getAttribute('data-sheet'), b); }); });
  each('.tabbar a, .sheet a, .toc a, .sheet-backdrop', function(el){ el.addEventListener('click', closeSheets); });
  document.querySelector('.tabbar [data-top]').addEventListener('click', function(){ closeSheets(); window.scrollTo({top: 0, behavior: 'smooth'}); });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape') closeSheets(); });
})();
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', function(){ navigator.serviceWorker.register('sw.js'); });
}
</script>
<script src="calc.js?v=${assetVer}"></script>
<script src="app.js?v=${assetVer}"></script>
</body>
</html>
`;

fs.writeFileSync(path.join(root, "index.html"), html);

// ---------- one-page pocket card (pieces pulled from content.md) ----------
function piece(heading) {
  const lines = md.split("\n");
  const start = lines.findIndex(l => l.startsWith(heading));
  if (start < 0) throw new Error("pocket: heading not found: " + heading);
  const level = heading.match(/^#+/)[0].length;
  let end = start + 1;
  while (end < lines.length && !(/^#+ /.test(lines[end]) && lines[end].match(/^#+/)[0].length <= level)) end++;
  return lines.slice(start + 1, end).join("\n");
}
const pocketSrc = piece("## 口袋卡")
  .split("\n").filter(l => !l.includes("pocket.html") && !l.startsWith("**看、問、排、選、寫**")).join("\n");
const phoneSrc = piece("### 接到電話時").split("\n").filter(l => l.startsWith("- ")).join("\n");
const pocketHtml = `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>值班口袋卡：病人睡不著｜一頁版</title>
<meta name="description" content="值班時病人睡不著的一頁口袋卡：五步驟、紅旗、依風險選藥、醫囑與交班要點。">
<meta property="og:type" content="website">
<meta property="og:site_name" content="林俊言醫師作品集">
<meta property="og:title" content="值班口袋卡：病人睡不著（一頁版）">
<meta property="og:description" content="看、問、排、選、寫：值班五步驟、依風險選藥、醫囑與交班要點，可存到手機或印成一張 A4。">
<meta property="og:url" content="https://chunyenlin.com/insomnia-oncall/pocket.html">
<meta property="og:image" content="https://chunyenlin.com/insomnia-oncall/og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="zh_TW">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#2f5d8a">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="icon-180.png">
<link rel="manifest" href="manifest.webmanifest">
<link rel="stylesheet" href="style.css?v=${assetVer}">
</head>
<body class="pocket-page">
<header class="pocket-head">
  <div>
    <p class="kicker">值班口袋卡</p>
    <h1>病人睡不著：看、問、排、選、寫</h1>
  </div>
  <div class="pocket-actions">
    <button type="button" onclick="window.print()">列印</button>
    <a href="./">完整講義</a>
  </div>
</header>
<main class="pocket">
  <section class="pk pk-steps"><h2>五步驟</h2>${render(pocketSrc.split("\n").filter(l => !l.startsWith("|") && !l.startsWith("半夜")).join("\n"))}</section>
  <section class="pk pk-drugs"><h2>依風險選藥</h2>${render(pocketSrc.split("\n").filter(l => l.startsWith("|") || l.startsWith("半夜")).join("\n"))}</section>
  <section class="pk pk-phone"><h2>電話中先問護理師</h2>${render(phoneSrc)}<p class="pk-note">問完原則上都要去床邊看病人。</p></section>
  <section class="pk pk-write"><h2>醫囑與交班</h2>
    <ul>
      <li><strong>醫囑三件事</strong>：劑量、可重複幾次、幾點後不給。Zolpidem 要預留 7–8 小時睡眠。</li>
      <li><strong>病歷</strong>：A 欄寫出排除了哪些原因（譫妄、戒斷、疼痛、缺氧、尿滯留）。</li>
      <li><strong>交班五要素</strong>：哪一床、發生什麼事、排除了什麼、做了什麼、請 primary team 決定什麼。</li>
    </ul>
  </section>
  <section class="pk pk-tools"><h2>床邊量表</h2>
    <p><a href="./#calc-4at">4AT</a> 譫妄篩檢，≥4 分可能是譫妄 ・ <a href="./#calc-pawss">PAWSS</a> 嚴重酒精戒斷風險，≥4 分高風險 ・ <a href="./#calc-ciwa">CIWA-Ar</a> 戒斷嚴重度：&lt;10 輕度、10–18 中度、≥19 重度</p>
  </section>
</main>
<footer class="pocket-foot">林俊言醫師 ・ 實習醫學生教學講義 ・ 2026-12-10 ・ 劑量為一般成人起始劑量參考，請依仿單、院內處方集與病人狀況調整。完整內容與出處：chunyenlin.com/insomnia-oncall</footer>
<script>
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', function(){ navigator.serviceWorker.register('sw.js'); });
}
</script>
</body>
</html>
`;
fs.writeFileSync(path.join(root, "pocket.html"), pocketHtml);

// service worker: cache name changes whenever any shipped file changes
const shell = ["./", "index.html", "pocket.html", `style.css?v=${assetVer}`, `calc.js?v=${assetVer}`, `app.js?v=${assetVer}`, "manifest.webmanifest", "icon.svg", "icon-180.png", "icon-192.png", "icon-512.png"];
const swVer = crypto.createHash("sha1").update(html).update(pocketHtml).update(read("style.css")).update(read("calc.js")).update(read("app.js")).digest("hex").slice(0, 10);
fs.writeFileSync(path.join(root, "sw.js"), `// generated by tools/build.js
const CACHE = "insomnia-oncall-${swVer}";
const SHELL = ${JSON.stringify(shell)};
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("insomnia-oncall-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  if (req.mode === "navigate") {
    // network first, so a new version shows up as soon as there is signal
    e.respondWith(fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(new URL(req.url).pathname.endsWith("/") ? "index.html" : req.url.split("#")[0].split("?")[0], copy));
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match("index.html"))));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
`);
console.log("index.html written,", html.length, "bytes;", toc.length, "chapters");
