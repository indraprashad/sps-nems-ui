import { User } from 'lucide-react';
import SpsNemsButton from './SpsNemsButton';

const NavbarDesktopMenu = ({ navLinks, activeLink, onNavClick, isAuthenticated, onAuthClick }) => (
  <>
    <div className="hidden md:flex" style={{ alignItems: 'center', gap: '2px' }}>
      {navLinks.map(link => {
        const isActive = activeLink === link.href;
        return (
          <a
            key={link.href}
            href={link.href}
            onClick={e => onNavClick(e, link.href)}
            style={{
              fontSize: '13px',
              fontWeight: isActive ? '700' : '500',
              color: isActive ? '#1A6B58' : 'rgba(11,31,26,0.6)',
              textDecoration: 'none',
              padding: '6px 14px',
              borderRadius: '6px',
              transition: 'all 0.15s',
              letterSpacing: '0.03em',
              borderBottom: isActive ? '2px solid #1A6B58' : '2px solid transparent',
            }}
            onMouseEnter={e => { if (!isActive) e.currentTarget.style.color = '#0B1F1A'; }}
            onMouseLeave={e => { if (!isActive) e.currentTarget.style.color = 'rgba(11,31,26,0.6)'; }}
          >
            {link.label}
          </a>
        );
      })}
    </div>

    <div className="hidden md:flex" style={{ alignItems: 'center', gap: '14px' }}>
      <a
        href={`${import.meta.env.BASE_URL}manual/NABAS%20User%20Manaul_Inspector%20%26%20Focal%20PersonSupervisor.pdf`}
        download
        style={{
          fontSize: '13px',
          fontWeight: '500',
          color: 'rgba(11,31,26,0.6)',
          textDecoration: 'none',
          letterSpacing: '0.03em',
        }}
        onMouseEnter={e => { e.currentTarget.style.color = '#0B1F1A'; }}
        onMouseLeave={e => { e.currentTarget.style.color = 'rgba(11,31,26,0.6)'; }}
      >
        User Manual
      </a>
      <SpsNemsButton variant="desktop" />
      <button
        onClick={onAuthClick}
        style={{
          display: 'flex', alignItems: 'center', gap: '7px',
          backgroundColor: '#1A6B58',
          color: '#fff',
          border: '1px solid rgba(26,107,88,0.25)',
          borderRadius: '8px',
          padding: '8px 18px',
          fontSize: '13px', fontWeight: '600',
          cursor: 'pointer', transition: 'all 0.2s',
          letterSpacing: '0.03em',
        }}
        onMouseEnter={e => {
          e.currentTarget.style.backgroundColor = '#10463A';
          e.currentTarget.style.borderColor = 'rgba(26,107,88,0.5)';
        }}
        onMouseLeave={e => {
          e.currentTarget.style.backgroundColor = '#1A6B58';
          e.currentTarget.style.borderColor = 'rgba(26,107,88,0.25)';
        }}
      >
        <User size={13} />
        {isAuthenticated ? 'Dashboard' : 'Login'}
      </button>
    </div>
  </>
);

export default NavbarDesktopMenu;
