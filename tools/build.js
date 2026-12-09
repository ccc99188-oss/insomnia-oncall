// Build index.html from content/content.md.
// Usage: node tools/build.js
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const md = fs.readFileSync(path.join(root, "content", "content.md"), "utf8");

const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// ---------- inline ----------
function inline(text) {
  const codes = [];
  let s = text.replace(/`([^`]+)`/g, (m, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });
  s = esc(s);
  s = s.replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, (m, t, u) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`);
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
  for (const r of body) h += `<tr>${r.map(c => `<td>${inline(c)}</td>`).join("")}</tr>`;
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
    if (line.startsWith("```")) {
      const buf = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) buf.push(lines[i++]);
      i++;
      out += `<pre><code>${esc(buf.join("\n"))}</code></pre>`;
      continue;
    }
    if (/^<\/?(details|summary)/.test(line)) {
      out += line.replace(/<summary>(.*)<\/summary>/, (m, t) => `<summary>${inline(t)}</summary>`);
      i++;
      continue;
    }
    let m;
    if ((m = line.match(/^(#{1,3}) (.*)$/))) {
      const level = m[1].length;
      const text = m[2];
      if (level === 1) { i++; continue; } // title is in the header
      const id = slug();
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
    while (i < lines.length && lines[i].trim() && !/^(#|\||>|```|\s*([-*]|\d+\.) |<\/?(details|summary)|\{\{)/.test(lines[i])) buf.push(lines[i++]);
    out += `<p>${inline(buf.join(" "))}</p>`;
  }
  if (sectionOpen) out += "</section>";
  return out;
}

// ---------- flowchart (same layout as the handout's drawing) ----------
function flowchart() {
  const box = (cx, y, w, h, k) =>
    `<rect class="fc-box ${k}" x="${cx - w / 2}" y="${y}" width="${w}" height="${h}" rx="8"/>`;
  const t = (x, y, s, cls = "") => `<text class="${cls}" x="${x}" y="${y}" text-anchor="middle">${s}</text>`;
  const arrow = d => `<path d="${d}" marker-end="url(#fc-arrow)"/>`;
  const plain = d => `<path d="${d}"/>`;
  const flag = (cx, name, a, b, k = "warn") =>
    box(cx, 308, 128, 72, k) + t(cx, 332, name, "fc-name") + t(cx, 352, a, "fc-small") + t(cx, 368, b, "fc-small");
  return `<figure class="flow">
<svg viewBox="0 0 760 684" role="img" aria-label="值班流程：先看病人，排除四類紅旗後才是單純失眠">
<defs><marker id="fc-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="fc-head"/></marker></defs>
<text class="fc-title" x="24" y="34">先看病人：排除四類紅旗後才是單純失眠</text>
<g class="fc-lines">
${arrow("M380 104V122")}${arrow("M380 186V204")}${plain("M380 252V284")}${plain("M92 284H668")}
${arrow("M92 284V308")}${arrow("M236 284V308")}${arrow("M380 284V308")}${arrow("M524 284V308")}${arrow("M668 284V308")}
${arrow("M380 380V404")}${plain("M380 452V474")}${plain("M250 474H510")}${arrow("M250 474V496")}${arrow("M510 474V496")}
${plain("M250 568V590H510")}${plain("M510 568V590")}${arrow("M380 590V612")}
</g>
${box(380, 56, 300, 48, "plain")}${t(380, 84, "護理師來電：病人睡不著")}
${box(380, 122, 440, 64, "plain")}${t(380, 146, "電話中先問護理師", "fc-name")}${t(380, 168, "生命徵象、意識狀態、今晚是否給過 PRN、居家安眠藥", "fc-small fc-quiet")}
${box(380, 204, 240, 48, "accent")}${t(380, 232, "到床邊看病人", "fc-name")}
<text class="fc-small fc-quiet" x="390" y="276">紅旗分流</text>
${flag(92, "譫妄", "找原因", "不給 BZD")}
${flag(236, "戒斷", "CIWA-Ar 評估", "給 BZD")}
${flag(380, "無紅旗", "單純失眠", "往下處理", "plain")}
${flag(524, "次發原因", "疼痛、喘、尿滯留", "處理原因")}
${flag(668, "漏開居家藥", "補回原藥", "與原劑量")}
${box(380, 404, 380, 48, "plain")}${t(380, 432, "非藥物處置：調暗燈光、減少干擾、耳塞眼罩")}
<text class="fc-small fc-quiet" x="390" y="468">依風險選藥</text>
${box(250, 496, 240, 72, "plain")}${t(250, 520, "一般成人、低風險", "fc-name")}${t(250, 540, "入睡困難：Zolpidem", "fc-small")}${t(250, 556, "易醒：Zopiclone、Eszopiclone", "fc-small")}
${box(510, 496, 240, 72, "plain")}${t(510, 520, "高風險：≥65 歲、譫妄、OSA", "fc-name")}${t(510, 540, "Trazodone 25–50 mg", "fc-small")}${t(510, 556, "避免 BZD、Z-drug", "fc-small")}
${box(380, 612, 300, 48, "plain")}${t(380, 640, "寫醫囑、病歷、交班", "fc-name")}
</svg>
<figcaption>值班流程：看病人 → 紅旗分流 → 選藥 → 交班。橘框為四類紅旗，任一成立就不是單純失眠。</figcaption>
</figure>`;
}

// ---------- page ----------
const title = md.match(/^# (.*)$/m)[1];
const byline = md.split("\n")[2];
const body = render(md.split("\n").slice(3).join("\n"));

const tocHtml = toc.map(c =>
  `<li><a href="#${c.id}">${inline(c.text)}</a>` +
  (c.sub.length ? `<ul>${c.sub.map(s => `<li><a href="#${s.id}">${inline(s.text)}</a></li>`).join("")}</ul>` : "") +
  `</li>`).join("");

const html = `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>值班失眠處置｜實習醫學生講義</title>
<meta name="description" content="值班時病人睡不著怎麼辦？從排除譫妄、戒斷與次發原因，到依睡眠型態與風險選擇助眠藥，附國際指引出處與案例練習。">
<meta name="theme-color" content="#2f5d8a">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ctext y='.9em' font-size='90'%3E%F0%9F%8C%99%3C/text%3E%3C/svg%3E">
<link rel="stylesheet" href="style.css">
</head>
<body>
<a class="skip" href="#main">跳到主要內容</a>
<header class="hero">
  <div class="hero-inner">
    <p class="kicker">學習資源・值班常見主訴</p>
    <h1>${esc(title)}</h1>
    <p class="byline">${esc(byline)}</p>
    <p class="legend"><span class="tag">指引出處</span> 有國際指引根據　<span class="tag tag-exp">臨床經驗</span> 沒有直接證據，屬臨床經驗</p>
  </div>
</header>
<div class="layout">
  <nav class="toc" aria-label="目錄">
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
  <p>最後更新 2026-12-09 ・ <a href="https://ccc99188-oss.github.io/">回到林俊言醫師作品集</a></p>
</footer>
<button class="to-top" type="button" aria-label="回到頁首" onclick="window.scrollTo({top:0,behavior:'smooth'})">↑</button>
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
  var tocBox = document.querySelector('.toc details');
  if (window.matchMedia('(max-width: 960px)').matches) tocBox.removeAttribute('open');
  links.forEach(function(a){ a.addEventListener('click', function(){ if (window.matchMedia('(max-width: 960px)').matches) tocBox.removeAttribute('open'); }); });
})();
</script>
</body>
</html>
`;

fs.writeFileSync(path.join(root, "index.html"), html);
console.log("index.html written,", html.length, "bytes;", toc.length, "chapters");
