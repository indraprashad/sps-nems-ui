import { useState, useEffect } from 'react';
import { getDzongkhags } from '../services/locationServices';

export const useDzongkhags = (enabled = true) => {
    const [dzongkhags, setDzongkhags] = useState([]);

    useEffect(() => {
        if (!enabled) return;
        let ignore = false;
        getDzongkhags().then(res => { if (!ignore) setDzongkhags(res.data ?? []); }).catch(() => { });
        return () => { ignore = true; };
    }, [enabled]);

    return dzongkhags;
};
