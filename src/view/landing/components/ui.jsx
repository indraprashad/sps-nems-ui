import { useEffect, useRef, useState } from 'react';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Fades/slides children into view the first time they scroll into the viewport.
export const Reveal = ({ children, delay = 0, y = 24, as: Tag = 'div', style = {}, ...rest }) => {
  const ref = useRef(null);
  const [visible, setVisible] = useState(prefersReducedMotion());

  useEffect(() => {
    if (visible) return;
    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.unobserve(node);
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  const revealTransition = `opacity 0.7s ease ${delay}ms, transform 0.7s ease ${delay}ms`;

  return (
    <Tag
      ref={ref}
      style={{
        ...style,
        opacity: visible ? 1 : 0,
        transform: visible ? (style.transform ?? 'translateY(0)') : `translateY(${y}px)`,
        transition: style.transition ? `${style.transition}, ${revealTransition}` : revealTransition,
      }}
      {...rest}
    >
      {children}
    </Tag>
  );
};
