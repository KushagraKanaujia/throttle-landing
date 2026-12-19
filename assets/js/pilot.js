/* /pilot: one kind of agent at a time. Without this file every example shows. */
(function () {
  "use strict";
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".kit-t [role=tab]"));
  function pick(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    });
    if (focus) tab.focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { pick(t); });
    t.addEventListener("keydown", function (e) {
      var n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (n === undefined) return;
      e.preventDefault(); pick(tabs[(n + tabs.length) % tabs.length], true);
    });
  });
  /* /pilot#orders opens that example, so a link can point at one kind of agent */
  function fromHash() { var t = document.getElementById("t-" + location.hash.slice(1)); if (t) { pick(t); document.getElementById("examples").scrollIntoView(); } return t; }
  if (tabs.length && !fromHash()) pick(tabs[0]);
  addEventListener("hashchange", fromHash);
})();
