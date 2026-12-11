import { Link } from 'react-router-dom';
import { Home, Mail, ShieldCheck } from 'lucide-react';
import { spsPath } from '../../lib/spsPath';
import PrivacyNotice from './PrivacyNotice';

export default function AuthShell({ title, subtitle, children, privacy = false }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#0B1F1A] via-[#10463A] to-[#1A6B58] px-3 py-6 sm:p-4">
      <main className="w-full max-w-md">
        <div className="mb-6 text-center text-white">
          <div className="flex items-center justify-center gap-2 text-2xl font-bold tracking-wide">
            <ShieldCheck size={24} aria-hidden="true" /> SPS-NEMS
          </div>
          <div className="text-sm text-emerald-200">SPS Notification and Enquiry Management System · BFDA</div>
        </div>
        <div className="rounded-xl bg-white p-5 shadow-xl sm:p-6">
          <h1 className="text-lg font-semibold text-slate-900">{title}</h1>
          {subtitle && <p className="mt-1 mb-4 text-sm text-slate-500">{subtitle}</p>}
          {children}
          {privacy && <PrivacyNotice />}
        </div>
        <nav aria-label="SPS-NEMS sign-in links" className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm">
          <Link to={spsPath('/mailbox')} className="inline-flex items-center gap-1.5 text-emerald-100 hover:text-white">
            <Mail size={15} aria-hidden="true" /> Demo mailbox (activation links, reset codes, OTP)
          </Link>
          <Link to="/" className="inline-flex items-center gap-1.5 text-emerald-100 hover:text-white">
            <Home size={15} aria-hidden="true" /> Back to NABAS home
          </Link>
        </nav>
      </main>
    </div>
  );
}
