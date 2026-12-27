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
        var n = grid.querySelectorAll(".on").length;
        timer = setInterval(function () {
          n += Math.sign(generated - n) * Math.min(6, Math.abs(generated - n));
          paint(n);
          if (n === generated) { clearInterval(timer); timer = null; }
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

  /* Cinematic text reveal */
  if (!reduced) {
    var h1 = $(".hero h1");
    if (h1) {
      var text = h1.textContent;
      h1.textContent = "";
      Array.prototype.forEach.call(text, function (ch, i) {
        var span = document.createElement("span");
        span.className = ch === " " ? "split-char split-space" : "split-char";
        span.style.setProperty("--char-index", i);
        span.innerHTML = ch === " " ? "&nbsp;" : ch;
        h1.appendChild(span);
      });
    }

  }

  /* Project rule reveals */
  if ("IntersectionObserver" in window) {
    var sectionIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in");
        sectionIO.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    $$(".work").forEach(function (el) { sectionIO.observe(el); });
  } else {
    $$(".work").forEach(function (el) { el.classList.add("in"); });
  }


  if (!reduced) {
    /* Pinned replay: scrolling steps through the four measured abort points */
    var fig = $("#stream"), pin = window.matchMedia("(min-width: 861px) and (min-height: 760px)");
    if (fig) {
      var track = document.createElement("div"), step = 0;
      track.className = "stream-track";
      fig.parentNode.insertBefore(track, fig);
      track.appendChild(fig);
      window.addEventListener("scroll", function () {
        if (!pin.matches) return;
        var box = track.getBoundingClientRect();
        var p = (80 - box.top) / (box.height - fig.offsetHeight);
        var next = Math.max(0, Math.min(3, Math.floor(p * 4)));
        if (next !== step) { step = next; $$(".chip")[next].click(); }
      }, { passive: true });
    }

    /* Name: letter weight follows the pointer */
    var hero = $(".hero-copy");
    var letters = $$(".split-char");
    if (hero) {
      hero.addEventListener("pointermove", function (e) {
        letters.forEach(function (l) {
          var r = l.getBoundingClientRect();
          var d = Math.abs(e.clientX - r.left - r.width / 2);
          l.style.fontWeight = Math.round(800 - 200 * Math.max(0, 1 - d / 220));
        });
      });
      hero.addEventListener("pointerleave", function () {
        letters.forEach(function (l) { l.style.fontWeight = ""; });
      });
    }

    /* Sections: cut line draws, heading unmasks */
    if ("IntersectionObserver" in window) {
      var cut = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add("in"); cut.unobserve(e.target); }
        });
      }, { rootMargin: "0px 0px -20% 0px" });
      $$(".section").forEach(function (s) { s.classList.add("wait"); cut.observe(s); });
    }
  }
})();

/* 3D morph: the 200 tokens start as a helix of dots (a stream in flight) and settle into the countable grid */
(function () {
  "use strict";
  var grid = document.getElementById("tokenGrid");
  if (!grid || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var cells = Array.prototype.slice.call(grid.children);
  var home = [], W = 0, H = 0, end = 1, turn = 0, queued = false;

  function measure() {
    W = grid.offsetWidth; H = grid.offsetHeight;
    home = cells.map(function (c) { return [c.offsetLeft + c.offsetWidth / 2, c.offsetTop + c.offsetHeight / 2]; });
    end = Math.max(1, grid.getBoundingClientRect().top + window.scrollY - 180);
    queue();
  }
  function draw() {
    queued = false;
    var p = Math.min(1, window.scrollY / end);
    var k = 1 - p * p * (3 - 2 * p);
    var radius = Math.min(100, H * 0.42);
    cells.forEach(function (c, i) {
      if (!k) { c.style.transform = c.style.borderRadius = ""; return; }
      var t = i / (cells.length - 1);
      var a = t * Math.PI * 8 + turn + p * Math.PI * 2;
      var x = (W * (0.06 + 0.88 * t) - home[i][0]) * k;
      var y = (H / 2 + Math.sin(a) * radius - home[i][1]) * k;
      c.style.transform = "translate3d(" + x + "px," + y + "px," + Math.cos(a) * radius * k + "px) rotateX(" + -a * k + "rad)";
      c.style.borderRadius = 50 * k + "%";
    });
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(draw); } }

  grid.parentNode.addEventListener("pointermove", function (e) {
    turn = (e.clientX / window.innerWidth - 0.5) * Math.PI * 2;
    queue();
  }, { passive: true });
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", measure);
  window.addEventListener("load", measure);
  if (document.fonts) document.fonts.ready.then(measure);
  measure();
})();
