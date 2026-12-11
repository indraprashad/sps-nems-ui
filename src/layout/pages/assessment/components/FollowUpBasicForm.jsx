import { Loader2, MapPin } from 'lucide-react';
import { Inp, Sel, Field } from './ui';
import { DZONGKHAGS } from '../../../../constants/locationConstants';

const Section = ({ title, children }) => (
  <div className="space-y-3">
    <p className="text-xs font-bold text-forest-2 uppercase tracking-widest">{title}</p>
    {children}
  </div>
);

const FollowUpBasicForm = ({ form, onChange, gpsLoading, onCaptureGps }) => {
  const s = key => val => onChange(f => ({ ...f, [key]: val }));

  return (
    <div className="space-y-5">
      <Section title="Assessment Info">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
              type="number" step="any" placeholder="e.g. 27.4712"
              value={form.gps_latitude}
              onChange={e => s('gps_latitude')(e.target.value)}
            />
          </Field>
          <Field label="Longitude">
            <div className="flex gap-2">
              <Inp
                type="number" step="any" placeholder="e.g. 89.6339"
                value={form.gps_longitude}
                onChange={e => s('gps_longitude')(e.target.value)}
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
          </Field>
        </div>
        {form.gps_latitude && form.gps_longitude && (
          <p className="text-xs text-forest-2 font-medium">
            Location captured: {form.gps_latitude}, {form.gps_longitude}
          </p>
        )}
      </Section>
    </div>
  );
};

export default FollowUpBasicForm;
