export const INPUT_STYLE = {
  width: '100%',
  height: '48px',
  padding: '0 16px 0 44px',
  borderRadius: '10px',
  border: '1.5px solid #e5e7eb',
  backgroundColor: '#f9fafb',
  fontSize: '14px',
  outline: 'none',
  boxSizing: 'border-box',
  transition: 'border-color 0.2s, box-shadow 0.2s',
  color: '#111827',
};

export const PRIMARY_BTN = {
  width: '100%',
  height: '48px',
  backgroundColor: '#1A4734',
  color: '#fff',
  border: 'none',
  borderRadius: '10px',
  fontSize: '15px',
  fontWeight: '700',
  cursor: 'pointer',
  transition: 'background-color 0.2s',
  letterSpacing: '0.01em',
};

export const ICON_STYLE = {
  position: 'absolute',
  left: '14px',
  top: '50%',
  transform: 'translateY(-50%)',
  pointerEvents: 'none',
};

export const focusInput = (e) => {
  e.target.style.borderColor = '#1A4734';
  e.target.style.boxShadow = '0 0 0 3px rgba(26,71,52,0.08)';
};

export const blurInput = (e) => {
  e.target.style.borderColor = '#e5e7eb';
  e.target.style.boxShadow = 'none';
};

export const hoverBtn = (e, hover) => {
  e.currentTarget.style.backgroundColor = hover ? '#235c42' : '#1A4734';
};
