import { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePwaInstall } from '../../hooks/usePwaInstall';

const InstallBanner = () => {
    const { isInstallable, isInstalled, promptInstall } = usePwaInstall();
    const [dismissed, setDismissed] = useState(false);

    if (isInstalled || !isInstallable || dismissed) return null;

    return (
        <div className="flex items-center gap-2 px-4 py-2 text-sm bg-forest-2/10 border-b border-forest-2/20 text-forest-2">
            <Download className="w-4 h-4 shrink-0" />
            <span className="flex-1">Install this app on your device for quicker, offline-ready access.</span>
            <button
                onClick={promptInstall}
                className="shrink-0 px-3 py-1 rounded-full bg-forest-2 text-white font-medium hover:bg-forest-2/90 transition-colors"
            >
                Install
            </button>
            <button
                onClick={() => setDismissed(true)}
                aria-label="Dismiss"
                className="shrink-0 p-1 rounded-full hover:bg-forest-2/10"
            >
                <X className="w-3.5 h-3.5" />
            </button>
        </div>
    );
};

export default InstallBanner;
