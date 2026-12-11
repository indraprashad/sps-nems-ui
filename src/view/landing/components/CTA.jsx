import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import SpsNemsButton from './SpsNemsButton';

const CTA = () => {
  const navigate = useNavigate();

  return (
    <section style={{ backgroundColor: '#FBFAF6', padding: '80px 24px' }}>
      <div style={{
        maxWidth: '800px', margin: '0 auto', textAlign: 'center',
        background: 'linear-gradient(135deg, #1A4734 0%, #2E7D32 100%)',
        borderRadius: '24px', padding: '64px 48px',
        position: 'relative', overflow: 'hidden',
      }}>
        <div style={{
          position: 'absolute', inset: 0, opacity: 0.05,
          backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }} />

        <div style={{ position: 'relative', zIndex: 1 }}>
          <h2 style={{
            fontSize: 'clamp(24px, 4vw, 36px)', fontWeight: '800',
            color: '#fff', margin: '0 0 16px', letterSpacing: '-0.02em',
          }}>
            Ready to get started?
          </h2>
          <p style={{
            fontSize: '16px', color: 'rgba(255,255,255,0.75)',
            margin: '0 0 36px', lineHeight: '1.7',
          }}>
            Access the Bhutan Animal Biosecurity Assessment System portal to manage farm registrations, assessments,
            and compliance reporting for your district.
          </p>
          <button
            onClick={() => navigate('/admin')}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '8px',
              backgroundColor: '#fff', color: '#1A4734',
              border: 'none', borderRadius: '10px',
              padding: '14px 32px', fontSize: '15px', fontWeight: '700',
              cursor: 'pointer', transition: 'all 0.2s',
              boxShadow: '0 4px 20px rgba(0,0,0,0.2)',
            }}
            onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#f0fdf4'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#fff'; e.currentTarget.style.transform = 'none'; }}
          >
            Login to Portal <ArrowRight size={16} />
          </button>
          <span style={{ display: 'inline-block', width: '12px' }} />
          <SpsNemsButton variant="cta" />
        </div>
      </div>
    </section>
  );
};

export default CTA;
