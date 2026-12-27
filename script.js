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
      c.style.setProperty("--c", i % 20);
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

    $$(".section h2").forEach(function (heading) {
      heading.classList.add("section-heading");
    });
  }

  /* Coordinated section and work reveals */
  if ("IntersectionObserver" in window) {
    var sectionIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in");
        sectionIO.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    $$(".section-heading, .work").forEach(function (el) { sectionIO.observe(el); });
  } else {
    $$(".section-heading, .work").forEach(function (el) { el.classList.add("in"); });
  }

  /* Lightweight pointer atmosphere */
  if (!reduced) {
    var light = $(".cursor-light");
    var mouseX = window.innerWidth * 0.5;
    var mouseY = window.innerHeight * 0.18;
    var lightX = mouseX;
    var lightY = mouseY;

    window.addEventListener("pointermove", function (e) {
      mouseX = e.clientX;
      mouseY = e.clientY;
      document.documentElement.style.setProperty("--mx", (mouseX / window.innerWidth * 100).toFixed(2) + "%");
      document.documentElement.style.setProperty("--my", (mouseY / window.innerHeight * 100).toFixed(2) + "%");
    }, { passive: true });

    function lightLoop() {
      lightX += (mouseX - lightX) * 0.08;
      lightY += (mouseY - lightY) * 0.08;
      if (light) light.style.transform = "translate3d(" + (lightX - 140) + "px," + (lightY - 140) + "px,0)";
      requestAnimationFrame(lightLoop);
    }
    lightLoop();

    var stream = $("#stream");
    if (stream) {
      stream.addEventListener("pointermove", function (e) {
        var rect = stream.getBoundingClientRect();
        var x = e.clientX - rect.left;
        var y = e.clientY - rect.top;
        stream.style.setProperty("--sx", x + "px");
        stream.style.setProperty("--sy", y + "px");
        if (window.matchMedia("(pointer:fine)").matches) {
          var rx = ((y / rect.height) - 0.5) * -3;
          var ry = ((x / rect.width) - 0.5) * 3;
          stream.style.transform = "perspective(900px) rotateX(" + rx + "deg) rotateY(" + ry + "deg)";
        }
      }, { passive: true });
      stream.addEventListener("pointerleave", function () {
        stream.style.transform = "";
      });
    }

    if (window.matchMedia("(pointer:fine)").matches) {
      $$(".hero-actions .btn, .chip, .copy").forEach(function (el) {
        el.addEventListener("pointermove", function (e) {
          var rect = el.getBoundingClientRect();
          var dx = e.clientX - (rect.left + rect.width / 2);
          var dy = e.clientY - (rect.top + rect.height / 2);
          el.style.transform = "translate3d(" + (dx * 0.12) + "px," + (dy * 0.16) + "px,0)";
        });
        el.addEventListener("pointerleave", function () {
          el.style.transform = "";
        });
      });
    }
  }

  /* Sparse atmospheric particles: no continuous animation when off-screen */
  if (!reduced && window.matchMedia("(prefers-reduced-motion: no-preference)").matches) {
    var canvas = $("#ambientCanvas");
    var ctx = canvas && canvas.getContext ? canvas.getContext("2d") : null;
    var particles = [];
    var canvasVisible = true;
    var frame = 0;

    function sizeCanvas() {
      if (!canvas) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = window.innerWidth + "px";
      canvas.style.height = window.innerHeight + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = window.innerWidth < 640 ? 12 : 24;
      particles = [];
      for (var i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * window.innerWidth,
          y: Math.random() * window.innerHeight,
          r: Math.random() * 1.1 + 0.25,
          vx: (Math.random() - 0.5) * 0.08,
          vy: -(Math.random() * 0.12 + 0.025),
          alpha: Math.random() * 0.22 + 0.05
        });
      }
    }

    function drawParticles() {
      if (!canvasVisible) return;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      particles.forEach(function (p) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -4) { p.y = window.innerHeight + 4; p.x = Math.random() * window.innerWidth; }
        if (p.x < -4) p.x = window.innerWidth + 4;
        if (p.x > window.innerWidth + 4) p.x = -4;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(163,171,196," + p.alpha + ")";
        ctx.fill();
      });
      frame = requestAnimationFrame(drawParticles);
    }

    if (canvas && ctx) {
      sizeCanvas();
      window.addEventListener("resize", sizeCanvas);
      document.addEventListener("visibilitychange", function () {
        canvasVisible = !document.hidden;
        if (canvasVisible) {
          cancelAnimationFrame(frame);
          frame = requestAnimationFrame(drawParticles);
        } else {
          cancelAnimationFrame(frame);
        }
      });
      drawParticles();
    }
  }

  /* Panel borders light up under the pointer */
  $$(".work").forEach(function (w) {
    w.addEventListener("pointermove", function (e) {
      var r = w.getBoundingClientRect();
      w.style.setProperty("--px", (e.clientX - r.left) + "px");
      w.style.setProperty("--py", (e.clientY - r.top) + "px");
    }, { passive: true });
  });
})();
