import { useState } from 'react';
import { PlayCircle, ScanLine, Play, Smartphone } from 'lucide-react';
import NdiQr from './NdiQr';

const GREEN = '#6cc49a';

// Store buttons are visual only in the demo (no external links).
const StoreButton = ({ icon: Icon, small, big }) => (
  <span className="inline-flex min-w-[9.5rem] items-center gap-2 rounded-lg border border-slate-300 bg-black px-3 py-1.5 text-left text-white"
    title="Available from the official app store (not linked in this demo)">
    <Icon size={22} aria-hidden="true" />
    <span className="leading-tight">
      <span className="block text-[10px] tracking-wide">{small}</span>
      <span className="block text-base font-semibold">{big}</span>
    </span>
  </span>
);

/** Bhutan NDI "Scan with wallet" panel: QR, steps, video guide, app downloads. */
export default function NdiScanPanel({ seed }) {
  const [videoNote, setVideoNote] = useState(false);
  return (
    <div className="flex flex-col items-center text-center">
      <p className="text-2xl font-extrabold tracking-tight text-slate-900">
        Scan with <span style={{ color: GREEN }}>Bhutan NDI</span> Wallet
      </p>
      <p className="mt-1 text-sm text-slate-600">Point your NDI app camera at the QR code</p>

      <div className="mt-5 rounded-2xl border-[3px] bg-white p-4 shadow-[0_8px_30px_rgba(108,196,154,0.18)]"
        style={{ borderColor: GREEN }}>
        <NdiQr seed={seed} size={236} />
      </div>

      <ol className="mt-5 w-full max-w-xs list-decimal space-y-2 pl-6 text-left text-[15px] text-slate-600">
        <li>Open Bhutan NDI on your phone</li>
        <li>
          Tap the Scan button located on the menu bar
          <span className="mx-1 inline-flex h-6 w-6 translate-y-1 items-center justify-center rounded-full text-white"
            style={{ backgroundColor: GREEN }} aria-hidden="true"><ScanLine size={14} /></span>
          and capture code
        </li>
      </ol>

      <button type="button" onClick={() => setVideoNote((v) => !v)}
        className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full px-7 text-[15px] font-bold text-white hover:brightness-95 focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 focus-visible:outline-none"
        style={{ backgroundColor: GREEN }} aria-expanded={videoNote}>
        Watch video guide <PlayCircle size={20} aria-hidden="true" />
      </button>
      {videoNote && (
        <p className="mt-2 text-xs text-slate-600" role="status">
          The video guide is hosted by Bhutan NDI and is not included in this demo.
        </p>
      )}

      <p className="mt-6 text-xs font-bold tracking-[0.15em] text-slate-500">DOWNLOAD THE APP</p>
      <div className="mt-3 flex flex-wrap justify-center gap-3">
        <StoreButton icon={Play} small="GET IT ON" big="Google Play" />
        <StoreButton icon={Smartphone} small="Download on the" big="App Store" />
      </div>
    </div>
  );
}
