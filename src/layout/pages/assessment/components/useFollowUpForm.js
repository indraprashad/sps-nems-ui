import { useState, useEffect } from 'react';
import { toDateTimeLocalValue } from '../assessmentUtils';
import useGpsCapture from './useGpsCapture';

const EMPTY_FORM = {
  inspector_office: '',
  assessed_at: toDateTimeLocalValue(new Date()),
  gps_latitude: '',
  gps_longitude: '',
  animals_present: '',
  device_id: '',
};

const useFollowUpForm = (parent) => {
  const [form, setForm] = useState(EMPTY_FORM);
  const { gpsLoading, captureGps, pendingGps, confirmGpsUpdate, cancelGpsUpdate } = useGpsCapture(setForm);

  useEffect(() => {
    if (!parent) return;
    setForm(f => ({
      ...f,
      inspector_office: parent.inspector_office ?? f.inspector_office,
      animals_present: parent.animals_present != null ? String(parent.animals_present) : f.animals_present,
    }));
  }, [parent]);

  return { form, setForm, gpsLoading, captureGps, pendingGps, confirmGpsUpdate, cancelGpsUpdate };
};

export default useFollowUpForm;
