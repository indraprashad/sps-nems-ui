import BfdaLogo from '../../../assets/Bfda-Logo.png';

const NavbarBrand = () => (
  <button
    type="button"
    style={{
      display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer',
      background: 'none', border: 'none', padding: 0, margin: 0, font: 'inherit', textAlign: 'left',
    }}
    onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
  >
    <div
      style={{
        width: '36px', height: '36px', borderRadius: '8px',
        backgroundColor: '#1A6B58',
        border: '1px solid rgba(26,107,88,0.2)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}
    >
      <img src={BfdaLogo} alt="BABAS" style={{ width: '22px', height: '22px' }} />
    </div>
    <div>
      <div style={{ fontSize: '16px', fontWeight: '800', color: '#0B1F1A', lineHeight: 1.2, letterSpacing: '-0.01em' }}>
        NABAS
      </div>
      <div style={{ fontSize: '10px', color: 'rgba(11,31,26,0.4)', letterSpacing: '0.08em', lineHeight: 1 }}>
        NABAS · BHUTAN
      </div>
    </div>
  </button>
);

export default NavbarBrand;
