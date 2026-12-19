/* Throttle: booking panel. Booking links open Google's calendar beside the page. Without this file they open it in a new tab. */
(function () {
  "use strict";
  var d = document, SEL = 'a[href^="https://calendar.google.com/calendar/appointments/"]';
  if (!d.querySelector(SEL) || !window.HTMLDialogElement || !HTMLDialogElement.prototype.showModal) return;
  var box, frame, warm;

  function build(href) {
    box = d.createElement("dialog");
    box.className = "book-d"; box.setAttribute("aria-labelledby", "book-h");
    box.innerHTML =
      '<div class="book-a"><h2 id="book-h">Pick a time with Kush.</h2>' +
      '<p class="book-m">30 minutes on Google Meet</p>' +
      '<ul><li>Bring one agent and five requests it must get right.</li>' +
      '<li>We run both models with you and show you every action that changes.</li>' +
      '<li>Made-up requests are fine. Please don\u2019t send us keys or customer data.</li></ul>' +
      '<p class="book-f">Rather write? <a href="mailto:kush@throttle-pro.com">kush@throttle-pro.com</a></p></div>' +
      '<div class="book-c"><p class="book-w" role="status">Loading open times</p><iframe title="Pick a time on Google Calendar"></iframe>' +
      '<p class="book-o">Calendar not showing? <a target="_blank" rel="noopener">Open it in a new tab</a></p></div>' +
      '<button type="button" class="book-x" aria-label="Close" autofocus><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>';
    frame = box.querySelector("iframe");
    box.querySelector(".book-o a").href = href;
    frame.addEventListener("load", function () { if (frame.src) { box.classList.add("ready"); box.querySelector(".book-w").textContent = ""; } });
    box.querySelector(".book-x").addEventListener("click", function () { box.close(); });
    box.addEventListener("click", function (e) { if (e.target === box) box.close(); });
    box.addEventListener("close", function () { d.documentElement.classList.remove("book-open"); });
    d.body.appendChild(box);
    frame.src = href + "?gv=true";
  }

  /* connect early, but ask Google for nothing until someone heads for the button */
  function ready(e) {
    if (warm || !e.target.closest || !e.target.closest(SEL)) return;
    var l = warm = d.createElement("link"); l.rel = "preconnect"; l.href = "https://calendar.google.com"; d.head.appendChild(l);
  }
  d.addEventListener("pointerover", ready, { passive: true }); d.addEventListener("focusin", ready);

  d.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest(SEL);
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (box && box.contains(a))) return;
    e.preventDefault();
    if (!box) build(a.href);
    d.documentElement.classList.add("book-open");
    box.showModal();
  });
})();
