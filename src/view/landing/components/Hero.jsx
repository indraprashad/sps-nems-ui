import HeroBannerImage from '../../../assets/HERO-BG-IMAGE.jpeg';
import { Reveal } from './ui';

const Hero = () => (
  <section
    id="home"
    style={{
      background: 'linear-gradient(135deg, #FBFAF6 0%, #F4F8F5 50%, #E7EFE9 100%)',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      minHeight: '100vh',
      position: 'relative',
      overflow: 'hidden',
    }}
  >
    <img
      src={HeroBannerImage}
      alt=""
      aria-hidden="true"
      style={{
        position: 'absolute', inset: 0,
        width: '100%', height: '100%',
        objectFit: 'cover',
        opacity: 1,
        filter: 'grayscale(0.55) saturate(0.9)',
        pointerEvents: 'none',
      }}
    />

    <div
      style={{
        position: 'absolute', inset: 0, pointerEvents: 'none',
        background: 'linear-gradient(135deg, rgba(251,250,246,0.85) 0%, rgba(244,248,245,0.8) 50%, rgba(231,239,233,0.85) 100%)',
      }}
    />

    <div
      style={{
        position: 'absolute', inset: 0, pointerEvents: 'none',
        backgroundImage: 'radial-gradient(circle, rgba(11,31,26,0.045) 1px, transparent 1px)',
        backgroundSize: '28px 28px',
      }}
    />

    <div
      style={{
        position: 'absolute', top: 0, right: '-10%',
        width: '65%', height: '100%',
        background: 'radial-gradient(ellipse at right center, rgba(26,107,88,0.08) 0%, transparent 68%)',
        pointerEvents: 'none',
      }}
    />

    <div
      style={{
        position: 'absolute', bottom: '10%', left: '-8%',
        width: '420px', height: '420px', borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(26,107,88,0.05) 0%, transparent 70%)',
        pointerEvents: 'none',
      }}
    />

    <div
      style={{
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '120px 32px 64px',
        width: '100%',
        boxSizing: 'border-box',
        position: 'relative',
        zIndex: 1,
      }}
    >
      <div className="flex flex-col" style={{ alignItems: 'center', textAlign: 'center' }}>

        <Reveal style={{ minWidth: 0, maxWidth: '720px' }}>
          <div
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '8px',
              backgroundColor: 'rgba(26,107,88,0.08)',
              border: '1px solid rgba(26,107,88,0.18)',
              borderRadius: '100px', padding: '5px 14px', marginBottom: '30px',
            }}
          >
            {/* <ShieldCheck size={12} color="#1A6B58" />
            <span style={{ fontSize: '11px', fontWeight: '700', color: '#1A6B58', letterSpacing: '0.1em' }}>
              Platform for 
            </span> */}
          </div>

          <div>
            <h1
              style={{
                fontSize: 'clamp(44px, 6vw, 76px)',
                fontWeight: '900',
                color: '#0B1F1A',
                lineHeight: 1.0,
                margin: 0,
                letterSpacing: '-0.03em',
                textTransform: 'uppercase',
              }}
            >
              NATIONAL ANIMAL
            </h1>
            <h1
              style={{
                fontSize: 'clamp(44px, 6vw, 76px)',
                fontWeight: '900',
                color: '#1A6B58',
                lineHeight: 1.0,
                margin: 0,
                letterSpacing: '-0.03em',
                textTransform: 'uppercase',
              }}
            >
              BIOSECURITY
            </h1>
            <h2
              style={{
                fontSize: 'clamp(15px, 2vw, 24px)',
                fontWeight: '700',
                color: 'rgba(11,31,26,0.45)',
                lineHeight: 1.3,
                margin: '8px 0 0',
                letterSpacing: '0.05em',
                textTransform: 'uppercase',
              }}
            >
              Assessment System
            </h2>
          </div>

          <div
            style={{
              width: '56px', height: '3px',
              background: 'linear-gradient(90deg, #1A6B58, transparent)',
              borderRadius: '2px', margin: '22px auto',
            }}
          />

          <p
            style={{
              fontSize: 'clamp(14px, 1.4vw, 16px)',
              color: 'rgba(11,31,26,0.6)',
              lineHeight: '1.8',
              margin: '0 auto 40px',
              maxWidth: '460px',
            }}
          >
            One farm, One Responsibility, Zero Compromise.
          </p>

        </Reveal>
      </div>
    </div>

  </section>
);

export default Hero;
