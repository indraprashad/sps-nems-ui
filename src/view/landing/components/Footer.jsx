import { useContext } from 'react';
import { Mail, Phone, MapPin, ShieldCheck } from 'lucide-react';
import { StateContext } from '../../../store/index.js';
import { FooterBrand, FooterHeading, FooterLinkList, FooterLink, ContactItem } from './FooterParts';
import { VDP_PATH } from '../../vdp/vdpContent';

const STATIC_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'About', href: '#about' },
  { label: 'Features', href: '#features' },
];

const POLICY_LINKS = [
  { label: 'Vulnerability Disclosure Policy', href: VDP_PATH },
];

const CONTACTS = [
  { icon: Mail, text: 'bfdahq@bfda.gov.bt', href: 'mailto:bfdahq@bfda.gov.bt' },
  { icon: Phone, text: 'Toll Free: 1555', href: 'tel:1555' },
  { icon: MapPin, text: 'Tashichhodzong, Thimphu · P.O. Box 1071' },
];

const Footer = () => {
  const state = useContext(StateContext);
  const isAuthenticated = !!state?.user?.authenticated;

  const quickLinks = [
    ...STATIC_LINKS,
    isAuthenticated
      ? { label: 'Go to Dashboard', href: '/dashboard' }
      : { label: 'Login to Portal', href: '/login' },
  ];

  return (
    <footer
      id="footer"
      className="relative flex min-h-full flex-col overflow-hidden bg-[#0B1F1A] px-6 pt-24 text-white"
    >
      {/* Decorative accents */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#1A6B58] via-[#F59E0B] to-[#1A6B58]" />
      <div className="pointer-events-none absolute -right-40 -top-40 h-[28rem] w-[28rem] rounded-full bg-[#1A6B58]/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-48 -left-32 h-[24rem] w-[24rem] rounded-full bg-[#10463A]/60 blur-3xl" />

      <div className="relative mx-auto flex w-full max-w-[1100px] flex-1 flex-col">
        <div className="grid flex-1 grid-cols-1 gap-12 pb-14 sm:grid-cols-2 lg:grid-cols-[1.7fr_1fr_1.2fr_1.4fr] lg:gap-10">
          <div className="sm:col-span-2 lg:col-span-1">
            <FooterBrand />
          </div>

          <nav aria-label="Quick links">
            <FooterHeading>Quick Links</FooterHeading>
            <FooterLinkList links={quickLinks} />
          </nav>

          <nav aria-label="Policies">
            <FooterHeading>Policies</FooterHeading>
            <FooterLinkList links={POLICY_LINKS} />
            <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-white/45">
              <ShieldCheck size={14} className="mt-0.5 shrink-0 text-[#9FC7B8]" />
              Found a security issue? Please report it responsibly under the policy above.
            </p>
          </nav>

          <div>
            <FooterHeading>Contact</FooterHeading>
            <div className="flex flex-col gap-3.5">
              {CONTACTS.map(contact => <ContactItem key={contact.text} {...contact} />)}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-white/10 py-6 text-[13px] text-white/45 md:flex-row md:items-center md:justify-between">
          <span>© {new Date().getFullYear()} National Animal Biosecurity Assessment System. All rights reserved.</span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span>Royal Government of Bhutan</span>
            <span className="hidden h-3 w-px bg-white/20 md:inline-block" />
            <FooterLink label="Vulnerability Disclosure Policy" href={VDP_PATH} />
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
