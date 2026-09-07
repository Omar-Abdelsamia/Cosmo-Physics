(function () {
  "use strict";

  // ============ Background Particles ============
  const canvas = document.getElementById("bg-particles");
  let ctx = null;
  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let running = true;
  let prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const count = prefersReducedMotion ? 40 : 120;
  const speed = 0.6;
  let particles = [];

  function randomParticle() {
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.16,
      vy: Math.random() * 0.18 + 0.04,
      r: Math.random() * 1.4 + 0.3,
      phase: Math.random() * Math.PI * 2
    };
  }

  function syncParticleCount() {
    if (particles.length < count) {
      while (particles.length < count) {
        particles.push(randomParticle());
      }
    } else if (particles.length > count) {
      particles.length = count;
    }
  }

  function resizeCanvas() {
    if (!canvas || !ctx) return;
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    syncParticleCount();
  }

  function draw() {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];

      if (running && !prefersReducedMotion) {
        p.x += p.vx * speed;
        p.y += p.vy * speed;

        if (p.y > height + 4) {
          p.y = -4;
          p.x = Math.random() * width;
        }

        if (p.x > width + 4) {
          p.x = -4;
        } else if (p.x < -4) {
          p.x = width + 4;
        }
      }

      p.phase += 0.045;
      const alpha = 0.15 + (Math.sin(p.phase) + 1) * 0.2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(63, 25, 147, " + alpha.toFixed(3) + ")";
      ctx.fill();
    }

    requestAnimationFrame(draw);
  }

  if (canvas) {
    ctx = canvas.getContext("2d");
    if (ctx) {
      window.addEventListener("resize", resizeCanvas);
      // Pause when tab not visible (saves CPU)
      document.addEventListener("visibilitychange", function () {
        running = !document.hidden;
      });
      resizeCanvas();
      draw();
    }
  }

  // ============ Navigation: scroll-spy ============
  const navLinks = Array.from(document.querySelectorAll(".nav-links a[href^='#']"));
  const sections = navLinks
    .map(function (link) { return link.getAttribute("href"); })
    .filter(Boolean)
    .map(function (id) { return document.querySelector(id); })
    .filter(Boolean);

  if (sections.length && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            navLinks.forEach(function (link) {
              const target = "#" + entry.target.id;
              link.classList.toggle("active", link.getAttribute("href") === target);
            });
          }
        });
      },
      { rootMargin: "-35% 0px -55% 0px", threshold: 0.01 }
    );
    sections.forEach(function (section) { observer.observe(section); });
  }

  // ============ Mobile Menu Toggle ============
  const menuToggle = document.querySelector(".menu-toggle");
  const navLinksEl = document.querySelector(".nav-links");
  if (menuToggle && navLinksEl) {
    menuToggle.addEventListener("click", function () {
      navLinksEl.classList.toggle("open");
    });
    // Close menu when clicking outside
    document.addEventListener("click", function (e) {
      if (!menuToggle.contains(e.target) && !navLinksEl.contains(e.target)) {
        navLinksEl.classList.remove("open");
      }
    });
    // Close on nav click
    navLinksEl.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        navLinksEl.classList.remove("open");
      });
    });
  }

  // ============ Lesson TOC scroll-spy & active highlight ============
  const tocLinks = Array.from(document.querySelectorAll(".lesson-toc a[href^='#']"));
  const tocSections = tocLinks
    .map(function (link) { return link.getAttribute("href"); })
    .filter(Boolean)
    .map(function (id) { return document.querySelector(id); })
    .filter(Boolean);

  if (tocSections.length && "IntersectionObserver" in window) {
    const tocObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            tocLinks.forEach(function (link) {
              const target = "#" + entry.target.id;
              link.classList.toggle("active", link.getAttribute("href") === target);
            });
          }
        });
      },
      { rootMargin: "-20% 0px -70% 0px", threshold: 0.01 }
    );
    tocSections.forEach(function (section) { tocObserver.observe(section); });
  }

  // ============ Smooth scroll for anchor links ============
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener("click", function (e) {
      const href = this.getAttribute("href");
      if (href === "#" || href.length < 2) return;
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        const offset = 80;
        const top = target.getBoundingClientRect().top + window.pageYOffset - offset;
        window.scrollTo({ top: top, behavior: "smooth" });
      }
    });
  });

  // ============ Back to Top button ============
  const backBtn = document.querySelector(".back-to-top");
  if (backBtn) {
    function toggleBackBtn() {
      if (window.pageYOffset > 400) {
        backBtn.classList.add("visible");
      } else {
        backBtn.classList.remove("visible");
      }
    }
    window.addEventListener("scroll", toggleBackBtn, { passive: true });
    backBtn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    toggleBackBtn();
  }

  // ============ Fade-up animation on scroll ============
  if ("IntersectionObserver" in window) {
    const fadeEls = document.querySelectorAll(".track-card, .book-card, .source-card, .timeline-item, .resources-grid article");
    const fadeObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry, idx) {
          if (entry.isIntersecting) {
            setTimeout(function () {
              entry.target.classList.add("fade-up");
              entry.target.style.opacity = "1";
            }, (idx % 6) * 60);
            fadeObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -50px 0px" }
    );
    fadeEls.forEach(function (el) {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.5s ease, transform 0.5s ease";
      fadeObserver.observe(el);
    });
  }

  // ============ Dark Mode Toggle (default: dark) ============
  const themeToggle = document.querySelector(".theme-toggle");
  // Default to dark mode unless user has explicitly chosen light
  const savedTheme = localStorage.getItem("cosmophysics-theme");
  if (savedTheme === "light") {
    // user prefers light
    if (themeToggle) themeToggle.textContent = "🌙";
  } else {
    // default: dark mode
    document.body.classList.add("dark");
    if (themeToggle) themeToggle.textContent = "☀";
  }
  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      document.body.classList.toggle("dark");
      const isDark = document.body.classList.contains("dark");
      themeToggle.textContent = isDark ? "☀" : "🌙";
      localStorage.setItem("cosmophysics-theme", isDark ? "dark" : "light");
    });
  }

})();

