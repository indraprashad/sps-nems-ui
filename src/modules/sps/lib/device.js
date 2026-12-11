import { deviceName } from './utils';

const KEY = 'sps-nems-device-id';

/** Stable per-browser device id (simulates the source device/IP the server would record). */
export function deviceId() {
  try {
    let id = localStorage.getItem(KEY);
    if (!id) {
      id = `DEV-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
      localStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    return 'DEV-UNKNOWN';
  }
}

export const sourceLabel = () => `${deviceId()} · ${typeof navigator === 'undefined' ? 'server' : deviceName()}`;
