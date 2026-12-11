import { useCallback, useEffect, useState } from 'react';

const getElement = () => document.querySelector('pwa-install');

export const usePwaInstall = () => {
    const [isInstallable, setIsInstallable] = useState(false);
    const [isInstalled, setIsInstalled] = useState(false);

    useEffect(() => {
        let el = null;
        let observer = null;

        const handleAvailable = (e) => {
            if (e.detail?.isInstalled) {
                setIsInstalled(true);
                setIsInstallable(false);
            } else {
                setIsInstallable(true);
            }
        };
        const handleSuccess = () => {
            setIsInstalled(true);
            setIsInstallable(false);
        };

        const attach = (element) => {
            el = element;
            if (el.isUnderStandaloneMode) setIsInstalled(true);
            if (el.isInstallAvailable) setIsInstallable(true);
            el.addEventListener('pwa-install-available-event', handleAvailable);
            el.addEventListener('pwa-install-success-event', handleSuccess);
        };

        const existing = getElement();
        if (existing) {
            attach(existing);
        } else {
            observer = new MutationObserver(() => {
                const found = getElement();
                if (found) {
                    observer.disconnect();
                    observer = null;
                    attach(found);
                }
            });
            observer.observe(document.body, { childList: true, subtree: true });
        }

        return () => {
            observer?.disconnect();
            el?.removeEventListener('pwa-install-available-event', handleAvailable);
            el?.removeEventListener('pwa-install-success-event', handleSuccess);
        };
    }, []);

    const promptInstall = useCallback(() => {
        getElement()?.showDialog();
    }, []);

    return { isInstallable, isInstalled, promptInstall };
};
