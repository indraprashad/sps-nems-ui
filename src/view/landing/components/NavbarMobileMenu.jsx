import SpsNemsButton from './SpsNemsButton';

const NavbarMobileMenu = ({ navLinks, activeLink, onNavClick, isAuthenticated, onAuthClick }) => (
  <div
    style={{
      backgroundColor: '#FBFAF6',
      borderTop: '1px solid rgba(11,31,26,0.08)',
      padding: '16px 24px',
      display: 'flex', flexDirection: 'column', gap: '4px',
    }}
  >
    {navLinks.map(link => (
      <a
        key={link.href}
        href={link.href}
        onClick={e => onNavClick(e, link.href)}
        style={{
          fontSize: '15px',
          color: activeLink === link.href ? '#1A6B58' : 'rgba(11,31,26,0.7)',
          textDecoration: 'none', fontWeight: '500',
          padding: '10px 0',
          borderBottom: '1px solid rgba(11,31,26,0.06)',
        }}
      >
        {link.label}
      </a>
    ))}
    <a
      href={`${import.meta.env.BASE_URL}manual/NABAS%20User%20Manaul_Inspector%20%26%20Focal%20PersonSupervisor.pdf`}
      download
      style={{
        fontSize: '15px',
        color: 'rgba(11,31,26,0.7)',
        textDecoration: 'none', fontWeight: '500',
        padding: '10px 0',
        borderBottom: '1px solid rgba(11,31,26,0.06)',
      }}
    >
      User Manual
    </a>
    <button
      onClick={onAuthClick}
      style={{
        marginTop: '8px',
        backgroundColor: '#1A6B58',
        color: '#fff', border: 'none', borderRadius: '8px',
        padding: '12px 0', fontSize: '15px', fontWeight: '600',
        cursor: 'pointer', width: '100%',
      }}
    >
      {isAuthenticated ? 'Go to Dashboard' : 'Login to Portal'}
    </button>
    <SpsNemsButton variant="mobile" />
  </div>
);

export default NavbarMobileMenu;
