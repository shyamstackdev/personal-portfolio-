let scrollRevealObserver;

function observeScrollReveal(root = document) {
  const targets = [];
  if (root.nodeType === 1 && root.matches('[data-scroll-reveal]')) targets.push(root);
  targets.push(...root.querySelectorAll('[data-scroll-reveal]'));

  targets.forEach(target => {
    if (target.dataset.revealBound) return;
    target.dataset.revealBound = 'true';

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      target.classList.add('is-visible');
      return;
    }

    target.classList.add('reveal-pending');
    scrollRevealObserver ||= new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        scrollRevealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -32px 0px' });

    scrollRevealObserver.observe(target);
  });
}

window.observeScrollReveal = observeScrollReveal;

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('main > section, main > header').forEach(section => {
    section.setAttribute('data-scroll-reveal', '');
  });
  observeScrollReveal();
});