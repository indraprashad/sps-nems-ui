import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowUpRight, ChevronRight } from 'lucide-react';
import BfdaLogo from '../../../assets/Bfda-Logo.png';

export const FooterHeading = ({ children }) => (
  <h4 className="mb-5 text-xs font-bold uppercase tracking-[0.14em] text-[#9FC7B8]">
    {children}
  </h4>
);

export const FooterBrand = () => (
  <div>
    <div className="mb-5 flex items-center gap-3">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/95 shadow-lg shadow-black/20 ring-4 ring-white/10">
        <img src={BfdaLogo} alt="BFDA" className="h-8 w-8 rounded-full object-contain" />
      </div>
      <div className="min-w-0">
        <div className="text-[15px] font-bold leading-snug text-white">
          National Animal Biosecurity Assessment System
        </div>
        <div className="mt-0.5 text-[10px] font-semibold tracking-[0.18em] text-[#9FC7B8]">
          NABAS · BHUTAN
        </div>
      </div>
    </div>
    <p className="m-0 max-w-sm text-[13.5px] leading-relaxed text-white/60">
      Empowering regulatory oversight of animal biosecurity across all 20 dzongkhags of Bhutan.
    </p>
    <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-white/70">
      <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
      Bhutan Food and Drug Authority
    </div>
  </div>
);

// Internal routes go through the router; hash links scroll the landing page
// (or go back to it when the footer is rendered on another page); external links open in a new tab.
export const FooterLink = ({ label, href, external = false }) => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isHash = href.startsWith('#');
  const isRoute = !external && (!isHash || pathname !== '/');
  const target = isHash ? '/' : href;

  return (
    <a
      href={href}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
      onClick={isRoute ? e => { e.preventDefault(); navigate(target); } : undefined}
      className="group inline-flex items-center gap-1.5 text-sm text-white/70 no-underline transition-colors hover:text-white"
    >
      {!external && (
        <ChevronRight size={14} className="-ml-1 text-[#9FC7B8] opacity-0 transition-all group-hover:ml-0 group-hover:opacity-100" />
      )}
      <span>{label}</span>
      {external && (
        <ArrowUpRight size={14} className="text-[#9FC7B8] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
      )}
    </a>
  );
};

export const FooterLinkList = ({ links }) => (
  <ul className="m-0 flex list-none flex-col gap-3 p-0">
    {links.map(link => (
      <li key={link.label}><FooterLink {...link} /></li>
    ))}
  </ul>
);

export const ContactItem = ({ icon: Icon, text, href }) => {
  const body = (
    <>
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-[#9FC7B8] transition-colors group-hover:bg-[#1A6B58] group-hover:text-white">
        <Icon size={15} />
      </span>
      <span className="text-sm leading-snug text-white/70 transition-colors group-hover:text-white">{text}</span>
    </>
  );
  return href ? (
    <a href={href} className="group flex items-center gap-3 no-underline">{body}</a>
  ) : (
    <div className="group flex items-center gap-3">{body}</div>
  );
};
