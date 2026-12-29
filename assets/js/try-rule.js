/* Throttle: the homepage "try a rule" box.
 * The page ships the result for the first rule as plain HTML. The made-up month (assets/data/rehearse-demo.json)
 * and the rule language (assets/js/rehearse.js, a copy of the one in throttle rehearse) load the first time
 * someone reaches for the box. Everything runs in the browser. Nothing is sent anywhere. */
(function () {
  "use strict";
  var d = document, w = window;
  var box = d.querySelector("[data-rt]");
  if (!box) return;
  var still = w.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s) { return box.querySelector(s); };
  var input = $("#rt-in"), read = $(".rt-read"), out = $(".rt-out");
  var nEl = $(".rt-n"), wEl = $(".rt-w"), mEl = $(".rt-m"), peakEl = $(".rt-peak"), list = $(".rt-list");
  var said = $(".rt-said");
  var hits = [].slice.call(box.querySelectorAll(".rt-c .rt-hit"));
  var chips = [].slice.call(box.querySelectorAll("[data-rule]"));
  var VERB = { block: "stopped", human: "sent to a person", allow: "let through" };
  var D = null, R = null, actions = null, loading = null, timer = null, pending = false;

  function money(v, cents) {
    var whole = !cents;
    return "$" + v.toLocaleString("en-US", { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 });
  }

  function load() {
    if (loading) return loading;
    box.classList.add("rt-loading");
    var script = new Promise(function (ok, no) {
      if (w.ThrottleRules) return ok();
      var s = d.createElement("script");
      s.src = box.getAttribute("data-rules-src");
      s.onload = ok; s.onerror = no;
      d.head.appendChild(s);
    });
    var data = fetch(box.getAttribute("data-src"), { credentials: "same-origin" }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    });
    loading = Promise.all([script, data]).then(function (got) {
      D = got[1]; R = w.ThrottleRules;
      // Request texts are stored once each; rows point at them.
      if (D.requests) D.rows.forEach(function (r) { if (typeof r[9] === "number") r[9] = D.requests[r[9]]; });
      actions = R.decode(D);
      box.classList.remove("rt-loading");
      box.classList.add("rt-ready");
    }).catch(function () {
      box.classList.remove("rt-loading");
      loading = null;
      say("The demo month did not load. Try again, or open the full demo page.", "bad");
    });
    return loading;
  }

  function say(text, cls) {
    read.textContent = "";
    read.className = "rt-read" + (cls ? " " + cls : "");
    if (typeof text === "string") read.textContent = text; else read.appendChild(text);
  }

  function stale() { out.classList.add("stale"); }

  function run() {
    if (!actions) { pending = true; load().then(function () { if (pending) { pending = false; run(); } }); return; }
    var text = input.value.trim();
    chips.forEach(function (c) { c.setAttribute("aria-pressed", c.getAttribute("data-rule") === text ? "true" : "false"); });
    if (!text) { stale(); say("Type a rule, or pick one below."); return; }
    var rule;
    try { rule = R.read(text, D.tools); }
    catch (e) {
      if (!(e instanceof R.RuleError)) throw e;
      stale();
      var m = e.message, at = m.lastIndexOf("rule language: ");
      if (at === -1) { say(m, "bad"); return; }
      var f = d.createDocumentFragment(), c = d.createElement("code");
      f.appendChild(d.createTextNode(m.slice(0, at + 15)));
      c.textContent = m.slice(at + 15); f.appendChild(c);
      say(f, "bad");
      return;
    }
    var f2 = d.createDocumentFragment(), lab = d.createElement("span"), code = d.createElement("code");
    lab.textContent = rule.english ? "Read as " : "Rule ";
    code.textContent = rule.parsed.replace(" -> ", " \u2192 ");
    f2.appendChild(lab); f2.appendChild(code);
    say(f2, "ok");

    var hit = R.matches(rule, actions), rows = [], per = D.days.map(function () { return 0; }), sum = 0;
    actions.forEach(function (a, i) { if (hit[i]) { rows.push(a); per[a.day]++; sum += a.amount || 0; } });
    var peak = Math.max.apply(null, per.concat([1])), peakDay = per.indexOf(peak);
    out.classList.remove("stale");
    out.setAttribute("data-effect", rule.effect);
    nEl.textContent = rows.length.toLocaleString("en-US");
    wEl.textContent = (rows.length === 1 ? "action " : "actions ") + VERB[rule.effect];
    mEl.textContent = sum ? money(Math.round(sum)) + " at stake" : "No money moved";
    mEl.classList.toggle("zero", !sum);
    hits.forEach(function (h, i) { h.style.setProperty("--t", (per[i] / peak).toFixed(3)); });
    peakEl.textContent = rows.length ? "Most on " + D.shortDays[peakDay] + ": " + peak : "Nothing in this month matches.";
    rows.sort(function (x, y) { return (y.amount || 0) - (x.amount || 0); });
    list.textContent = "";
    rows.slice(0, 2).forEach(function (a) {
      var li = d.createElement("li");
      [["rt-when", D.shortDays[a.day] + " " + a.clock], ["rt-tool", a.tool], ["rt-amt", a.amount == null ? "" : money(a.amount, true)]]
        .forEach(function (p) {
          var s = d.createElement(p[0] === "rt-tool" ? "code" : "span"); s.className = p[0]; s.textContent = p[1]; li.appendChild(s);
        });
      if (a.request) {
        var q = d.createElement("q"), t = a.request.replace(/\s+/g, " ");
        q.textContent = t.length > 110 ? t.slice(0, 107) + "..." : t; li.appendChild(q);
      }
      list.appendChild(li);
    });
    said.textContent = rows.length + " " + wEl.textContent + (sum ? ", " + mEl.textContent : "");
  }

  ["pointerenter", "focusin", "touchstart"].forEach(function (ev) {
    box.addEventListener(ev, load, { once: true, passive: true });
  });
  input.addEventListener("input", function () {
    clearTimeout(timer);
    if (actions) stale();
    timer = setTimeout(run, still ? 0 : 120);
  });
  chips.forEach(function (b) {
    b.addEventListener("click", function () { input.value = b.getAttribute("data-rule"); run(); });
  });
  box.querySelector("form").addEventListener("submit", function (e) { e.preventDefault(); clearTimeout(timer); run(); });
})();
