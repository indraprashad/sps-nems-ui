import { useState, useEffect } from 'react';
import { getOrCreateDeviceId } from '../../../../utils/offlineDb';

const useGpsCapture = (setForm) => {
  const [gpsLoading, setGpsLoading] = useState(false);
  const [pendingGps, setPendingGps] = useState(null);

  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      pos => setForm(f => ({
        ...f,
        gps_latitude: f.gps_latitude || pos.coords.latitude.toFixed(6),
        gps_longitude: f.gps_longitude || pos.coords.longitude.toFixed(6),
      })),
      () => { }
    );
  }, [setForm]);

  useEffect(() => {
    getOrCreateDeviceId().then(id => setForm(f => ({ ...f, device_id: id })));
  }, [setForm]);

  const captureGps = () => {
    if (!navigator.geolocation) return;
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      pos => {
        setPendingGps({
          gps_latitude: pos.coords.latitude.toFixed(6),
          gps_longitude: pos.coords.longitude.toFixed(6),
        });
        setGpsLoading(false);
      },
      () => setGpsLoading(false)
    );
  };

  const confirmGpsUpdate = () => {
    setForm(f => ({ ...f, ...pendingGps }));
    setPendingGps(null);
  };

  const cancelGpsUpdate = () => setPendingGps(null);

  return { gpsLoading, captureGps, pendingGps, confirmGpsUpdate, cancelGpsUpdate };
};

export default useGpsCapture;
