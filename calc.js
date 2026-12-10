// Bedside scale calculators. Nothing is stored or sent anywhere.
(function () {
  var rules = {
    "4at": {
      max: 12,
      items: ["q_alert", "q_amt4", "q_attn", "q_acute"],
      band: function (t) {
        if (t >= 4) return { level: "high", text: "≥4 分：可能是譫妄（合併或不合併認知障礙）。找原因，不給 BZD。" };
        if (t >= 1) return { level: "mid", text: "1–3 分：可能有認知障礙。需要進一步評估。" };
        return { level: "low", text: "0 分：不太可能是譫妄或嚴重認知障礙。若不清楚近期變化，仍可能是譫妄。" };
      }
    },
    "ciwa": {
      max: 67,
      items: ["q_nausea", "q_tremor", "q_sweat", "q_anxiety", "q_agitation", "q_tactile", "q_auditory", "q_visual", "q_headache", "q_orient"],
      band: function (t) {
        if (t >= 19) return { level: "high", text: "≥19 分，重度：給 BZD，考慮轉 ICU 或會診。" };
        if (t >= 10) return { level: "mid", text: "10–18 分，中度：依症狀給 BZD，約 1 小時後重新評分。" };
        return { level: "low", text: "<10 分，輕度：支持性照顧，持續監測；通常不需要 BZD。" };
      }
    },
    "cows": {
      max: 48,
      items: ["q_pulse", "q_sweat", "q_restless", "q_pupil", "q_ache", "q_nose", "q_gi", "q_tremor", "q_yawn", "q_anxiety", "q_goose"],
      band: function (t) {
        if (t > 36) return { level: "high", text: ">36 分，重度戒斷。" };
        if (t >= 25) return { level: "high", text: "25–36 分，中重度戒斷。" };
        if (t >= 13) return { level: "mid", text: "13–24 分，中度戒斷。" };
        if (t >= 5) return { level: "low", text: "5–12 分，輕度戒斷。" };
        return { level: "low", text: "<5 分：未達原表的輕度分級（從 5 分起分級）。" };
      }
    },
    "pawss": { max: 10 }
  };

  function checkedValue(form, name) {
    var el = form.querySelector('input[name="' + name + '"]:checked');
    return el ? Number(el.value) : null;
  }

  function show(form, total, max, text, level) {
    form.querySelector(".calc-total").textContent = total;
    form.querySelector(".calc-max").textContent = max ? " / " + max : "";
    form.querySelector(".calc-text").textContent = text;
    var box = form.querySelector(".calc-result");
    box.classList.remove("lvl-low", "lvl-mid", "lvl-high");
    if (level) box.classList.add("lvl-" + level);
    // mirror the score in the collapsed header so it stays visible when folded
    var wrap = form.closest("details");
    var badge = wrap && wrap.querySelector(".calc-sum-score");
    if (badge) {
      var has = typeof total === "number";
      badge.hidden = !has;
      badge.textContent = has ? total + " 分" : "";
      badge.className = "calc-sum-score" + (level ? " lvl-" + level : "");
    }
  }

  function update(form) {
    var id = form.getAttribute("data-calc");
    var r = rules[id];
    // mark picked options so their hint can be highlighted
    Array.prototype.forEach.call(form.querySelectorAll(".opt"), function (l) {
      l.classList.toggle("picked", l.querySelector("input").checked);
    });

    if (id === "pawss") {
      var gate = checkedValue(form, "gate");
      Array.prototype.forEach.call(form.querySelectorAll(".pawss-scored"), function (f) {
        f.disabled = gate === 0;
      });
      if (gate === null) return show(form, "–", r.max, "先回答門檻條件。", null);
      if (gate === 0) return show(form, "–", r.max, "不符合門檻條件，不需要計分。", "low");
      var t = form.querySelectorAll('.pawss-scored input:checked').length;
      if (t >= 4) return show(form, t, r.max, "≥4 分：發生中重度（併發症）酒精戒斷的風險高，需要密切監測，可能需要預防性治療。", "high");
      return show(form, t, r.max, "<4 分：風險較低。仍持續觀察；出現戒斷症狀時用 CIWA-Ar 評估。", "low");
    }

    var total = 0, done = 0;
    r.items.forEach(function (n) {
      var v = checkedValue(form, n);
      if (v !== null) { total += v; done++; }
    });
    if (done === 0) return show(form, "–", r.max, "請逐項點選", null);
    if (done < r.items.length) {
      return show(form, total, r.max, "已填 " + done + " / " + r.items.length + " 項，尚未完成，暫不判讀。", null);
    }
    var b = r.band(total);
    show(form, total, r.max, b.text, b.level);
  }

  Array.prototype.forEach.call(document.querySelectorAll("form.calc"), function (form) {
    form.addEventListener("change", function () { update(form); });
    form.addEventListener("reset", function () { setTimeout(function () { update(form); }, 0); });
    update(form);
  });

  // links such as #calc-ciwa open the calculator they point to
  function openFromHash() {
    var id = decodeURIComponent(location.hash.slice(1));
    var el = id && document.getElementById(id);
    if (el && el.tagName === "DETAILS" && el.classList.contains("calc-box") && !el.open) {
      el.open = true;
      for (var d = el.parentElement && el.parentElement.closest("details"); d; d = d.parentElement && d.parentElement.closest("details")) d.open = true;
      el.scrollIntoView();
    }
  }
  window.addEventListener("hashchange", openFromHash);
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#calc-"]');
    if (a && a.getAttribute("href") === location.hash) openFromHash(); // same hash clicked again
  });
  openFromHash();
})();
