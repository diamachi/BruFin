(() => {
  const root = document.documentElement;
  const themeToggle = document.getElementById('theme-toggle');
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const themeStorageKey = 'brufin_landing_theme';

  const applyTheme = (dark, persist) => {
    root.classList.toggle('dark', dark);
    if (persist) {
      try {
        localStorage.setItem(themeStorageKey, dark ? 'dark' : 'light');
      } catch (error) {
        // Theme still applies for this page view when storage is unavailable.
      }
    }
    if (themeToggle) {
      themeToggle.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
      themeToggle.setAttribute('title', dark ? 'Switch to light mode' : 'Switch to dark mode');
      themeToggle.setAttribute('aria-pressed', dark ? 'true' : 'false');
    }
    if (themeMeta) themeMeta.setAttribute('content', dark ? '#121416' : '#F7F6F3');
    document.querySelectorAll('img[data-dark-src]').forEach((img) => {
      const nextSrc = dark ? img.getAttribute('data-dark-src') : img.getAttribute('data-light-src');
      if (nextSrc) img.setAttribute('src', nextSrc);
    });
  };

  applyTheme(root.classList.contains('dark'), false);
  themeToggle?.addEventListener('click', () => {
    applyTheme(!root.classList.contains('dark'), true);
  });

  const header = document.querySelector('[data-header]');
  const updateHeader = () => {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 8);
  };
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  const year = document.querySelector('[data-year]');
  if (year) year.textContent = String(new Date().getFullYear());

  // Mobile navigation drawer
  const navToggle = document.getElementById('nav-toggle');
  const mobileNav = document.getElementById('mobile-nav');
  const setNavOpen = (open) => {
    if (!navToggle || !mobileNav) return;
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    navToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    mobileNav.hidden = !open;
    mobileNav.dataset.open = open ? 'true' : 'false';
  };
  navToggle?.addEventListener('click', () => {
    setNavOpen(navToggle.getAttribute('aria-expanded') !== 'true');
  });
  mobileNav?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setNavOpen(false));
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && navToggle?.getAttribute('aria-expanded') === 'true') {
      setNavOpen(false);
      navToggle.focus();
    }
  });
  document.addEventListener('pointerdown', (event) => {
    if (navToggle?.getAttribute('aria-expanded') !== 'true') return;
    const target = event.target;
    if (target instanceof Node && !mobileNav?.contains(target) && !navToggle.contains(target)) {
      setNavOpen(false);
    }
  });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 960) setNavOpen(false);
  });

  // Screenshot gallery tabs
  const image = document.getElementById('showcase-image');
  const tabs = Array.from(document.querySelectorAll('.showcase-tab'));
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      if (!image) return;
      tabs.forEach((item) => {
        const active = item === tab;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      const src = tab.getAttribute('data-src');
      const alt = tab.getAttribute('data-alt');
      if (src) image.setAttribute('src', src);
      if (alt) image.setAttribute('alt', alt);
    });
  });

  // Reveal on scroll
  const revealItems = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    revealItems.forEach((item) => item.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -30px 0px' },
  );
  revealItems.forEach((item) => observer.observe(item));
})();
