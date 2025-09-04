/* Main JS for interactivity, accessibility, and UI helpers */
(() => {
  "use strict";

  const qs = (sel, scope = document) => scope.querySelector(sel);
  const qsa = (sel, scope = document) => [...scope.querySelectorAll(sel)];
  const trapFocus = (container) => {
    const focusables = qsa(
      'a[href], button, textarea, input, select, [tabindex]:not([tabindex="-1"])',
      container
    ).filter((el) => !el.hasAttribute("disabled"));
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const handle = (e) => {
      if (e.key !== "Tab") return;
      if (e.shiftKey && document.activeElement === first) {
        last.focus();
        e.preventDefault();
      } else if (!e.shiftKey && document.activeElement === last) {
        first.focus();
        e.preventDefault();
      }
    };
    container.addEventListener("keydown", handle);
    return () => container.removeEventListener("keydown", handle);
  };

  // Theme
  const themeToggle = qs("#themeToggle");
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)");
  const storedTheme = localStorage.getItem("theme");
  const setTheme = (mode) => {
    document.body.classList.toggle("theme--dark", mode === "dark");
    document.body.classList.toggle("theme--light", mode !== "dark");
    localStorage.setItem("theme", mode);
  };
  setTheme(storedTheme || (prefersDark.matches ? "dark" : "light"));
  themeToggle?.addEventListener("click", () => {
    const mode = document.body.classList.contains("theme--dark")
      ? "light"
      : "dark";
    setTheme(mode);
  });

  // Sticky header shadow
  const header = qs(".site-header");
  const onScroll = () => {
    header.style.boxShadow =
      window.scrollY > 2 ? "0 4px 16px rgba(0,0,0,.06)" : "none";
  };
  document.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Mobile nav + trap
  const navToggle = qs("#navToggle");
  const menu = qs("#primaryMenu");
  let releaseTrap = null;
  const setMenuState = (open) => {
    navToggle?.setAttribute("aria-expanded", String(open));
    if (open) {
      menu?.classList.add("is-open");
      menu?.setAttribute("aria-expanded", "true");
      menu?.setAttribute("data-focus-trap", "true");
      releaseTrap = trapFocus(menu);
      qs("a,button", menu)?.focus();
    } else {
      menu?.classList.remove("is-open");
      menu?.setAttribute("aria-expanded", "false");
      menu?.setAttribute("data-focus-trap", "false");
      releaseTrap?.();
      navToggle?.focus();
    }
  };
  navToggle?.addEventListener("click", () => {
    const open = navToggle.getAttribute("aria-expanded") === "true";
    setMenuState(!open);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu?.classList.contains("is-open"))
      setMenuState(false);
  });

  // Smooth anchor scroll with offset
  qsa('a[href^="#"]:not([href="#"])').forEach((link) => {
    link.addEventListener("click", (e) => {
      const id = link.getAttribute("href");
      const target = qs(id);
      if (!target) return;
      e.preventDefault();
      const headerOffset = header?.offsetHeight || 0;
      const y =
        target.getBoundingClientRect().top + window.scrollY - headerOffset - 8;
      window.scrollTo({ top: y, behavior: "smooth" });
      history.pushState(null, "", id);
      setMenuState(false);
      target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
      setTimeout(() => target.removeAttribute("tabindex"), 1000);
    });
  });

  // Reveal on view
  const io = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );
  [
    ...document.querySelectorAll(
      "[data-reveal], .card, .project, .skill, .timeline__item, .post"
    ),
  ].forEach((el) => io.observe(el));

  // Testimonials carousel
  const carousel = qs("[data-carousel]");
  if (carousel) {
    const track = qs(".carousel__track", carousel);
    const items = qsa(".testimonial", track);
    const btnPrev = qs("[data-prev]", carousel);
    const btnNext = qs("[data-next]", carousel);
    const btnPause = qs("[data-pause]", carousel);
    let index = 0;
    let playing = true;
    let timer = null;
    const goTo = (i) => {
      index = (i + items.length) % items.length;
      track.style.transform = `translateX(-${index * 100}%)`;
    };
    const play = () => {
      playing = true;
      btnPause?.setAttribute("aria-pressed", "false");
      timer = setInterval(() => goTo(index + 1), 5000);
    };
    const pause = () => {
      playing = false;
      btnPause?.setAttribute("aria-pressed", "true");
      clearInterval(timer);
    };
    btnPrev?.addEventListener("click", () => {
      pause();
      goTo(index - 1);
    });
    btnNext?.addEventListener("click", () => {
      pause();
      goTo(index + 1);
    });
    btnPause?.addEventListener("click", () => (playing ? pause() : play()));
    carousel.addEventListener("mouseenter", pause);
    carousel.addEventListener("mouseleave", play);
    carousel.addEventListener("focusin", pause);
    carousel.addEventListener("focusout", play);
    goTo(0);
    play();
  }

  // Modal
  const modal = qs("#projectModal");
  const modalTitle = qs("#projectModalTitle");
  const modalDesc = qs("#projectModalDesc");
  let lastFocused = null;
  let releaseModalTrap = null;
  const openModal = (title, description) => {
    lastFocused = document.activeElement;
    modalTitle.textContent = title || "Project Details";
    modalDesc.textContent =
      description || "Detailed information about this project.";
    modal.setAttribute("aria-hidden", "false");
    releaseModalTrap = trapFocus(modal);
    qs(".modal__close", modal).focus();
    document.body.style.overflow = "hidden";
  };
  const closeModal = () => {
    modal.setAttribute("aria-hidden", "true");
    releaseModalTrap?.();
    document.body.style.overflow = "";
    lastFocused?.focus();
  };
  document.addEventListener("click", (e) => {
    if (e.target.closest(".project__details")) {
      const card = e.target.closest(".project");
      const title = qs(".project__title", card)?.textContent?.trim();
      const desc = qs(".project__summary", card)?.textContent?.trim();
      openModal(title, desc);
    }
    if (e.target.hasAttribute("data-close")) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal?.getAttribute("aria-hidden") === "false")
      closeModal();
  });

  // Forms
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const setError = (id, msg) => {
    const el = qs(`#error-${id}`);
    if (el) el.textContent = msg || "";
  };
  const contactForm = qs("#contactForm");
  contactForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = qs("#name");
    const email = qs("#email");
    const subject = qs("#subject");
    const message = qs("#message");
    const honey = qs("#company");
    let ok = true;
    if (!name.value.trim()) {
      setError("name", "Please enter your name.");
      ok = false;
    } else setError("name");
    if (!emailRegex.test(email.value)) {
      setError("email", "Enter a valid email.");
      ok = false;
    } else setError("email");
    if (!subject.value.trim()) {
      setError("subject", "Please enter a subject.");
      ok = false;
    } else setError("subject");
    if (!message.value.trim()) {
      setError("message", "Please enter a message.");
      ok = false;
    } else setError("message");
    if (honey.value) ok = false;
    if (!ok) return;
    alert(
      "Thanks! Your message was validated locally. Connect a backend to send emails."
    );
    contactForm.reset();
  });

  const newsletter = qs("#newsletterForm");
  newsletter?.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = qs("#newsletterEmail");
    if (!emailRegex.test(input.value)) {
      input.setCustomValidity("Please enter a valid email");
      input.reportValidity();
      return;
    }
    input.setCustomValidity("");
    alert("Subscribed! (Demo)");
    newsletter.reset();
  });

  // Debounce resize
  const debounce = (fn, wait = 150) => {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(null, args), wait);
    };
  };
  window.addEventListener(
    "resize",
    debounce(() => {}),
    { passive: true }
  );

  // Year
  const yearEl = qs("#year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
