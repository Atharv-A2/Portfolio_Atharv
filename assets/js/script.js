/* ========== FX MODE ========== */
const FX = {
  mode: "full",
  viewportTier: "desktop",
  matrix: true,
  particles: true,
  particleCount: 40,
  matrixFps: 18,
  linkRadius: 120,
  particleLinks: true,
  pageVisible: true,
  reducedMotion: false,
};

const TIER_FX = {
  desktop: { matrix: true, particles: true, particleCount: 40, matrixFps: 18, particleLinks: true },
  laptop: { matrix: true, particles: true, particleCount: 30, matrixFps: 16, particleLinks: true },
  tablet: { matrix: true, particles: true, particleCount: 18, matrixFps: 15, particleLinks: true },
  mobile: { matrix: true, particles: true, particleCount: 12, matrixFps: 12, particleLinks: false },
  compact: { matrix: true, particles: true, particleCount: 8, matrixFps: 12, particleLinks: false },
};

const canvasRuntimes = {
  matrix: null,
  particles: null,
};

function detectViewportTier() {
  const width = window.innerWidth;
  if (width >= 1200) return "desktop";
  if (width >= 992) return "laptop";
  if (width >= 768) return "tablet";
  if (width > 420) return "mobile";
  return "compact";
}

function applyViewportTier(tier) {
  FX.viewportTier = tier;
  document.body.classList.remove("vp-desktop", "vp-laptop", "vp-tablet", "vp-mobile", "vp-compact");
  document.body.classList.add(`vp-${tier}`);
}

function detectFxMode() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return "minimal";
  const tier = FX.viewportTier || detectViewportTier();
  return tier === "desktop" ? "full" : "lite";
}

function applyTierSettings(tier) {
  const settings = TIER_FX[tier] || TIER_FX.desktop;
  FX.matrix = settings.matrix;
  FX.particles = settings.particles;
  FX.particleCount = settings.particleCount;
  FX.matrixFps = settings.matrixFps;
  FX.particleLinks = settings.particleLinks;
}

function applyFxMode(mode) {
  FX.mode = mode;
  FX.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tier = FX.viewportTier || detectViewportTier();

  if (mode === "minimal") {
    FX.matrix = false;
    FX.particles = false;
    FX.particleCount = 0;
    FX.matrixFps = 0;
    FX.particleLinks = false;
  } else {
    applyTierSettings(tier);
  }

  document.body.classList.remove("fx-full", "fx-lite", "fx-minimal");
  document.body.classList.add(`fx-${mode}`);

  canvasRuntimes.matrix?.syncMode();
  canvasRuntimes.particles?.syncMode();
}

function syncResponsiveState() {
  applyViewportTier(detectViewportTier());
  applyFxMode(detectFxMode());
}

function setupFxLifecycle() {
  syncResponsiveState();

  window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", () => {
    syncResponsiveState();
  });

  document.addEventListener("visibilitychange", () => {
    FX.pageVisible = !document.hidden;
    if (FX.pageVisible) {
      canvasRuntimes.matrix?.start();
      canvasRuntimes.particles?.start();
    } else {
      canvasRuntimes.matrix?.stop();
      canvasRuntimes.particles?.stop();
    }
  });

  let resizeTimer;
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => syncResponsiveState(), 200);
  });
}

function shouldReduceMotion() {
  return FX.reducedMotion || FX.mode === "minimal";
}

document.addEventListener("DOMContentLoaded", () => {
  setupFxLifecycle();
  canvasRuntimes.matrix = setupMatrixCanvas();
  canvasRuntimes.particles = setupParticlesCanvas();
  setupSidebar();
  setupTyping();
  setupEditorTabs();
  setupNavigation();
  setupRevealAnimations();
  setupCounters();
  setupProjectFilters();
  setupGallery();
  setupCursor();
  setupContactForm();
});

function setupTyping() {
  const items = [
    { selector: "#typing-name", text: "Atharv Agrawal" },
    { selector: "#typing-role", text: "Associate Software Engineer @ Incture" },
    { selector: "#typing-passion", text: "Blending technology and art" },
    { selector: "#typing-about", text: document.getElementById("typing-about")?.dataset.text ?? "" },
  ];

  if (shouldReduceMotion()) {
    items.forEach((item) => {
      const element = document.querySelector(item.selector);
      if (element) element.textContent = item.text;
    });
    return;
  }

  let delay = 300;
  items.forEach((item) => {
    const element = document.querySelector(item.selector);
    if (!element) return;

    window.setTimeout(() => typeText(element, item.text), delay);
    delay += item.text.length * 55 + 450;
  });
}

function typeText(element, text, index = 0) {
  if (index > text.length) return;

  element.textContent = text.slice(0, index);
  window.setTimeout(() => typeText(element, text, index + 1), 55);
}

function setupEditorTabs() {
  const tabs = document.querySelectorAll(".editor-tabs .tab");
  const lineNumbers = document.querySelector("#about-lines");

  const showPanel = (activeTab) => {
    tabs.forEach((tab) => {
      const isActive = tab === activeTab;
      const panel = document.getElementById(tab.dataset.panel);
      tab.classList.toggle("active", isActive);
      tab.setAttribute("aria-pressed", String(isActive));
      if (!panel) return;

      panel.hidden = !isActive;
      if (isActive && lineNumbers) {
        const lineCount = panel.textContent.split("\n").length;
        lineNumbers.textContent = Array.from({ length: lineCount }, (_, index) => index + 1).join("\n");
      }
    });
  };

  tabs.forEach((tab) => tab.addEventListener("click", () => showPanel(tab)));
  if (tabs.length) showPanel(tabs[0]);
}

function setupGallery() {
  const gallery = document.getElementById("gallery");
  const track = document.getElementById("gallery-track");
  const progress = document.getElementById("gallery-progress");
  const lightbox = document.getElementById("lightbox");
  if (!gallery || !track || !progress || !lightbox) return;

  const slides = Array.from(track.querySelectorAll(".gallery-slide"));
  const openers = slides.map((slide) => slide.querySelector(".gallery-open"));
  const fullImage = document.getElementById("lightbox-image");
  const caption = document.getElementById("lightbox-caption");
  const visibleDepth = 3; // the outermost pair is transparent, so photos load before they appear
  let current = 0;

  if (slides.length < 2) {
    [progress, document.getElementById("lightbox-prev"), document.getElementById("lightbox-next")].forEach(
      (element) => {
        element.hidden = true;
      },
    );
  }

  // Place every photo by its distance from the current one, going the short way round the loop.
  const show = (index) => {
    const total = slides.length;
    const focusWasInside = track.contains(document.activeElement);
    current = (index + total) % total;

    slides.forEach((slide, position) => {
      let offset = (position - current + total) % total;
      if (offset > total / 2) offset -= total;
      const depth = Math.abs(offset);
      slide.style.setProperty("--offset", offset);
      slide.style.setProperty("--depth", depth);
      slide.hidden = depth > visibleDepth;
      slide.classList.toggle("active", depth === 0);
      openers[position].tabIndex = depth === 0 ? 0 : -1;
    });

    if (focusWasInside) openers[current].focus({ preventScroll: true });

    // Give the new photo its full time on screen. Rewind only to the start of this round:
    // going back to an earlier round would fire animationiteration again and skip a photo.
    progress.getAnimations().forEach((animation) => {
      const { currentIteration, duration } = animation.effect.getComputedTiming();
      animation.currentTime = (currentIteration ?? 0) * duration;
    });
  };

  const showFull = (index) => {
    show(index);
    const shown = current;
    const image = openers[shown].querySelector("img");
    fullImage.src = image.src;
    if (image.dataset.full) {
      // Show the small copy at once, then swap in the sharp one when it arrives.
      const large = new Image();
      large.addEventListener("load", () => {
        if (current === shown) fullImage.src = large.src;
      });
      large.src = image.dataset.full;
    }
    fullImage.alt = image.alt;
    caption.textContent = slides[shown].querySelector(".gallery-caption")?.textContent ?? "";
  };

  // Arrow keys and swipes work on both the carousel and the full-screen viewer.
  const addGestures = (element, move) => {
    let startX = null;
    let swiped = false;

    element.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      move(current + (event.key === "ArrowRight" ? 1 : -1));
    });
    element.addEventListener("dragstart", (event) => event.preventDefault());
    element.addEventListener("pointerdown", (event) => {
      startX = event.clientX;
      swiped = false;
    });
    window.addEventListener("pointercancel", () => {
      startX = null;
    });
    window.addEventListener("pointerup", (event) => {
      if (startX === null) return;
      const distance = event.clientX - startX;
      startX = null;
      if (Math.abs(distance) < 40) return;
      swiped = true;
      move(current + (distance < 0 ? 1 : -1));
    });
    // A swipe must not also count as a click on the photo underneath.
    element.addEventListener(
      "click",
      (event) => {
        if (!swiped) return;
        swiped = false;
        event.stopPropagation();
      },
      true,
    );
  };

  addGestures(track, show);
  addGestures(lightbox, showFull);

  openers.forEach((opener, index) => {
    const image = opener.querySelector("img");
    slides[index].style.setProperty("--ratio", image.getAttribute("width") / image.getAttribute("height"));
    opener.addEventListener("click", () => {
      if (index !== current) {
        show(index);
        return;
      }
      showFull(index);
      lightbox.showModal();
      gallery.classList.add("viewing");
    });
  });

  document.getElementById("lightbox-prev").addEventListener("click", () => showFull(current - 1));
  document.getElementById("lightbox-next").addEventListener("click", () => showFull(current + 1));
  document.getElementById("lightbox-close").addEventListener("click", () => lightbox.close());
  lightbox.addEventListener("close", () => gallery.classList.remove("viewing"));

  // A click on the dark area around the photo closes the viewer.
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) lightbox.close();
  });

  // The progress line is the timer: each time it fills up, the next photo comes in.
  // CSS pauses it on hover, on keyboard focus, off screen and while the viewer is open.
  progress.addEventListener("animationiteration", () => show(current + 1));
  new IntersectionObserver(([entry]) => gallery.classList.toggle("in-view", entry.isIntersecting), {
    threshold: 0.3,
  }).observe(gallery);

  show(0);
}

function setupProjectFilters() {
  const buttons = document.querySelectorAll(".filter-btn");
  const cards = document.querySelectorAll(".project-card");

  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      buttons.forEach((other) => {
        other.classList.toggle("active", other === button);
        other.setAttribute("aria-pressed", String(other === button));
      });
      cards.forEach((card) => {
        card.hidden = button.dataset.filter !== "all" && card.dataset.category !== button.dataset.filter;
      });
    });
  });
}

function setupMatrixCanvas() {
  const canvas = document.querySelector("#matrix-canvas");
  if (!(canvas instanceof HTMLCanvasElement)) return null;

  const context = canvas.getContext("2d");
  if (!context) return null;

  const characters = "01ABCDEFGHIJKLMNOPQRSTUVWXYZ$#@";
  const fontSize = 14;
  let columns = 0;
  let drops = [];
  let animationId = null;
  let lastFrame = 0;

  const resize = () => {
    // A phone address bar sliding in or out only changes the height a little.
    // Resizing clears the canvas, so skip it and keep the letters falling.
    if (columns && canvas.width === window.innerWidth && Math.abs(canvas.height - window.innerHeight) < 150) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    columns = Math.floor(canvas.width / fontSize);
    drops = Array.from({ length: columns }, () => Math.random() * canvas.height);
  };

  const draw = () => {
    context.fillStyle = "rgba(10, 10, 10, 0.08)";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = document.documentElement.dataset.theme === "ubuntu" ? "#e95420" : "#00ff41";
    context.font = `${fontSize}px Fira Code, monospace`;

    drops.forEach((drop, index) => {
      const character = characters[Math.floor(Math.random() * characters.length)];
      context.fillText(character, index * fontSize, drop * fontSize);

      if (drop * fontSize > canvas.height && Math.random() > 0.975) {
        drops[index] = 0;
      } else {
        drops[index] += 1;
      }
    });
  };

  const loop = (timestamp) => {
    if (!FX.matrix || !FX.pageVisible) {
      animationId = null;
      return;
    }

    const frameInterval = FX.matrixFps > 0 ? 1000 / FX.matrixFps : Infinity;
    if (timestamp - lastFrame >= frameInterval) {
      lastFrame = timestamp;
      draw();
    }

    animationId = window.requestAnimationFrame(loop);
  };

  const start = () => {
    if (!FX.matrix || !FX.pageVisible || animationId !== null) return;
    lastFrame = 0;
    animationId = window.requestAnimationFrame(loop);
  };

  const stop = () => {
    if (animationId !== null) {
      window.cancelAnimationFrame(animationId);
      animationId = null;
    }
  };

  const syncMode = () => {
    stop();
    if (FX.matrix) start();
  };

  resize();
  window.addEventListener("resize", resize);
  start();

  return { start, stop, syncMode };
}

function setupParticlesCanvas() {
  const canvas = document.querySelector("#particles-canvas");
  if (!(canvas instanceof HTMLCanvasElement)) return null;

  const context = canvas.getContext("2d");
  if (!context) return null;

  let particles = [];
  let animationId = null;
  let mouseX = 0;
  let mouseY = 0;
  let mouseKnown = false;
  const mouseRadius = 150;

  window.addEventListener(
    "mousemove",
    (event) => {
      mouseX = event.clientX;
      mouseY = event.clientY;
      mouseKnown = true;
    },
    { passive: true },
  );

  const resize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const count = FX.particleCount;

    particles = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.6,
      vy: (Math.random() - 0.5) * 0.6,
      radius: Math.random() * 2 + 1,
    }));
  };

  const drawLinks = () => {
    if (!mouseKnown || !FX.particleLinks) return;

    const nearMouse = particles.filter(
      (particle) => Math.hypot(particle.x - mouseX, particle.y - mouseY) < mouseRadius,
    );

    for (let index = 0; index < nearMouse.length; index += 1) {
      for (let nextIndex = index + 1; nextIndex < nearMouse.length; nextIndex += 1) {
        const a = nearMouse[index];
        const b = nearMouse[nextIndex];
        const distance = Math.hypot(a.x - b.x, a.y - b.y);

        if (distance < FX.linkRadius) {
          context.beginPath();
          context.moveTo(a.x, a.y);
          context.lineTo(b.x, b.y);
          context.strokeStyle = `rgba(0, 212, 255, ${1 - distance / FX.linkRadius})`;
          context.lineWidth = 0.5;
          context.stroke();
        }
      }
    }
  };

  const draw = () => {
    if (!FX.particles || !FX.pageVisible) {
      animationId = null;
      return;
    }

    context.clearRect(0, 0, canvas.width, canvas.height);

    particles.forEach((particle) => {
      particle.x += particle.vx;
      particle.y += particle.vy;

      if (particle.x < 0 || particle.x > canvas.width) particle.vx *= -1;
      if (particle.y < 0 || particle.y > canvas.height) particle.vy *= -1;

      context.beginPath();
      context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
      context.fillStyle = "rgba(0, 212, 255, 0.55)";
      context.fill();
    });

    drawLinks();
    animationId = window.requestAnimationFrame(draw);
  };

  const start = () => {
    if (!FX.particles || !FX.pageVisible || animationId !== null) return;
    animationId = window.requestAnimationFrame(draw);
  };

  const stop = () => {
    if (animationId !== null) {
      window.cancelAnimationFrame(animationId);
      animationId = null;
    }
  };

  const syncMode = () => {
    stop();
    resize();
    if (FX.particles) start();
  };

  resize();
  window.addEventListener("resize", resize);
  start();

  return { start, stop, syncMode };
}

function setupSidebar() {
  const sidebar = document.getElementById("sidebar");
  const toggle = document.getElementById("sidebar-toggle");
  const overlay = document.getElementById("sidebar-overlay");
  if (!sidebar || !toggle || !overlay) return;

  const isDrawerMode = () => {
    const tier = FX.viewportTier || detectViewportTier();
    return tier === "mobile" || tier === "compact";
  };

  const closeSidebar = () => {
    document.body.classList.remove("sidebar-open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Open navigation menu");
    overlay.setAttribute("aria-hidden", "true");
  };

  const openSidebar = () => {
    if (!isDrawerMode()) return;
    sidebar.scrollTop = 0;
    const nav = sidebar.querySelector(".sidebar-nav");
    if (nav) nav.scrollTop = 0;
    document.body.classList.add("sidebar-open");
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", "Close navigation menu");
    overlay.setAttribute("aria-hidden", "false");
  };

  toggle.addEventListener("click", () => {
    if (document.body.classList.contains("sidebar-open")) {
      closeSidebar();
    } else {
      openSidebar();
    }
  });

  overlay.addEventListener("click", closeSidebar);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeSidebar();
  });

  window.addEventListener("resize", () => {
    if (!isDrawerMode()) closeSidebar();
  });
}

function setupNavigation() {
  const links = Array.from(document.querySelectorAll(".sidebar-link"));
  const toggle = document.getElementById("sidebar-toggle");
  const overlay = document.getElementById("sidebar-overlay");
  const sectionIds = ["hero", "about", "skills", "resume", "projects", "photography", "contact"];
  const sections = sectionIds
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  const closeSidebar = () => {
    document.body.classList.remove("sidebar-open");
    if (toggle) {
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Open navigation menu");
    }
    if (overlay) overlay.setAttribute("aria-hidden", "true");
  };

  links.forEach((link) => {
    link.addEventListener("click", (event) => {
      const target = document.querySelector(link.getAttribute("href") || "");
      if (!target) return;

      event.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      closeSidebar();
    });
  });

  const updateActiveLink = () => {
    let current = null;

    for (let index = sections.length - 1; index >= 0; index -= 1) {
      if (sections[index].getBoundingClientRect().top <= 120) {
        current = sections[index];
        break;
      }
    }

    if (!current) return;

    links.forEach((link) => {
      link.classList.toggle("active", link.getAttribute("href") === `#${current.id}`);
    });
  };

  updateActiveLink();
  window.addEventListener("scroll", updateActiveLink, { passive: true });
}

function setupRevealAnimations() {
  const elements = document.querySelectorAll(
    ".section-header, .terminal-window, .about-stats, .about-bio, .service-card, .skill-category, .timeline-item, .project-card, .gallery, .contact-terminal, .contact-info",
  );

  elements.forEach((element) => element.classList.add("reveal"));

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 },
  );

  elements.forEach((element) => observer.observe(element));
}

function setupCounters() {
  const counters = document.querySelectorAll(".stat-number");

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;

        const element = entry.target;
        const target = Number(element.getAttribute("data-target") || "0");
        animateCounter(element, target);
        observer.unobserve(element);
      });
    },
    { threshold: 0.6 },
  );

  counters.forEach((counter) => observer.observe(counter));
}

function animateCounter(element, target) {
  const suffix = element.dataset.suffix || "";

  if (shouldReduceMotion()) {
    element.textContent = `${target}${suffix}`;
    return;
  }

  let current = 0;
  const step = Math.max(1, Math.ceil(target / 80));

  const tick = () => {
    current = Math.min(target, current + step);
    element.textContent = `${current}${suffix}`;

    if (current < target) {
      window.requestAnimationFrame(tick);
    }
  };

  tick();
}

function setupCursor() {
  const cursor = document.querySelector(".custom-cursor");
  const follower = document.querySelector(".cursor-follower");
  if (!cursor || !follower) return;

  window.addEventListener("mousemove", (event) => {
    cursor.style.transform = `translate(${event.clientX - 6}px, ${event.clientY - 6}px)`;
    follower.style.transform = `translate(${event.clientX - 15}px, ${event.clientY - 15}px)`;
  });
}

function setupContactForm() {
  const form = document.querySelector("#contact-form");
  const response = document.querySelector("#form-response");
  if (!(form instanceof HTMLFormElement) || !response) return;

  const button = form.querySelector(".submit-btn");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    button.disabled = true;
    showFormResponse(response, "Sending...");

    try {
      const result = await fetch(form.action, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" },
      });

      if (result.ok) {
        form.reset();
        showFormResponse(response, "Message sent. Thanks for reaching out!");
      } else if (result.status === 403) {
        // Formspree wants its own captcha page: submit the classic way, as the old site did.
        form.submit();
      } else {
        showFormResponse(response, "That didn't go through. Please email atharv1901@gmail.com instead.", true);
      }
    } catch {
      showFormResponse(response, "Couldn't reach the server. Check your connection and try again.", true);
    } finally {
      button.disabled = false;
    }
  });
}

function showFormResponse(element, message, isError = false) {
  element.textContent = message;
  element.classList.add("show");
  element.classList.toggle("error", isError);
}
