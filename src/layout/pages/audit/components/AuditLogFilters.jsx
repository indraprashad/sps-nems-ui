import { Inp, Sel, Field } from './ui';
import { AUDIT_EVENT_TYPES, humanizeEventType } from '../auditConstants';

const AuditLogFilters = ({
  eventType, dateFrom, dateTo,
  onEventTypeChange, onDateFromChange, onDateToChange,
}) => (
  <div className="bg-white p-4 rounded-xl grid grid-cols-1 sm:grid-cols-3 gap-3">
    <Field label="Event Type">
      <Sel value={eventType} onChange={onEventTypeChange} className="w-full">
        <option value="">All Events</option>
        {AUDIT_EVENT_TYPES.map(t => <option key={t} value={t}>{humanizeEventType(t)}</option>)}
      </Sel>
    </Field>
    <Field label="From">
      <Inp type="date" value={dateFrom} onChange={e => onDateFromChange(e.target.value)} />
    </Field>
    <Field label="To">
      <Inp type="date" value={dateTo} onChange={e => onDateToChange(e.target.value)} />
    </Field>
  </div>
);

export default AuditLogFilters;
