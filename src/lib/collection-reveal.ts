/** Progressive enhancement: no classes or styles hide content while it waits. */
export function observeCollectionReveal(root: HTMLElement, seen: Set<string>): () => void {
  const items = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal-key]'));
  const animations = new Set<Animation>();
  const markSeen = (item: HTMLElement) => {
    if (item.dataset.revealKey) seen.add(item.dataset.revealKey);
  };
  const cancelAnimations = () => {
    animations.forEach(animation => animation.cancel());
    animations.clear();
  };
  if (typeof window.matchMedia !== 'function') return () => {};
  let motion: MediaQueryList;
  try {
    motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  } catch {
    return () => {};
  }
  if (motion.matches || !window.IntersectionObserver || typeof motion.addEventListener !== 'function') {
    items.forEach(markSeen);
    return () => {};
  }

  const play = (element: HTMLElement, frames: Keyframe[], duration = 500) => {
    if (typeof element.animate !== 'function') return;
    // If the browser rejects an effect, its default visible styling remains intact.
    try {
      const animation = element.animate(frames, {
        duration,
        easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
      });
      animations.add(animation);
      void animation.finished.then(
        () => animations.delete(animation),
        () => animations.delete(animation),
      );
    } catch { /* Animation support is optional; never hide the element. */ }
  };

  let observer: IntersectionObserver;
  try {
    observer = new window.IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const item = entry.target as HTMLElement;
        observer.unobserve(item);
        const key = item.dataset.revealKey;
        if (!key || seen.has(key)) return;
        markSeen(item);
        // Keyboard users should never focus a temporarily transparent control.
        if (motion.matches || item.contains(document.activeElement)) return;
        const isPractice = key === 'practice';
        play(item, [
          { opacity: 0, transform: `translateY(${isPractice ? 20 : 12}px)` },
          { opacity: 1, transform: 'translateY(0)' },
        ], isPractice ? 650 : 500);
        const cat = item.querySelector<HTMLElement>('.practice-cat');
        if (cat) play(cat, [
          { transform: 'translateY(12px)' },
          { transform: 'translateY(0)' },
        ], 650);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -12px 0px' });
  } catch {
    return () => {};
  }

  const onMotionChange = () => {
    if (!motion.matches) return;
    observer.disconnect();
    items.forEach(markSeen);
    cancelAnimations();
  };
  motion.addEventListener('change', onMotionChange);
  items.forEach(item => {
    if (!seen.has(item.dataset.revealKey ?? '')) observer.observe(item);
  });
  return () => {
    observer.disconnect();
    motion.removeEventListener('change', onMotionChange);
    cancelAnimations();
  };
}
