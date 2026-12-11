import { Loader2, CheckCircle2, XCircle, Info } from 'lucide-react';
import { Inp, Sel, Field } from './ui';
import { FARM_TYPES, FARM_CATEGORIES } from '../assessmentConstants';

const NonRegisteredFarmSection = ({
  form, s, cidStatus, cidMessage, onCidChange,
  dzongkhags, gewogs, villages, onDzongkhag, onGewog,
}) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
    <Field label="Farmer CID/ Permit No" required>
      <div className="relative">
        <Inp
          placeholder="Farmer CID/ Permit No*"
          maxLength={11}
          value={form.farmer_cid ?? ''}
          onChange={e => onCidChange(e.target.value)}
          className={cidStatus === 'error' ? 'border-red-400 focus:border-red-400 focus:ring-red-400/30' : ''}
        />
        {cidStatus === 'loading' && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-forest-2" />}
        {cidStatus === 'verified' && <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-forest-2" />}
        {cidStatus === 'manual' && <Info className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-amber-400" />}
        {cidStatus === 'error' && <XCircle className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-red-400" />}
      </div>
      {cidStatus === 'manual' && <p className="text-xs text-amber-500 mt-1">{cidMessage}</p>}
      {cidStatus === 'error' && <p className="text-xs text-red-400 mt-1">{cidMessage}</p>}
    </Field>
    <Field label="Farmer Name" required>
      <Inp
        placeholder={cidStatus === 'loading' ? 'Looking up name…' : 'Full name'}
        value={form.farmer_name ?? ''}
        onChange={e => s('farmer_name')(e.target.value)}
        disabled={cidStatus === 'loading'}
      />
    </Field>
    <Field label="Farm Type" required>
      <Sel value={form.farm_type ?? ''} onChange={s('farm_type')} className="w-full">
        <option value="">Select type</option>
        {FARM_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
      </Sel>
    </Field>
    <Field label="Farm Category" required>
      <Sel value={form.farm_category ?? ''} onChange={s('farm_category')} className="w-full">
        <option value="">Select category</option>
        {FARM_CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
      </Sel>
    </Field>
    <Field label="Dzongkhag" required>
      <Sel value={form.dzongkhag_id ?? ''} onChange={onDzongkhag} className="w-full">
        <option value="">Select Dzongkhag</option>
        {dzongkhags.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
      </Sel>
    </Field>
    <Field label="Gewog" required>
      <Sel value={form.gewog_id ?? ''} onChange={onGewog} className="w-full" disabled={!form.dzongkhag_id || gewogs.length === 0}>
        <option value="">Select Gewog</option>
        {gewogs.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
      </Sel>
    </Field>
    <Field label="Village">
      <Sel value={form.village_id ?? ''} onChange={s('village_id')} className="w-full" disabled={!form.gewog_id || villages.length === 0}>
        <option value="">Select Village</option>
        {villages.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
      </Sel>
    </Field>
    <Field label="Mobile No" required>
      <Inp placeholder="8-digit number" maxLength={8} value={form.mobile_no ?? ''} onChange={e => s('mobile_no')(e.target.value)} />
    </Field>
  </div>
);

export default NonRegisteredFarmSection;
