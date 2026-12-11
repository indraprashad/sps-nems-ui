import { Loader2, MapPin } from 'lucide-react';
import { Inp, Sel, Field } from './ui';
import { ASSESSMENT_TYPES } from '../assessmentConstants';
import { DZONGKHAGS } from '../../../../constants/locationConstants';
import FarmDetailsSection from './FarmDetailsSection';

const NEW_ASSESSMENT_TYPES = ASSESSMENT_TYPES
  .filter(t => t.value !== 'follow_up' && t.value !== 'new_assessment');

const Section = ({ title, children }) => (
  <div className="space-y-3">
    <p className="text-xs font-bold text-forest-2 uppercase tracking-widest">{title}</p>
    {children}
  </div>
);

const AssessmentBasicForm = ({ form, onChange, gpsLoading, onCaptureGps, initialFarm = null, hideToggle = false }) => {
  const s = key => val => onChange({ ...form, [key]: val });

  return (
    <div className="space-y-5">
      <Section title="Farm Details">
        <FarmDetailsSection form={form} onChange={onChange} initialFarm={initialFarm} hideToggle={hideToggle} />
      </Section>

      <Section title="Assessment Info">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Assessment Type" required>
            <Sel value={form.assessment_type} onChange={s('assessment_type')} className="w-full">
              {NEW_ASSESSMENT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </Sel>
          </Field>
          <Field label="Inspector Office">
            <Sel value={form.inspector_office} onChange={s('inspector_office')} className="w-full">
              <option value="">Select Dzongkhag</option>
              {DZONGKHAGS.map(d => <option key={d} value={d}>{d}</option>)}
            </Sel>
          </Field>
          <Field label="Assessed On" required>
            <Inp
              type="datetime-local"
              value={form.assessed_at}
              onChange={e => s('assessed_at')(e.target.value)}
            />
          </Field>
          <Field label="Animals Present">
            <Inp
              type="number" min="0" placeholder="0"
              value={form.animals_present}
              onChange={e => s('animals_present')(e.target.value)}
            />
          </Field>
        </div>
      </Section>

      <Section title="GPS Coordinates">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Latitude">
            <Inp
              type="number" step="any" min="-90" max="90" placeholder="e.g. 27.4712"
              value={form.gps_latitude}
              onChange={e => s('gps_latitude')(e.target.value)}
              className={form.gps_latitude !== '' && (Number(form.gps_latitude) < -90 || Number(form.gps_latitude) > 90) ? 'border-red-400 focus:border-red-400' : ''}
            />
            {form.gps_latitude !== '' && (Number(form.gps_latitude) < -90 || Number(form.gps_latitude) > 90) && (
              <p className="text-xs text-red-500 mt-1">Must be between -90 and 90</p>
            )}
          </Field>
          <Field label="Longitude">
            <div className="flex gap-2">
              <Inp
                type="number" step="any" min="-180" max="180" placeholder="e.g. 89.6339"
                value={form.gps_longitude}
                onChange={e => s('gps_longitude')(e.target.value)}
                className={form.gps_longitude !== '' && (Number(form.gps_longitude) < -180 || Number(form.gps_longitude) > 180) ? 'border-red-400 focus:border-red-400' : ''}
              />
              <button
                type="button"
                onClick={onCaptureGps}
                disabled={gpsLoading}
                aria-label="Capture current GPS location"
                title="Capture current location"
                className="shrink-0 px-3 rounded-lg border border-forest-2 text-forest-2 hover:bg-forest-2 hover:text-white transition-colors disabled:opacity-40"
              >
                {gpsLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <MapPin className="w-4 h-4" />}
              </button>
            </div>
            {form.gps_longitude !== '' && (Number(form.gps_longitude) < -180 || Number(form.gps_longitude) > 180) && (
              <p className="text-xs text-red-500 mt-1">Must be between -180 and 180</p>
            )}
          </Field>
        </div>
        {form.gps_latitude && form.gps_longitude
          && Math.abs(Number(form.gps_latitude)) <= 90 && Math.abs(Number(form.gps_longitude)) <= 180 && (
            <p className="text-xs text-forest-2 font-medium">
              Location captured: {form.gps_latitude}, {form.gps_longitude}
            </p>
          )}
      </Section>
    </div>
  );
};

export default AssessmentBasicForm;
