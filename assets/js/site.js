/* Throttle: shared page behaviour. Every page reads and works without this file. */
(function () {
  "use strict";
  var d = document, w = window;
  var still = w.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, el) { return (el || d).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || d).querySelectorAll(s)); };

  /* current page in the nav */
  var path = location.pathname.replace(/\.html$/, "").replace(/\/index$/, "").replace(/\/$/, "") || "/";
  $$(".links a, .menu nav a").forEach(function (a) {
    var h = a.getAttribute("href");
    if (h.indexOf("#") >= 0) return;
    if (h === path || path.indexOf(h + "/") === 0) a.setAttribute("aria-current", h === path ? "page" : "true");
  });

  /* the menu closes when you pick a link on the same page */
  var menu = $("#menu");
  if (menu && menu.hidePopover) menu.addEventListener("click", function (e) {
    if (e.target.closest("a")) menu.hidePopover();
  });

  /* How it works: the board follows the step you are reading */
  var board = $(".board"), beats = $$(".beat");
  if (board && !still && "IntersectionObserver" in w) {
    var wide = w.matchMedia("(min-width: 961px)");
    var go = function (n) { board.setAttribute("data-step", n); beats.forEach(function (b, i) { b.classList.toggle("now", i === n); }); };
    go(0);
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (wide.matches && e.isIntersecting) go(beats.indexOf(e.target)); });
    }, { rootMargin: "-50% 0px -50% 0px" });
    beats.forEach(function (b) { io.observe(b); });
    /* on a phone the board plays once, when you reach it */
    var once = new IntersectionObserver(function (es) {
      if (wide.matches || !es[0].isIntersecting) return;
      once.disconnect(); [1, 2, 3].forEach(function (n) { setTimeout(function () { go(n); }, n * 900); });
    }, { threshold: .6 });
    once.observe(board);
  }

  /* the chart draws itself the first time you reach it */
  var chart = $(".chart");
  if (chart && !still && "IntersectionObserver" in w) {
    chart.classList.add("wait");
    var drawn = new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) { chart.classList.remove("wait"); drawn.disconnect(); }
    }, { threshold: .35 });
    drawn.observe(chart);
  }

  /* copy buttons */
  $$("[data-copy]").forEach(function (b) {
    var st = $(".copy-state", b), t;
    b.addEventListener("click", function () {
      var text = b.getAttribute("data-copy");
      var done = function () {
        if (!st) return;
        st.textContent = "copied"; clearTimeout(t);
        t = setTimeout(function () { st.textContent = "copy"; }, 1800);
      };
      if (navigator.clipboard && w.isSecureContext) navigator.clipboard.writeText(text).then(done, function () {});
      else { var ta = d.createElement("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0"; d.body.appendChild(ta); ta.select(); try { d.execCommand("copy"); done(); } catch (e) {} d.body.removeChild(ta); }
    });
  });

  /* comparison tabs: one alternative at a time; without JS every panel shows */
  var tabs = $$(".cmp-tabs [role=tab]");
  if (tabs.length) {
    var pick = function (t, focus) {
      tabs.forEach(function (x) {
        var on = x === t;
        x.setAttribute("aria-selected", on ? "true" : "false");
        x.tabIndex = on ? 0 : -1;
        d.getElementById(x.getAttribute("aria-controls")).hidden = !on;
      });
      if (focus) t.focus();
    };
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { pick(t); });
      t.addEventListener("keydown", function (e) {
        var k = e.key, n = null;
        if (k === "ArrowDown" || k === "ArrowRight") n = tabs[(i + 1) % tabs.length];
        else if (k === "ArrowUp" || k === "ArrowLeft") n = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (k === "Home") n = tabs[0];
        else if (k === "End") n = tabs[tabs.length - 1];
        if (n) { e.preventDefault(); pick(n, true); }
      });
    });
    var fromHash = function () { var t = $('[aria-controls="' + location.hash.slice(1).replace(/[^a-z-]/g, "") + '"]'); if (t) { pick(t); $(".cmp-tabs").scrollIntoView({ block: "start" }); } return !!t; };
    if (!fromHash()) pick(tabs[0]);
    w.addEventListener("hashchange", fromHash);
  }

  /* start form: POST /api/assessment, else open a prefilled email so no lead is lost */
  var form = $("[data-assessment]");
  if (form) {
    var msg = $(".form-msg", form), sub = $('button[type="submit"]', form);
    var TO = "kush@throttle-pro.com";
    var say = function (html) { msg.innerHTML = html; };
    var sayText = function (text) { msg.textContent = text; };
    var mailto = function (v) {
      var sel = form.spend;
      var spendTxt = sel && sel.selectedIndex > 0 ? sel.options[sel.selectedIndex].text : "not given";
      var picked = $('input[name="plan"]:checked', form);
      var planTxt = picked ? $$(".pp-b > span", picked.parentNode).map(function (s) { return s.textContent.trim(); }).join(", ") : "not chosen";
      var body = "Hi,\n\nI would like to start with Throttle.\n\nPlan: " + planTxt + "\nWork email: " + v.email +
        "\nCompany: " + (v.company || "not given") + "\nMonthly AI API spend: " + spendTxt + "\n";
      return "mailto:" + TO + "?subject=" + encodeURIComponent("Start with Throttle") + "&body=" + encodeURIComponent(body);
    };
    var wanted = /[?&]plan=(switch|watch|enterprise)\b/.exec(location.search);
    if (wanted) { var r = $('input[name="plan"][value="' + wanted[1] + '"]', form); if (r) r.checked = true; }
    var back = /[?&]assessment=(sent|error)/.exec(location.search);
    if (back) say(back[1] === "sent" ? "Thanks. We got it and will email you soon." : 'That did not go through. Please write to <a href="mailto:' + TO + '">' + TO + "</a>.");
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var pk = $('input[name="plan"]:checked', form);
      var v = { plan: pk ? pk.value : "", email: form.email.value.trim(), company: form.company.value.trim(), spend: form.spend.value, website: form.website.value };
      var fallback = function () {
        var href = mailto(v);
        say('Opening your email app with your details filled in. If nothing opens, <a href="' + href.replace(/&/g, "&amp;").replace(/"/g, "&quot;") + '">click here</a> or write to <a href="mailto:' + TO + '">' + TO + "</a>.");
        sub.disabled = false;
        w.location.href = href;
      };
      sub.disabled = true; say("Sending&hellip;");
      fetch(form.getAttribute("action"), {
        method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify(v)
      }).then(function (r) {
        if (r.status === 200) { form.email.value = ""; sub.disabled = false; say("Thanks. The founder will email you within a day to set you up."); }
        // 400 means the server read the form and found something to fix: show its words, do not open email
        else if (r.status === 400) return r.json().then(function (j) {
          sub.disabled = false;
          sayText(j && typeof j.error === "string" && j.error ? j.error : "Please check the form and try again.");
        }, function () { sub.disabled = false; sayText("Please check the form and try again."); });
        else fallback();
      }, fallback);
    });
  }
})();
