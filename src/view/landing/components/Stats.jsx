import { TrendingUp, MapPin, ClipboardCheck, ShieldCheck } from 'lucide-react';
import { Reveal } from './ui';

const STATS = [
  { icon: ShieldCheck, value: '20', label: 'Dzongkhags Covered', desc: 'Full national jurisdiction' },
  { icon: MapPin, value: 'Centralized', label: 'Farm Registry', desc: 'Single national database' },
  { icon: ClipboardCheck, value: 'Structured', label: 'Field Assessments', desc: 'Standardized biosecurity criteria' },
  { icon: TrendingUp, value: 'Real-Time', label: 'Compliance Tracking', desc: 'Live status across the registry' },
];

const Stats = () => (
  <section
    id="about"
    style={{ backgroundColor: '#fff', padding: '72px 24px', display: 'flex', flexDirection: 'column', justifyContent: 'center', minHeight: '100vh' }}
  >
    <div style={{ maxWidth: '1100px', margin: '0 auto', width: '100%' }}>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))',
        gap: '32px',
      }}>
        {STATS.map(({ icon: Icon, value, label, desc }, index) => (
          <Reveal
            key={label}
            delay={index * 80}
            style={{
              textAlign: 'center',
              padding: '32px 24px',
              borderRadius: '16px',
              border: '1px solid #e5e7eb',
              transition: 'all 0.2s',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.boxShadow = '0 8px 32px rgba(16,70,58,0.1)';
              e.currentTarget.style.borderColor = '#1A6B58';
              e.currentTarget.style.transform = 'translateY(-2px)';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.boxShadow = 'none';
              e.currentTarget.style.borderColor = '#e5e7eb';
              e.currentTarget.style.transform = 'none';
            }}
          >
            <div style={{
              width: '52px', height: '52px', borderRadius: '14px',
              backgroundColor: '#f0fdf4',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 16px',
            }}>
              <Icon size={24} color="#1A6B58" />
            </div>
            <div style={{ fontSize: '26px', fontWeight: '800', color: '#1A6B58', lineHeight: 1.15 }}>
              {value}
            </div>
            <div style={{ fontSize: '15px', fontWeight: '600', color: '#111827', marginTop: '8px' }}>
              {label}
            </div>
            <div style={{ fontSize: '13px', color: '#6b7280', marginTop: '4px' }}>
              {desc}
            </div>
          </Reveal>
        ))}
      </div>
    </div>
  </section>
);

export default Stats;
