import { useState, useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { StateContext } from '../../../store/index.js';
import NavbarBrand from './NavbarBrand';
import NavbarDesktopMenu from './NavbarDesktopMenu';
import NavbarMobileMenu from './NavbarMobileMenu';

const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'About', href: '#about' },
  { label: 'Features', href: '#features' },
  { label: 'Contact', href: '#footer' },
];

// When `piling` is passed, the landing page is in full-page piling mode: navigation
// jumps between pile slides instead of scrolling, and active-link state is driven by
// the pile's own activeIndex rather than this component's IntersectionObserver.
const Navbar = ({ piling }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [internalActiveLink, setInternalActiveLink] = useState('#home');
  const navigate = useNavigate();
  const state = useContext(StateContext);
  const isAuthenticated = !!state?.user?.authenticated;

  const activeLink = piling ? NAV_LINKS[piling.activeIndex]?.href : internalActiveLink;

  const handleNavClick = (e, href) => {
    e.preventDefault();
    setMenuOpen(false);
    if (piling) {
      const index = NAV_LINKS.findIndex(link => link.href === href);
      if (index !== -1) piling.onNavigate(index);
      return;
    }
    setInternalActiveLink(href);
    document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (piling) return;

    const sections = NAV_LINKS
      .map(link => document.querySelector(link.href))
      .filter(Boolean);

    const observer = new IntersectionObserver(
      entries => {
        const visible = entries.find(entry => entry.isIntersecting);
        if (visible) setInternalActiveLink(`#${visible.target.id}`);
      },
      { rootMargin: '-64px 0px -60% 0px', threshold: 0 }
    );

    sections.forEach(section => observer.observe(section));
    return () => observer.disconnect();
  }, [piling]);

  const goToAuth = () => navigate(isAuthenticated ? '/dashboard' : '/login');

  return (
    <nav
      style={{
        position: 'fixed',
        top: 0, left: 0, right: 0,
        zIndex: 100,
        backgroundColor: 'rgba(251,250,246,0.92)',
        backdropFilter: 'blur(14px)',
        borderBottom: '1px solid rgba(11,31,26,0.08)',
      }}
    >
      <div
        style={{
          maxWidth: '1200px',
          margin: '0 auto',
          padding: '0 32px',
          height: '64px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <NavbarBrand />

        <NavbarDesktopMenu
          navLinks={NAV_LINKS}
          activeLink={activeLink}
          onNavClick={handleNavClick}
          isAuthenticated={isAuthenticated}
          onAuthClick={goToAuth}
        />

        <button
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          className="flex md:hidden"
          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}
        >
          {menuOpen
            ? <X size={22} color="rgba(11,31,26,0.8)" />
            : <Menu size={22} color="rgba(11,31,26,0.8)" />}
        </button>
      </div>

      {menuOpen && (
        <NavbarMobileMenu
          navLinks={NAV_LINKS}
          activeLink={activeLink}
          onNavClick={handleNavClick}
          isAuthenticated={isAuthenticated}
          onAuthClick={() => { setMenuOpen(false); goToAuth(); }}
        />
      )}
    </nav>
  );
};

export default Navbar;
