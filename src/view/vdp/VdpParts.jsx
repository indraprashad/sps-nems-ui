import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import BfdaLogo from '../../assets/Bfda-Logo.png';
import { VDP_REPORT_EMAIL } from './vdpContent';

export const VdpHeader = () => {
  const navigate = useNavigate();
  return (
    <header className="sticky top-0 z-50 border-b border-[#0B1F1A]/10 bg-[#FBFAF6]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1100px] items-center justify-between px-4 sm:px-6">
        <button type="button" onClick={() => navigate('/')} className="flex cursor-pointer items-center gap-2.5 border-0 bg-transparent p-0 text-left">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1A6B58]">
            <img src={BfdaLogo} alt="BFDA" className="h-[22px] w-[22px]" />
          </span>
          <span>
            <span className="block text-base font-extrabold leading-tight text-[#0B1F1A]">NABAS</span>
            <span className="block text-[10px] leading-none tracking-[0.08em] text-[#0B1F1A]/40">NABAS · BHUTAN</span>
          </span>
        </button>
        <button type="button" onClick={() => navigate('/')} className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#1A6B58]/20 bg-white px-3.5 py-1.5 text-sm font-medium text-[#1A6B58] transition-colors hover:bg-[#1A6B58] hover:text-white">
          <ArrowLeft size={15} /> Back to home
        </button>
      </div>
    </header>
  );
};

export const Section = ({ id, icon: Icon, title, children }) => (
  <section id={id} className="scroll-mt-24 rounded-2xl border border-[#E7EFE9] bg-white p-6 shadow-sm sm:p-8">
    <h2 className="mb-4 flex items-center gap-3 text-xl font-bold text-[#0B1F1A]">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E7EFE9] text-[#1A6B58]">
        <Icon size={18} />
      </span>
      {title}
    </h2>
    <div className="space-y-4 text-[15px] leading-relaxed text-[#0B1F1A]/75">{children}</div>
  </section>
);

export const BulletList = ({ items, tone = 'neutral' }) => (
  <ul className="m-0 list-none space-y-3 p-0">
    {items.map(item => (
      <li key={item} className="flex gap-3">
        <span className={`mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full ${tone === 'warn' ? 'bg-[#C2410C]' : 'bg-[#1A6B58]'}`} />
        <span>{item}</span>
      </li>
    ))}
  </ul>
);

export const NumberedList = ({ items }) => (
  <ol className="m-0 list-none space-y-3 p-0">
    {items.map((item, i) => (
      <li key={item} className="flex gap-3">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1A6B58] text-xs font-bold text-white">{i + 1}</span>
        <span>{item}</span>
      </li>
    ))}
  </ol>
);

export const ReportEmail = () => (
  <a href={`mailto:${VDP_REPORT_EMAIL}`} className="font-semibold text-[#1A6B58] underline decoration-[#1A6B58]/30 underline-offset-2 hover:decoration-[#1A6B58]">
    {VDP_REPORT_EMAIL}
  </a>
);
