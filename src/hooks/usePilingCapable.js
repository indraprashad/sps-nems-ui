import { useEffect, useState } from 'react';

const QUERY = '(min-width: 860px) and (min-height: 560px)';

// Full-page section piling needs room to breathe; narrow/short viewports fall back to normal scrolling.
export const usePilingCapable = () => {
    const [capable, setCapable] = useState(() => window.matchMedia(QUERY).matches);

    useEffect(() => {
        const mql = window.matchMedia(QUERY);
        const handler = e => setCapable(e.matches);
        mql.addEventListener('change', handler);
        return () => mql.removeEventListener('change', handler);
    }, []);

    return capable;
};
