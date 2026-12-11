import { useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Stats from './components/Stats';
import Features from './components/Features';
import Footer from './components/Footer';
import PagePiling from './components/PagePiling';
import PileDots from './components/PileDots';
import { usePilingCapable } from '../../hooks/usePilingCapable';

// Footer's content is shorter than a full screen; unlike the other sections it has no
// minHeight of its own (it isn't meant to be full-height in normal scrolling mode), so
// as a pile slide it needs a full-height background wrapper or the section behind it
// shows through the empty space below its content.
const PiledFooter = () => (
  <div style={{ minHeight: '100%', height: '100%', backgroundColor: '#0B1F1A' }}>
    <Footer />
  </div>
);

const SECTIONS = [
  { id: 'home', label: 'Home', Component: Hero },
  { id: 'about', label: 'About', Component: Stats },
  { id: 'features', label: 'Features', Component: Features },
  { id: 'footer', label: 'Contact', Component: PiledFooter },
];

const Landing = () => {
  const pilingCapable = usePilingCapable();
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!pilingCapable) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previousOverflow; };
  }, [pilingCapable]);

  return (
    <div style={{ fontFamily: "'Inter', system-ui, sans-serif" }}>
      <Navbar piling={pilingCapable ? { activeIndex, onNavigate: setActiveIndex } : null} />

      {pilingCapable ? (
        <>
          <PagePiling sections={SECTIONS} activeIndex={activeIndex} onActiveIndexChange={setActiveIndex} />
          <PileDots sections={SECTIONS} activeIndex={activeIndex} onSelect={setActiveIndex} />
        </>
      ) : (
        <>
          <Hero />
          <Stats />
          <Features />
          <Footer />
        </>
      )}
    </div>
  );
};

export default Landing;
