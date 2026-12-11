import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

// Entry point to the separate SPS-NEMS area (its own sign-in at /sps/login).
const BASE = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '7px',
  borderRadius: '8px', fontWeight: '600', textDecoration: 'none',
  cursor: 'pointer', transition: 'all 0.2s', letterSpacing: '0.03em',
};

const VARIANTS = {
  desktop: {
    ...BASE, backgroundColor: 'transparent', color: '#1A6B58',
    border: '1px solid rgba(26,107,88,0.45)', padding: '8px 16px', fontSize: '13px',
  },
  mobile: {
    ...BASE, marginTop: '8px', width: '100%', backgroundColor: 'transparent', color: '#1A6B58',
    border: '1px solid rgba(26,107,88,0.45)', padding: '11px 0', fontSize: '15px',
  },
  cta: {
    ...BASE, backgroundColor: 'transparent', color: '#fff', borderRadius: '10px',
    border: '1.5px solid rgba(255,255,255,0.7)', padding: '13px 28px', fontSize: '15px', fontWeight: '700',
  },
};

const HOVER = {
  desktop: ['rgba(26,107,88,0.08)', 'transparent'],
  mobile: ['rgba(26,107,88,0.08)', 'transparent'],
  cta: ['rgba(255,255,255,0.12)', 'transparent'],
};

const SpsNemsButton = ({ variant = 'desktop', onNavigate }) => (
  <Link
    to="/sps/login"
    onClick={onNavigate}
    title="SPS Notification and Enquiry Management System"
    aria-label="Open SPS-NEMS (SPS Notification and Enquiry Management System) sign-in"
    style={VARIANTS[variant]}
    onMouseEnter={e => { e.currentTarget.style.backgroundColor = HOVER[variant][0]; }}
    onMouseLeave={e => { e.currentTarget.style.backgroundColor = HOVER[variant][1]; }}
  >
    <ShieldCheck size={variant === 'desktop' ? 13 : 16} aria-hidden="true" />
    SPS-NEMS
  </Link>
);

export default SpsNemsButton;
