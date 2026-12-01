import { useEffect, useRef } from 'react';

/** Shared non-interactive decoration; continuous motion is opt-in on the homepage. */
export function HomepageBackground({ animated = false }: { animated?: boolean }) {
  const background = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!animated) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    const update = () => {
      frame = 0;
      // Bounded to eighteen CSS pixels, independent of document length.
      const offset = 18 * Math.tanh(Math.max(0, window.scrollY) / 600);
      background.current?.style.setProperty('--petal-parallax', `${offset}px`);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    const syncMotion = () => {
      window.removeEventListener('scroll', onScroll);
      window.cancelAnimationFrame(frame);
      frame = 0;
      background.current?.style.removeProperty('--petal-parallax');
      if (!motion.matches) {
        update();
        window.addEventListener('scroll', onScroll, { passive: true });
      }
    };
    syncMotion();
    motion.addEventListener('change', syncMotion);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.cancelAnimationFrame(frame);
      motion.removeEventListener('change', syncMotion);
    };
  }, [animated]);
  return <div ref={background} className={`home-background${animated ? ' home-background-animated' : ''}`} aria-hidden="true">
    <svg className="home-wave-top" viewBox="0 0 1440 260" preserveAspectRatio="none">
      <path className="home-wave-soft" d="M0 100 Q260 10 575 190 Q265 120 0 230Z"/>
      <path className="home-wave-soft" d="M1440 10 Q1330 20 1245 170 Q1330 260 1440 225Z"/>
      <path className="home-wave-deep" opacity=".45" d="M1440 185 Q1360 125 1210 210 Q1355 255 1440 230Z"/>
    </svg>
    <svg className="home-petals" viewBox="0 0 1440 960" preserveAspectRatio="none">
      <defs><path id="hasy-petal" d="M0 0 Q30 -10 35 25 Q9 25 0 0Z"/></defs>
      <g className="home-petal">
        <g className="home-petal-travel"><g transform="translate(115 80) rotate(12)"><g className="home-petal-drift"><use href="#hasy-petal"/></g></g></g>
        <g className="home-petal-travel"><g transform="translate(112 228) scale(.8)"><g className="home-petal-drift"><use href="#hasy-petal"/></g></g></g>
        <g className="home-petal-travel"><g transform="translate(975 100) rotate(20)"><g className="home-petal-drift"><use href="#hasy-petal"/></g></g></g>
        <g className="home-petal-travel"><g transform="translate(1035 205) rotate(-55) scale(.8)"><g className="home-petal-drift"><use href="#hasy-petal"/></g></g></g>
        <g className="home-petal-travel"><g transform="translate(1310 80) rotate(-65)"><g className="home-petal-drift"><use href="#hasy-petal"/></g></g></g>
        <g className="home-petal-travel"><g transform="translate(50 715) rotate(30)"><g className="home-petal-drift"><use href="#hasy-petal"/></g></g></g>
        <g className="home-petal-travel"><g transform="translate(100 790) scale(.7)"><g className="home-petal-drift"><use href="#hasy-petal"/></g></g></g>
        <g className="home-petal-travel"><g transform="translate(1355 720) rotate(-65)"><g className="home-petal-drift"><use href="#hasy-petal"/></g></g></g>
      </g>
    </svg>
    <svg className="home-wave-bottom" viewBox="0 0 1440 240" preserveAspectRatio="none">
      <path className="home-wave-soft" d="M0 65 C180 90 130 220 490 220 S1130 245 1260 130 Q1370 45 1440 50 V240 H0Z"/>
      <path className="home-wave-deep" opacity=".55" d="M0 165 C210 170 200 260 600 240 S1220 170 1440 145 V240 H0Z"/>
    </svg>
  </div>;
}
