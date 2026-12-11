import { useEffect, useRef } from 'react';

// Stacks sections full-screen using native CSS scroll-snap. Momentum, easing and
// gesture recognition are all handled by the browser's own scroll implementation
// instead of a hand-rolled wheel/touch/keydown state machine - that hand-rolled
// version had to guess where one "gesture" ended and the next began, and dropped
// or delayed input while guessing wrong, which is what made scrolling feel stuck.
const PagePiling = ({ sections, activeIndex, onActiveIndexChange }) => {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new IntersectionObserver(
      entries => {
        const visible = entries.find(entry => entry.isIntersecting);
        if (!visible) return;
        const index = sections.findIndex(({ id }) => id === visible.target.dataset.pileSection);
        if (index !== -1) onActiveIndexChange(index);
      },
      { root: container, threshold: 0.6 }
    );

    container.querySelectorAll('[data-pile-section]').forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, [sections, onActiveIndexChange]);

  // Drives navigation triggered from outside (navbar links, side dots) - scrolling
  // driven by the user directly is already native and doesn't need this.
  useEffect(() => {
    const container = containerRef.current;
    const target = container?.querySelector(`[data-pile-section="${sections[activeIndex]?.id}"]`);
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    container?.focus({ preventScroll: true });
  }, [activeIndex, sections]);

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      style={{
        position: 'fixed', inset: 0,
        overflowY: 'scroll', overflowX: 'hidden',
        scrollSnapType: 'y mandatory',
        scrollBehavior: 'smooth',
        outline: 'none',
      }}
    >
      {sections.map(({ id, Component }) => (
        // No id here - each section component already renders its own real
        // element with this id (e.g. <section id="about">); duplicating it here
        // would produce two elements sharing an id.
        <div
          key={id}
          data-pile-section={id}
          style={{
            height: '100vh',
            overflowY: 'auto', overflowX: 'hidden',
            scrollSnapAlign: 'start', scrollSnapStop: 'always',
          }}
        >
          <Component />
        </div>
      ))}
    </div>
  );
};

export default PagePiling;
