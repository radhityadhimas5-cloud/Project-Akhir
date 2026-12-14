import { useEffect, useRef, useState } from 'react';

const DIRECTION_CLASSES = {
  up: 'reveal-up',
  left: 'reveal-left',
  right: 'reveal-right',
  scale: 'reveal-scale',
};

/**
 * Wrapper komponen untuk memberikan efek transisi muncul saat elemen masuk ke viewport ketika di-scroll.
 */
export default function RevealOnScroll({
  children,
  direction = 'up',
  delay = 0,
  className = '',
  threshold = 0.12,
}) {
  const ref = useRef(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (typeof IntersectionObserver === 'undefined') {
      const rafId = requestAnimationFrame(() => setIsVisible(true));
      return () => cancelAnimationFrame(rafId);
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.unobserve(el);
        }
      },
      { threshold, rootMargin: '0px 0px -40px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);

  const dirClass = DIRECTION_CLASSES[direction] || DIRECTION_CLASSES.up;

  return (
    <div
      ref={ref}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
      className={`reveal-base ${dirClass} ${isVisible ? 'reveal-visible' : ''} ${className}`.trim()}
    >
      {children}
    </div>
  );
}
