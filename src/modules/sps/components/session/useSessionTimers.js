import { useCallback, useEffect, useRef, useState } from 'react';

const WARN_SECONDS = 60;
const ACTIVITY_EVENTS = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];

/**
 * Idle + absolute session timeouts (FRD 5.2.3.2 BL19, NFR App. V #4).
 * Returns the seconds left while the warning is showing (else null) and a
 * `stay()` callback. Activity resets the idle clock only while no warning is
 * up, so a stray mouse move doesn't silently dismiss it.
 */
export default function useSessionTimers({ idleMinutes, expiresAt, onExpire }) {
  const last = useRef(Date.now());
  const [secondsLeft, setSecondsLeft] = useState(null);
  const warning = useRef(false);
  const expire = useRef(onExpire);
  expire.current = onExpire;

  const stay = useCallback(() => {
    last.current = Date.now();
    warning.current = false;
    setSecondsLeft(null);
  }, []);

  useEffect(() => {
    const touch = () => { if (!warning.current) last.current = Date.now(); };
    ACTIVITY_EVENTS.forEach((e) => window.addEventListener(e, touch, { passive: true }));
    const timer = setInterval(() => {
      const now = Date.now();
      if (expiresAt && new Date(expiresAt).getTime() <= now) {
        expire.current('absolute');
        return;
      }
      const left = Math.round(idleMinutes * 60 - (now - last.current) / 1000);
      if (left <= 0) {
        expire.current('idle');
      } else if (left <= WARN_SECONDS) {
        warning.current = true;
        setSecondsLeft(left);
      }
    }, 1000);
    return () => {
      ACTIVITY_EVENTS.forEach((e) => window.removeEventListener(e, touch));
      clearInterval(timer);
    };
  }, [idleMinutes, expiresAt]);

  return { secondsLeft, stay };
}
