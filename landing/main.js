(() => {
  const header = document.querySelector('[data-header]');
  const updateHeader = () => {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 8);
  };
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  const year = document.querySelector('[data-year]');
  if (year) year.textContent = String(new Date().getFullYear());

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
