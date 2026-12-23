(function () {
  "use strict";
  var doc = document.documentElement;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var yr = $("#year");
  if (yr) yr.textContent = new Date().getFullYear();

  /* Header state and scroll progress */
  var header = $(".site-header");
  var bar = $(".progress");
  function onScroll() {
    var y = window.scrollY;
    var max = doc.scrollHeight - window.innerHeight;
    if (header) header.classList.toggle("scrolled", y > 8);
    if (bar && max > 0) bar.style.transform = "scaleX(" + Math.min(1, y / max) + ")";
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* Active nav link */
  var links = $$('.site-header li a[href^="#"]');
  var targets = links.map(function (a) { return $(a.getAttribute("href")); });
  if ("IntersectionObserver" in window) {
    var navIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) {
          var on = a.getAttribute("href") === "#" + e.target.id;
          a.classList.toggle("active", on);
          if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    targets.forEach(function (t) { if (t) navIO.observe(t); });

    /* Reveal only the elements that carry data-reveal (ruler, pipeline) */
    var revIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); revIO.unobserve(e.target); }
      });
    }, { threshold: 0.35 });
    $$("[data-reveal]").forEach(function (el) { revIO.observe(el); });
  } else {
    $$("[data-reveal]").forEach(function (el) { el.classList.add("in"); });
  }

  /* StreamGuard replay */
  var TOTAL = 200;
  var SAVED = { 20: 88, 50: 72, 100: 48, 150: 24 };
  var grid = $("#tokenGrid");
  if (grid) {
    var cells = [];
    for (var i = 0; i < TOTAL; i++) {
      var c = document.createElement("span");
      c.className = "token";
      grid.appendChild(c);
      cells.push(c);
    }
    var rGen = $("#rGen"), rPrev = $("#rPrevented"), rPct = $("#rPct"), sum = $("#streamSummary");
    var chips = $$(".chip");
    var timer = null;

    function render(abort, animate) {
      var pct = SAVED[abort];
      var prevented = Math.round(TOTAL * pct / 100);
      var generated = TOTAL - prevented;
      if (timer) { clearInterval(timer); timer = null; }
      function paint(n) { cells.forEach(function (c, i) { c.classList.toggle("on", i < n); }); }
      if (animate && !reduced) {
        var n = 0;
        paint(0);
        var step = Math.max(1, Math.round(generated / 40));
        timer = setInterval(function () {
          n = Math.min(generated, n + step);
          paint(n);
          if (n >= generated) { clearInterval(timer); timer = null; }
        }, 22);
      } else {
        paint(generated);
      }
      rGen.textContent = generated;
      rPrev.textContent = prevented;
      rPct.textContent = pct + "%";
      sum.textContent = "Abort after " + abort + " tokens: " + generated +
        " tokens generated, " + prevented + " never generated, " + pct + " percent saved.";
    }

    chips.forEach(function (b) {
      b.addEventListener("click", function () {
        chips.forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
        render(parseInt(b.getAttribute("data-abort"), 10), true);
      });
    });

    render(20, false);
    var streamEl = $("#stream");
    if ("IntersectionObserver" in window && !reduced) {
      var sIO = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { render(20, true); sIO.disconnect(); }
      }, { threshold: 0.4 });
      sIO.observe(streamEl);
    }
  }

  /* Copy install command */
  $$(".copy").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var src = document.getElementById(btn.getAttribute("data-copy-target"));
      var status = $("#copyStatus");
      var text = src ? src.textContent.trim() : "";
      function ok() {
        btn.textContent = "Copied";
        btn.classList.add("done");
        if (status) status.textContent = "Install command copied";
        setTimeout(function () { btn.textContent = "Copy"; btn.classList.remove("done"); }, 1800);
      }
      function fail() {
        btn.textContent = "Select and copy";
        setTimeout(function () { btn.textContent = "Copy"; }, 2200);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(ok, fail);
      } else { fail(); }
    });
  });
})();
