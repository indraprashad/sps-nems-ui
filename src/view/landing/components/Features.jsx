import { MapPin, AlertTriangle, CheckCircle2, Map, BarChart2, Users } from 'lucide-react';
import { Reveal } from './ui';

const FEATURES = [
  {
    icon: MapPin,
    title: 'Farm Registry',
    desc: 'Register and manage poultry and pig farm profiles with detailed biosecurity information, farm type, and GPS coordinates.',
    tag: 'Core',
  },
  {
    icon: AlertTriangle,
    title: 'Risk Assessment',
    desc: 'Conduct structured field assessments against national biosecurity standards and identify risk areas.',
    tag: 'Assessment',
  },
  {
    icon: CheckCircle2,
    title: 'Compliance Monitoring',
    desc: 'Track compliance status across farms in real-time and generate non-compliance notifications.',
    tag: 'Compliance',
  },
  {
    icon: Map,
    title: 'Risk Mapping',
    desc: 'Visualize biosecurity risks geographically across districts with interactive heatmaps.',
    tag: 'Geospatial',
  },
  {
    icon: BarChart2,
    title: 'Reports & Analytics',
    desc: 'Generate district-level and national reports with trend analysis and export to PDF or Excel.',
    tag: 'Analytics',
  },
  {
    icon: Users,
    title: 'User Management',
    desc: 'Role-based access for administrators, supervisors, and field officers with audit logs.',
    tag: 'Admin',
  },
];

const TAG_COLORS = {
  Core: { bg: '#f0fdf4', color: '#166534' },
  Assessment: { bg: '#fefce8', color: '#854d0e' },
  Compliance: { bg: '#eff6ff', color: '#1e40af' },
  Geospatial: { bg: '#fdf4ff', color: '#7e22ce' },
  Analytics: { bg: '#fff7ed', color: '#9a3412' },
  Admin: { bg: '#f8fafc', color: '#475569' },
};

const Features = () => (
  <section
    id="features"
    style={{ backgroundColor: '#FBFAF6', padding: '96px 24px', display: 'flex', flexDirection: 'column', justifyContent: 'center', minHeight: '100vh' }}
  >
    <div style={{ maxWidth: '1100px', margin: '0 auto', width: '100%' }}>
      <Reveal style={{ textAlign: 'center', marginBottom: '56px' }}>
        <div style={{
          display: 'inline-block',
          backgroundColor: '#f0fdf4', color: '#166534',
          fontSize: '12px', fontWeight: '700', letterSpacing: '0.08em',
          padding: '5px 14px', borderRadius: '100px', marginBottom: '16px',
          border: '1px solid #bbf7d0',
        }}>
          PLATFORM FEATURES
        </div>
        <h2 style={{
          fontSize: 'clamp(26px, 4vw, 40px)', fontWeight: '800',
          color: '#111827', margin: '0 0 16px', letterSpacing: '-0.02em',
        }}>
          Everything you need for{' '}
          <span style={{ color: '#1A6B58' }}>biosecurity oversight</span>
        </h2>
      </Reveal>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))',
        gap: '24px',
      }}>
        {FEATURES.map(({ icon: Icon, title, desc, tag }, index) => {
          const tagStyle = TAG_COLORS[tag];
          return (
            <Reveal
              key={title}
              delay={index * 80}
              style={{
                backgroundColor: '#fff',
                borderRadius: '16px',
                padding: '28px',
                border: '1px solid #e5e7eb',
                transition: 'all 0.25s',
                cursor: 'default',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.boxShadow = '0 12px 40px rgba(16,70,58,0.12)';
                e.currentTarget.style.borderColor = '#bbf7d0';
                e.currentTarget.style.transform = 'translateY(-3px)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.boxShadow = 'none';
                e.currentTarget.style.borderColor = '#e5e7eb';
                e.currentTarget.style.transform = 'none';
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '16px' }}>
                <div style={{
                  width: '48px', height: '48px', borderRadius: '12px',
                  backgroundColor: '#f0fdf4',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Icon size={22} color="#1A6B58" />
                </div>
                <span style={{
                  fontSize: '11px', fontWeight: '600', letterSpacing: '0.04em',
                  padding: '3px 10px', borderRadius: '100px',
                  backgroundColor: tagStyle.bg, color: tagStyle.color,
                }}>
                  {tag}
                </span>
              </div>
              <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#111827', margin: '0 0 8px' }}>
                {title}
              </h3>
              <p style={{ fontSize: '14px', color: '#6b7280', lineHeight: '1.65', margin: 0 }}>
                {desc}
              </p>
            </Reveal>
          );
        })}
      </div>
    </div>
  </section>
);

export default Features;
