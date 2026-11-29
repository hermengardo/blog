const heading = document.querySelector('#article-heading');
const menu = document.querySelector('.site-header');
const context = document.querySelector('.reading-context');

if (heading && menu && context) {
  let observer;
  const observeHeading = () => {
    observer?.disconnect();
    observer = new IntersectionObserver(([entry]) => {
      const compact = !entry.isIntersecting && entry.boundingClientRect.bottom <= menu.getBoundingClientRect().bottom;
      document.body.classList.toggle('reading-active', compact);
      context.setAttribute('aria-hidden', String(!compact));
    }, { rootMargin: `-${menu.offsetHeight}px 0px 0px 0px`, threshold: 0 });
    observer.observe(heading);
  };
  new ResizeObserver(observeHeading).observe(menu);
  observeHeading();
}
