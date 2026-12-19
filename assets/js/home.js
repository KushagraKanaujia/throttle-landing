(function () {
  "use strict";
  /* Light on purpose: one scroll handler that only moves transform and opacity, and nothing runs off screen. */
  var rm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var top = document.querySelector(".top"), tones = [].slice.call(document.querySelectorAll("[data-tone]"));
  var hero = document.querySelector(".hero"), film = hero && hero.querySelector(".film"), words = hero && hero.querySelector(".copy");
  var raf = 0, pull = document.querySelector(".pull"), pic, cap, head;
  if (pull && !rm && innerWidth > 820 && innerHeight > 560) { pull.classList.add("on"); pic = pull.querySelector(".glass"); cap = pull.querySelector("figcaption"); head = pull.querySelector("h2"); var im = pic.querySelector("img"); (window.requestIdleCallback || setTimeout)(function () { im.decode().catch(function () {}); }); }
  var clamp = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };
  var frame = function () {
    raf = 0; var h = innerHeight, y = scrollY;
    for (var i = 0, dark = false; i < tones.length; i++) { var r = tones[i].getBoundingClientRect(); if (r.top <= 36 && r.bottom > 36) { dark = tones[i].dataset.tone === "dark"; break; } }
    top.classList.toggle("dark", dark); top.classList.toggle("bar", y > h * .6);
    if (rm) return;
    if (film && words && y < h * 1.2) { var q = clamp(y / h); film.style.transform = "scale(" + (1 + q * .12).toFixed(4) + ") translate3d(0," + (q * 8).toFixed(2) + "%,0)"; words.style.opacity = (1 - q * 1.4).toFixed(3); words.style.transform = "translate3d(0," + (q * -60).toFixed(1) + "px,0)"; }
    if (pic) { var b = pull.getBoundingClientRect(); if (b.top < h && b.bottom > 0) { var t = clamp(-b.top / (b.height - h)), e = clamp((t - .08) / .62); e = e * e * (3 - 2 * e); pic.style.transform = "scale(" + (2.2 - 1.2 * e).toFixed(4) + ")"; cap.style.opacity = clamp((t - .6) / .2).toFixed(3); head.style.opacity = clamp((t - .5) / .2).toFixed(3); } }
  };
  var kick = function () { if (!raf) raf = requestAnimationFrame(frame); };
  addEventListener("scroll", kick, { passive: true }); addEventListener("resize", kick); kick();

  /* The film runs only while you can see it */
  var v = hero && hero.querySelector("video");
  if (v && rm) { v.removeAttribute("autoplay"); v.pause(); }
  else if (v) {
    new IntersectionObserver(function (e) { e[0].isIntersecting ? v.play().catch(function () {}) : v.pause(); }).observe(v);
  }

  /* Price buttons pick the plan. The form posts to /api/assessment; if that is not set up, it opens a prefilled email so no lead is lost. */
  var form = document.querySelector("[data-assessment]");
  if (form) {
    var out = form.querySelector(".note"), sub = form.querySelector('button[type="submit"]'), TO = "kush@throttle-pro.com";
    var pickPlan = function (p) { var r = form.querySelector('input[name="plan"][value="' + p + '"]'); if (r) r.checked = true; };
    document.querySelectorAll("[data-plan]").forEach(function (a) { a.addEventListener("click", function () { pickPlan(a.dataset.plan); }); });
    var wanted = /[?&]plan=(switch|watch|enterprise)\b/.exec(location.search); if (wanted) pickPlan(wanted[1]);
    var say = function (t, bad) { out.textContent = t; out.className = bad ? "note bad" : "note"; };
    var mailto = function (v) {
      var sel = form.spend, spendTxt = sel.selectedIndex > 0 ? sel.options[sel.selectedIndex].text : "not given";
      var pk = form.querySelector('input[name="plan"]:checked'), planTxt = pk ? pk.parentNode.querySelector("b").textContent : "not chosen";
      var body = "Hi,\n\nI would like to book with Throttle.\n\nPlan: " + planTxt + "\nWork email: " + v.email + "\nCompany: " + (v.company || "not given") + "\nMonthly AI API spend: " + spendTxt + "\n";
      return "mailto:" + TO + "?subject=" + encodeURIComponent("Book a Switch Test") + "&body=" + encodeURIComponent(body);
    };
    var done = function () { form.classList.add("sent"); form.querySelector(".done").focus(); kick(); };
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var m = form.email;
      if (!m.value.trim() || !m.checkValidity()) { say("Please enter a work email, like you@company.com.", true); m.focus(); return; }
      var pk = form.querySelector('input[name="plan"]:checked');
      var v = { plan: pk ? pk.value : "", email: m.value.trim(), company: form.company.value.trim(), spend: form.spend.value, website: form.website.value };
      var fallback = function () { var href = mailto(v); sub.disabled = false; say("Opening your email app with your details filled in. If nothing opens, write to " + TO + "."); location.href = href; };
      sub.disabled = true; say("Sending…");
      fetch(form.getAttribute("action"), { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify(v) })
        .then(function (r) {
          if (r.status === 200) { sub.disabled = false; done(); }
          else if (r.status === 400) return r.json().then(function (j) { sub.disabled = false; say(j && typeof j.error === "string" && j.error ? j.error : "Please check the form and try again.", true); }, function () { sub.disabled = false; say("Please check the form and try again.", true); });
          else fallback();
        }, fallback);
    });
  }

  /* Live example: every value comes from the recorded run that scripts/build.py embeds. */
  var store = document.getElementById("run-data"), panel = document.getElementById("run");
  if (store && panel) {
    var run = JSON.parse(store.textContent), byId = {}, el = function (id) { return document.getElementById(id); };
    run.rows.forEach(function (r) { byId[r.id] = r; });
    var NOTHING = "It called nothing, so the question was never looked up.";
    var WHY = { R01: "The subscription would end. The customer asked to keep it.", R06: "It would replace the customer’s address with made-up text.", R09: NOTHING, R12: NOTHING, R15: NOTHING, R20: "Both models miss this one. An old mistake still blocks." };
    var KEYS = { delivery_id: "Delivery", subscription_id: "Subscription", order_id: "Order", address: "Address", query: "Search", reason: "Reason" };
    var picks = [].slice.call(document.querySelectorAll("#jobs button")), blocks = [].slice.call(panel.querySelectorAll(".blk"));
    var scene = panel.parentNode, play = el("play"), timers = [], auto = !rm, seen = false, now = "R01";
    var field = function (box, f) { return box.querySelector('[data-f="' + f + '"]'); };
    var ticks = run.rows.map(function (r) {
      var b = document.createElement("button"); b.type = "button"; b.className = r.candidate.ok ? "" : "bad";
      b.setAttribute("aria-label", r.id + ", new model " + (r.candidate.ok ? "right" : "wrong")); b.title = r.id;
      b.addEventListener("click", function () { choose(r.id); }); el("ticks").append(b); return b;
    });
    var state = function (text, kind) { el("state").className = "state " + kind; el("state").lastChild.textContent = text; };
    var fill = function (box, side) {
      var call = side.calls[0], key = call && Object.keys(call.arguments)[0], val = key ? String(call.arguments[key]) : "none";
      field(box, "tool").textContent = call ? call.name : "no tool";
      field(box, "key").textContent = key ? KEYS[key] || key : "Arguments";
      field(box, "val").textContent = val; field(box, "val").title = val;
      field(box, "ok").textContent = side.ok ? "Yes" : "No"; field(box, "ok").className = side.ok ? "good" : "bad";
    };
    var show = function (id, animate) {
      timers.forEach(clearTimeout); timers = []; now = id;
      var r = byId[id], ok = r.candidate.ok, name = ok ? (r.current.ok ? "Kept" : "Fix") : r.current.ok ? "Regression" : "Unresolved";
      el("case-id").textContent = id; el("ask").textContent = "“" + r.ask + "”";
      picks.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.case === id)); });
      var list = el("jobs"), on = picks.find(function (b) { return b.dataset.case === id; });
      if (on && list.scrollWidth > list.clientWidth + 4) list.scrollTo({ left: on.offsetLeft - list.offsetLeft - 20, behavior: rm ? "auto" : "smooth" });
      ticks.forEach(function (b, i) { b.setAttribute("aria-pressed", String(run.rows[i].id === id)); });
      var finish = function () { state(ok ? "Passed" : "Blocked", ok ? "good" : ""); el("chip").textContent = name; el("chip").className = "chip " + (ok ? "good" : "bad"); };
      var put = function () { fill(blocks[0], r.current); fill(blocks[1], r.candidate); field(blocks[2], "want").textContent = r.want; el("why").textContent = WHY[id] || "Right action. This request passes."; };
      if (!animate) { put(); blocks.forEach(function (b) { b.classList.remove("wait"); }); finish(); return; }
      state("Replaying", "busy"); el("chip").textContent = "Replaying"; el("chip").className = "chip";
      blocks.forEach(function (b) { b.classList.add("wait"); });
      timers.push(setTimeout(put, 240));
      blocks.forEach(function (b, i) { timers.push(setTimeout(function () { b.classList.remove("wait"); if (i === 2) finish(); }, 320 + i * 620)); });
    };
    var next = 0, wait = function () {
      clearTimeout(next); if (!auto || !seen) return;
      next = setTimeout(function () { var i = picks.findIndex(function (b) { return b.dataset.case === now; }); show(picks[(i + 1) % picks.length].dataset.case, true); wait(); }, 6500);
    };
    var setAuto = function (on) { auto = on; play.classList.toggle("off", !on); play.firstChild.textContent = on ? "Pause the replay" : "Play the replay"; wait(); };
    var choose = function (id) {
      setAuto(false); show(id, !rm); var r = byId[id];
      el("said").textContent = id + ". New model " + (r.candidate.ok ? "right" : "wrong") + ". " + el("ask").textContent;
    };
    picks.forEach(function (b) {
      var ok = byId[b.dataset.case].candidate.ok, m = b.querySelector(".mark"); m.textContent = ok ? "Right" : "Wrong"; m.className = ok ? "mark" : "mark bad";
      b.addEventListener("click", function () { choose(b.dataset.case); });
    });
    play.addEventListener("click", function () { setAuto(!auto); });
    el("score").textContent = run.score.candidate + " of " + run.total; show("R01", false);
    if (!rm) {
      play.hidden = false;
      new IntersectionObserver(function (e) { var was = seen; seen = e[0].isIntersecting; scene.classList.toggle("seen", seen); if (seen && !was && auto) show(now, true); wait(); }, { threshold: .35 }).observe(scene);
    }
  }

  /* Layers: scroll picks the sheet. Phones, short windows and reduced motion get the plain stacked list. */
  var layers = document.querySelector(".layers");
  if (layers) {
    var steps = [].slice.call(layers.querySelectorAll(".step")), big = matchMedia("(min-width: 1080px) and (min-height: 680px)"), at = -1;
    steps.forEach(function (s, i) { s.style.setProperty("--i", i); });
    var pickStep = function (i) {
      if (i === at) return; at = i; layers.style.setProperty("--at", i);
      steps.forEach(function (s, n) { s.classList.toggle("now", n === i); s.classList.toggle("gone", n < i); s.querySelector("button").setAttribute("aria-expanded", String(n === i)); });
    };
    var read = function () {
      if (!layers.classList.contains("on")) return;
      var b = layers.getBoundingClientRect(); pickStep(Math.min(steps.length - 1, Math.floor(clamp(-b.top / (b.height - innerHeight)) * steps.length)));
    };
    var mode = function () {
      var on = big.matches && !rm; layers.classList.toggle("on", on);
      layers.style.setProperty("--z", Math.min(1.24, Math.max(.8, Math.min(innerWidth / 1440, innerHeight / 860))).toFixed(3));
      steps.forEach(function (s) { var b = s.querySelector("button"); b.disabled = !on; if (!on) b.removeAttribute("aria-expanded"); });
      at = -1; read();
    };
    steps.forEach(function (s, i) {
      s.querySelector("button").addEventListener("click", function () {
        var b = layers.getBoundingClientRect(); scrollTo({ top: scrollY + b.top + (b.height - innerHeight) * (i + .5) / steps.length, behavior: "smooth" });
      });
    });
    addEventListener("scroll", read, { passive: true }); addEventListener("resize", mode); mode();
  }
  var copy = document.getElementById("copy");
  if (copy) copy.addEventListener("click", function () {
    navigator.clipboard.writeText(copy.dataset.copy).then(function () { copy.textContent = "Copied"; }, function () { copy.textContent = "Select it"; });
    setTimeout(function () { copy.textContent = "Copy"; }, 1800);
  });
})();
