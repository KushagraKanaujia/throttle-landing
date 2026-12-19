(function () {
  "use strict";
  /* Light on purpose: one scroll handler that only moves transform and opacity, and nothing runs off screen. */
  var rm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var top = document.querySelector(".top"), tones = [].slice.call(document.querySelectorAll("[data-tone]"));
  var hero = document.querySelector(".hero"), film = hero.querySelector(".film"), copy = hero.querySelector(".copy");
  var raf = 0, pull = document.querySelector(".pull"), pic, cap, head;
  if (pull && !rm && innerWidth > 820 && innerHeight > 560) { pull.classList.add("on"); pic = pull.querySelector(".glass"); cap = pull.querySelector("figcaption"); head = pull.querySelector("h2"); var im = pic.querySelector("img"); (window.requestIdleCallback || setTimeout)(function () { im.decode().catch(function () {}); }); }
  var clamp = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };
  var frame = function () {
    raf = 0; var h = innerHeight, y = scrollY;
    for (var i = 0, dark = false; i < tones.length; i++) { var r = tones[i].getBoundingClientRect(); if (r.top <= 36 && r.bottom > 36) { dark = tones[i].dataset.tone === "dark"; break; } }
    top.classList.toggle("dark", dark); top.classList.toggle("bar", y > h * .6);
    if (rm) return;
    if (y < h * 1.2) { var q = clamp(y / h); film.style.transform = "scale(" + (1 + q * .12).toFixed(4) + ") translate3d(0," + (q * 8).toFixed(2) + "%,0)"; copy.style.opacity = (1 - q * 1.4).toFixed(3); copy.style.transform = "translate3d(0," + (q * -60).toFixed(1) + "px,0)"; }
    if (pic) { var b = pull.getBoundingClientRect(); if (b.top < h && b.bottom > 0) { var t = clamp(-b.top / (b.height - h)), e = clamp((t - .08) / .62); e = e * e * (3 - 2 * e); pic.style.transform = "scale(" + (2.2 - 1.2 * e).toFixed(4) + ")"; cap.style.opacity = clamp((t - .6) / .2).toFixed(3); head.style.opacity = clamp((t - .5) / .2).toFixed(3); } }
  };
  var kick = function () { if (!raf) raf = requestAnimationFrame(frame); };
  addEventListener("scroll", kick, { passive: true }); addEventListener("resize", kick); kick();

  /* The film and the switch run only while you can see them */
  var v = hero.querySelector("video"), svg = document.querySelector(".switch svg");
  if (rm) { v.removeAttribute("autoplay"); v.pause(); if (svg) { svg.pauseAnimations(); svg.setCurrentTime(2.2); } }
  else {
    new IntersectionObserver(function (e) { e[0].isIntersecting ? v.play().catch(function () {}) : v.pause(); }).observe(v);
    if (svg) new IntersectionObserver(function (e) { e[0].isIntersecting ? svg.unpauseAnimations() : svg.pauseAnimations(); }, { rootMargin: "100px" }).observe(svg);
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

  /* Tool call example: every row comes from the recorded run that scripts/build.py embeds. */
  var store = document.getElementById("run-data"), asks = document.getElementById("asks");
  if (store && asks) {
    var run = JSON.parse(store.textContent), side = "candidate", pick = 0, el = function (id) { return document.getElementById(id); };
    var WHY = {
      R01: "In a live app, the subscription ends. The customer asked to keep it, and your logs show a successful call.",
      R06: "The customer asked a question. The model tried to overwrite their address with made-up text.",
      R12: "The model called nothing, so the question never reached the help search.",
      R20: { current: "The customer only asked if they could skip. The current model tried to skip a box.", candidate: "The model called nothing. The current model gets this one wrong too." }
    };
    var show = function (calls) { return calls.length ? calls.map(function (c) { return c.name + "(" + Object.keys(c.arguments).map(function (k) { var v = String(c.arguments[k]); return /_id$/.test(k) ? v : "“" + v + "”"; }).join(", ") + ")"; }).join(" + ") : "no tool"; };
    var rows = run.rows.map(function (row, i) {
      var b = document.createElement("button"); b.type = "button"; b.append(row.ask, document.createElement("span"));
      b.addEventListener("click", function () { pick = i; draw(); }); asks.append(b); return b;
    });
    var tabs = [].slice.call(document.querySelectorAll(".seg button"));
    var draw = function () {
      run.rows.forEach(function (row, i) { var ok = row[side].ok, m = rows[i].lastChild; m.textContent = ok ? "Right" : "Wrong"; m.className = ok ? "" : "miss"; rows[i].setAttribute("aria-pressed", String(i === pick)); });
      tabs.forEach(function (t) { t.setAttribute("aria-pressed", String(t.dataset.side === side)); });
      var row = run.rows[pick], now = row[side], why = WHY[row.id];
      el("score").textContent = run.score[side] + " of " + run.total;
      el("ask").textContent = "“" + row.ask + "”"; el("want").textContent = row.want;
      el("call").className = "call " + (now.ok ? "good" : "bad"); el("call").firstElementChild.textContent = show(now.calls);
      el("why").textContent = now.ok ? "This is the action the customer asked for." : typeof why === "string" ? why : why[side];
    };
    tabs.forEach(function (t) { t.addEventListener("click", function () { side = t.dataset.side; draw(); }); });
    draw();
  }
  var copy = document.getElementById("copy");
  if (copy) copy.addEventListener("click", function () {
    navigator.clipboard.writeText(copy.dataset.copy).then(function () { copy.textContent = "Copied"; }, function () { copy.textContent = "Select it"; });
    setTimeout(function () { copy.textContent = "Copy"; }, 1800);
  });
})();
