// Interactive cases and drug search. Nothing is sent anywhere; solved cases are remembered on this device only.
(function () {
  var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };

  // a link into folded content opens the folds around its target
  function openAncestors(el) {
    var d = el && el.parentElement && el.parentElement.closest("details");
    while (d) { d.open = true; d = d.parentElement && d.parentElement.closest("details"); }
  }
  function openHashTarget() {
    var id = decodeURIComponent(location.hash.slice(1));
    var el = id && document.getElementById(id);
    if (!el) return;
    if (el.matches("section.chapter")) el = el.querySelector("h2") || el; // chapter ids sit on both section and h2
    var moved = false;
    if (el.parentElement && el.parentElement.closest("details:not([open])")) { openAncestors(el); moved = true; }
    // a link to a folded chapter's own heading opens that chapter
    var next = el.nextElementSibling;
    if (/^H[23]$/.test(el.tagName) && next && next.matches("details.fold") && !next.open) { next.open = true; moved = true; }
    if (moved) el.scrollIntoView();
  }
  window.addEventListener("hashchange", openHashTarget);
  document.addEventListener("click", function (e) { // same hash clicked again after closing the fold
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (a && a.getAttribute("href") === location.hash) setTimeout(openHashTarget, 0);
  });
  openHashTarget();

  // print the folded reference blocks open, then restore
  var printed = [];
  window.addEventListener("beforeprint", function () {
    printed = Array.prototype.filter.call(document.querySelectorAll("details.fold"), function (d) { return !d.open; });
    printed.forEach(function (d) { d.open = true; });
  });
  window.addEventListener("afterprint", function () { printed.forEach(function (d) { d.open = false; }); });

  // ---------- cases ----------
  var VERDICT = { "true": "✓ 最佳處置：", "partial": "△ 可以，但不是最佳：", "false": "✗ 不建議：" };
  // one case at a time; which cases are solved is kept on this device only (localStorage)
  var wrap = document.querySelector("[data-cases]");
  var cases = document.querySelectorAll("[data-case]");
  var progress = document.querySelector(".case-progress b");
  var KEY = "insomnia-oncall:cases";
  var state = { solved: [], cur: 0 };
  try { var saved = JSON.parse(localStorage.getItem(KEY)); if (saved && saved.solved) state = saved; } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

  function updateProgress() {
    if (progress) progress.textContent = document.querySelectorAll("[data-case].solved").length;
    each(document.querySelectorAll(".case-dots button"), function (d, i) {
      d.classList.toggle("done", cases[i].classList.contains("solved"));
    });
  }
  function choose(c, btn) {
    var ok = btn.getAttribute("data-ok");
    var fb = btn.parentNode.querySelector(".case-fb");
    btn.classList.add("chosen", "ok-" + ok);
    btn.setAttribute("aria-pressed", "true");
    fb.querySelector(".case-verdict").textContent = VERDICT[ok];
    fb.className = "case-fb fb-" + ok;
    fb.hidden = false;
    if (ok === "true") {
      c.classList.add("solved");
      c.querySelector("details.answer").open = true;
    }
  }
  function go(i, scroll) {
    if (!wrap) return;
    i = Math.max(0, Math.min(cases.length - 1, i));
    state.cur = i; save();
    each(cases, function (c, k) { c.classList.toggle("current", k === i); });
    each(document.querySelectorAll(".case-dots button"), function (d, k) {
      d.classList.toggle("on", k === i); d.setAttribute("aria-selected", k === i ? "true" : "false");
    });
    wrap.querySelector(".case-pos").textContent = (i + 1) + " / " + cases.length;
    wrap.querySelector('[data-step="-1"]').disabled = i === 0;
    wrap.querySelector('[data-step="1"]').disabled = i === cases.length - 1;
    if (scroll) wrap.scrollIntoView({ block: "start" });
  }

  each(cases, function (c, k) {
    each(c.querySelectorAll(".case-opt"), function (btn) {
      btn.addEventListener("click", function () {
        choose(c, btn);
        if (btn.getAttribute("data-ok") === "true" && state.solved.indexOf(k) < 0) { state.solved.push(k); save(); }
        updateProgress();
      });
    });
    if (state.solved.indexOf(k) >= 0) choose(c, c.querySelector('.case-opt[data-ok="true"]'));
  });

  if (wrap) {
    wrap.classList.add("paged");
    each(wrap.querySelectorAll("[data-go]"), function (d) {
      d.addEventListener("click", function () { go(+d.getAttribute("data-go"), false); });
    });
    each(wrap.querySelectorAll("[data-step]"), function (b) {
      b.addEventListener("click", function () { go(state.cur + +b.getAttribute("data-step"), true); });
    });
    wrap.querySelector(".case-reset").addEventListener("click", function () {
      state = { solved: [], cur: 0 }; save();
      each(cases, function (c) {
        c.classList.remove("solved");
        c.querySelector("details.answer").open = false;
        each(c.querySelectorAll(".case-opt"), function (b) { b.className = "case-opt"; b.removeAttribute("aria-pressed"); });
        each(c.querySelectorAll(".case-fb"), function (f) { f.hidden = true; });
      });
      updateProgress(); go(0, true);
    });
    // TOC links like #case-5 switch to that case
    var fromHash = function () {
      if (location.hash === "#cases") openAncestors(wrap);
      var m = location.hash.match(/^#case-(\d+)$/);
      if (m) { go(+m[1] - 1, false); document.getElementById("case-" + m[1]).scrollIntoView(); }
    };
    window.addEventListener("hashchange", fromHash);
    go(state.cur || 0, false);
    fromHash();
    // printing shows every case
    window.addEventListener("beforeprint", function () { wrap.classList.remove("paged"); });
    window.addEventListener("afterprint", function () { wrap.classList.add("paged"); });
  }
  updateProgress();

  // ---------- drug search ----------
  var box = document.getElementById("drug-search");
  if (!box) return;
  var input = box.querySelector("input");
  var out = box.querySelector(".drug-results");

  // generic name, brand names and Chinese names that mean the same drug
  var ALIASES = [
    ["zolpidem", "stilnox", "使蒂諾斯"],
    ["eszopiclone", "runesda", "順眠"],
    ["zopiclone", "imovane", "宜眠安"],
    ["lorazepam", "anxiedin", "安靜錠", "silence", "悠然錠", "anxicam", "安心平"],
    ["trazodone", "mesyrel", "美舒鬱"],
    ["mirtazapine", "彌鬱停", "mirtapine", "美妥平"],
    ["quetiapine", "utapine", "優達平", "qting", "康停"],
    ["lemborexant", "dayvigo", "達衛眠"],
    ["suvorexant"],
    ["melatonin", "somn well", "亞眠靚", "褪黑激素"],
    ["diphenhydramine", "benamine", "去敏"],
    ["haloperidol", "hopan", "和寧", "binin-u", "易寧優"],
    ["dexmedetomidine", "precedex", "普利斯德"],
    ["thiamine", "vit. b1", "維他命乙1", "維他命b1", "維生素b1"],
    ["diazepam", "vanconin", "煩可寧", "dianlin", "得安寧"],
    ["phenobarbital", "苯巴比特魯"],
    ["methadone", "美沙冬"],
    ["buprenorphine", "desud", "解佳益"],
    ["nicotine", "nicotinell", "克菸", "尼古丁"],
  ];

  function terms(q) {
    q = q.trim().toLowerCase();
    var set = [q];
    ALIASES.forEach(function (g) {
      var hit = g.some(function (a) { return a.indexOf(q) === 0 || q.indexOf(a) === 0 || (q.length >= 3 && a.indexOf(q) >= 0); });
      if (hit) g.forEach(function (a) { if (set.indexOf(a) < 0) set.push(a); });
    });
    return set;
  }

  // nearest heading before an element
  var heads = Array.prototype.slice.call(document.querySelectorAll("main h2, main h3"));
  function headingFor(el) {
    var found = null;
    for (var i = 0; i < heads.length; i++) {
      if (heads[i].compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) found = heads[i]; else break;
    }
    return found;
  }

  var index = [];
  each(document.querySelectorAll("main .chapter table"), function (table) {
    var ths = Array.prototype.map.call(table.querySelectorAll("thead th"), function (th) { return th.textContent; });
    var h = headingFor(table);
    each(table.querySelectorAll("tbody tr"), function (tr, n) {
      if (!tr.id) tr.id = "drow-" + index.length;
      index.push({ el: tr, kind: "row", ths: ths, head: h, text: tr.textContent.toLowerCase() });
    });
  });
  each(document.querySelectorAll("main .chapter li, main .chapter > p"), function (el) {
    if (el.textContent.indexOf("台中榮總品項") < 0 || el.closest("table")) return;
    if (!el.id) el.id = "dtxt-" + index.length;
    index.push({ el: el, kind: "text", head: headingFor(el), text: el.textContent.toLowerCase() });
  });

  function highlight(node, words) {
    var walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT, null);
    var texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    texts.forEach(function (t) {
      var lower = t.nodeValue.toLowerCase();
      var ranges = [];
      words.forEach(function (w) {
        var from = 0, k;
        while (w && (k = lower.indexOf(w, from)) >= 0) { ranges.push([k, k + w.length]); from = k + w.length; }
      });
      if (!ranges.length) return;
      ranges.sort(function (a, b) { return a[0] - b[0]; });
      var frag = document.createDocumentFragment(), pos = 0;
      ranges.forEach(function (r) {
        if (r[0] < pos) return;
        frag.appendChild(document.createTextNode(t.nodeValue.slice(pos, r[0])));
        var m = document.createElement("mark");
        m.textContent = t.nodeValue.slice(r[0], r[1]);
        frag.appendChild(m);
        pos = r[1];
      });
      frag.appendChild(document.createTextNode(t.nodeValue.slice(pos)));
      t.parentNode.replaceChild(frag, t);
    });
  }

  function card(item, words) {
    var div = document.createElement("div");
    div.className = "drug-card";
    var top = document.createElement("div");
    top.className = "drug-where";
    var a = document.createElement("a");
    a.href = "#" + item.el.id;
    a.textContent = (item.head ? item.head.textContent : "") + " → 看原表";
    a.addEventListener("click", function () {
      openAncestors(item.el);
      item.el.classList.remove("flash");
      void item.el.offsetWidth;
      item.el.classList.add("flash");
    });
    top.appendChild(a);
    div.appendChild(top);
    if (item.kind === "row") {
      var dl = document.createElement("dl");
      each(item.el.children, function (td, i) {
        if (!td.textContent.trim() || td.textContent.trim() === "—") return;
        var dt = document.createElement("dt");
        dt.textContent = item.ths[i] || "";
        var dd = document.createElement("dd");
        dd.innerHTML = td.innerHTML;
        dl.appendChild(dt);
        dl.appendChild(dd);
      });
      div.appendChild(dl);
    } else {
      var p = document.createElement("p");
      p.innerHTML = item.el.innerHTML;
      div.appendChild(p);
    }
    highlight(div.lastChild, words);
    return div;
  }

  function run() {
    var q = input.value.trim();
    out.innerHTML = "";
    box.classList.toggle("has-q", !!q);
    if (!q || (/^[\x00-\x7f]+$/.test(q) && q.length < 2)) return;
    var words = terms(q);
    var hits = index.filter(function (it) {
      return words.some(function (w) { return it.text.indexOf(w) >= 0; });
    });
    var info = document.createElement("p");
    info.className = "drug-count";
    info.textContent = hits.length ? "找到 " + hits.length + " 筆" + (words.length > 1 ? "（含同成分的學名、商品名）" : "") : "找不到「" + q + "」。試試學名或商品名，例如 zolpidem、Stilnox。";
    out.appendChild(info);
    hits.slice(0, 40).forEach(function (it) { out.appendChild(card(it, words)); });
  }

  var timer;
  input.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(run, 120); });
  box.querySelector(".drug-clear").addEventListener("click", function () { input.value = ""; run(); input.focus(); });
  function focusIfTarget() { if (location.hash === "#drug-search") setTimeout(function () { input.focus({ preventScroll: true }); }, 300); }
  window.addEventListener("hashchange", focusIfTarget);
  focusIfTarget();
})();
