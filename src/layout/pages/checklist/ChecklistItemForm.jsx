import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowLeft } from 'lucide-react';
import { Sel, Btn, Field, Sk, Inp, Modal } from '../../../components/ui';
import { useRequireRole } from '../../../hooks/useRequireRole';
import {
  createChecklistItem, updateChecklistItem, getChecklistItem,
  listChecklistDomains, createChecklistDomain,
} from '../../../services/assessmentServices';
import { DOMAIN_LABELS, SCORE_LABELS, CHECKLIST_VERSION } from '../assessment/assessmentConstants';
import { ROLE_ADMIN } from '../users/userConstants';
import { APPLICABLE_TO_OPTIONS, EMPTY_SCORING_GUIDE } from './checklistConstants';

const Toggle = ({ checked, onChange }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${checked ? 'bg-red-500' : 'bg-gray-200'}`}
  >
    <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-200 ${checked ? 'translate-x-4' : 'translate-x-0'}`} />
  </button>
);

const Textarea = ({ value, onChange, placeholder, rows = 2 }) => (
  <textarea
    rows={rows}
    placeholder={placeholder}
    value={value}
    onChange={onChange}
    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-ink placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-forest-2/30 focus:border-forest-2 transition resize-y"
  />
);

const EMPTY = {
  domain: 'farm_premise',
  question_text: '',
  helper_text: '',
  applicable_to: 'all',
  is_critical: false,
  scoring_guide: EMPTY_SCORING_GUIDE,
};

const mergeScoringGuide = (item) => EMPTY_SCORING_GUIDE.map(band => {
  const found = item.scoring_guide?.find(g => g.score === band.score);
  return found ? { score: band.score, description: found.description ?? '', nc_action_required: found.nc_action_required ?? '' } : band;
});

const ChecklistItemForm = () => {
  useRequireRole({ allow: [ROLE_ADMIN] });
  const navigate = useNavigate();
  const { item_id } = useParams();
  const isEditing = !!item_id;

  const [form, setForm] = useState(EMPTY);
  const [usageCount, setUsageCount] = useState(null);
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [domains, setDomains] = useState([]);
  const [addDomainOpen, setAddDomainOpen] = useState(false);
  const [newDomainLabel, setNewDomainLabel] = useState('');
  const [addingDomain, setAddingDomain] = useState(false);

  const activeDomains = useMemo(() => domains.filter(d => d.is_active), [domains]);
  const domainLabel = (code) => domains.find(d => d.code === code)?.display_label ?? DOMAIN_LABELS[code] ?? code;

  const fetchDomains = useCallback(async () => {
    try {
      const res = await listChecklistDomains({ active_only: false });
      setDomains(res.data ?? []);
    } catch {
        // ApiUtils already showed the error.
    }
  }, []);

  useEffect(() => { fetchDomains(); }, [fetchDomains]);

  useEffect(() => {
    if (isEditing || activeDomains.length === 0) return;
    if (!activeDomains.some(d => d.code === form.domain)) {
      setForm(f => ({ ...f, domain: activeDomains[0].code }));
    }
  }, [activeDomains, isEditing, form.domain]);

  const handleAddDomain = async () => {
    const label = newDomainLabel.trim();
    if (!label) return;
    setAddingDomain(true);
    try {
      const res = await createChecklistDomain({ display_label: label });
      await fetchDomains();
      if (res.data?.code) setForm(f => ({ ...f, domain: res.data.code }));
      setNewDomainLabel('');
      setAddDomainOpen(false);
    } catch {
        // ApiUtils already showed the error.
    } finally {
      setAddingDomain(false);
    }
  };

  useEffect(() => {
    if (!isEditing) return;
    let ignore = false;
    setLoading(true);
    getChecklistItem(item_id, CHECKLIST_VERSION)
      .then(res => {
        if (ignore) return;
        const item = res.data;
        setForm({
          domain: item.domain,
          question_text: item.question_text ?? '',
          helper_text: item.helper_text ?? '',
          applicable_to: item.applicable_to ?? 'all',
          is_critical: !!item.is_critical,
          scoring_guide: mergeScoringGuide(item),
        });
        setUsageCount(item.usage_count ?? 0);
      })
      .catch(() => { })
      .finally(() => { if (!ignore) setLoading(false); });
    return () => { ignore = true; };
  }, [isEditing, item_id]);

  const set = key => val => setForm(f => ({ ...f, [key]: val }));

  const setBand = (score, field, value) => setForm(f => ({
    ...f,
    scoring_guide: f.scoring_guide.map(g => g.score === score ? { ...g, [field]: value } : g),
  }));

  const isValid = form.question_text.trim() &&
    form.scoring_guide.every(g => g.description.trim());

  const handleSubmit = async () => {
    setSaving(true);
    try {
      const payload = {
        question_text: form.question_text.trim(),
        helper_text: form.helper_text.trim() || null,
        applicable_to: form.applicable_to,
        is_critical: form.is_critical,
        scoring_guide: form.scoring_guide,
      };
      isEditing
        ? await updateChecklistItem(item_id, payload, CHECKLIST_VERSION)
        : await createChecklistItem({ ...payload, domain: form.domain }, CHECKLIST_VERSION);
      navigate('/checklist');
    } catch {
        // ApiUtils already showed the error.
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex-1 min-h-full bg-sage p-4 lg:p-8 overflow-auto font-sans">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="w-full space-y-4">

        <div className="bg-white rounded-xl p-5 flex items-center gap-3">
          <button
            onClick={() => navigate('/checklist')}
            aria-label="Back to checklist"
            className="shrink-0 flex items-center justify-center w-9 h-9 rounded-xl bg-gray-100 hover:bg-forest-2 text-gray-500 hover:text-white transition-all duration-200"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h2 className="text-2xl font-bold text-ink">{isEditing ? `Edit Checklist Item — ${item_id}` : 'Add Checklist Item'}</h2>
            <p className="text-sm text-gray-400 mt-0.5">
              {isEditing ? 'Domain and sequence order cannot be changed' : 'The server assigns the item ID once created'}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 space-y-4">
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }, (_, i) => `sk-${i}`).map(k => <Sk key={k} className="h-10 rounded-lg" />)}
            </div>
          ) : (
            <>
              {isEditing && usageCount > 0 && (
                <p className="text-xs text-amber-600 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
                  Referenced by {usageCount} existing assessment record{usageCount === 1 ? '' : 's'} — it can be edited, but cannot be deleted while in use.
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Domain" required>
                  {isEditing ? (
                    <p className="text-sm text-ink font-medium py-2">{domainLabel(form.domain)}</p>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Sel value={form.domain} onChange={set('domain')} className="w-full">
                        {activeDomains.map(d => (
                          <option key={d.code} value={d.code}>{d.display_label}</option>
                        ))}
                      </Sel>
                      <button
                        type="button"
                        onClick={() => setAddDomainOpen(true)}
                        className="shrink-0 px-3 py-2 rounded-lg text-xs font-semibold text-forest-2 border border-forest-2/30 hover:bg-forest-2/10 transition-colors whitespace-nowrap"
                      >
                        Add Domain
                      </button>
                    </div>
                  )}
                </Field>
                <Field label="Applicable To" required>
                  <Sel value={form.applicable_to} onChange={set('applicable_to')} className="w-full">
                    {APPLICABLE_TO_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </Sel>
                </Field>
              </div>

              <Field label="Question Text" required>
                <Textarea
                  placeholder="e.g. Have a biosecurity signboard at the entrance of the farm"
                  value={form.question_text}
                  onChange={e => set('question_text')(e.target.value)}
                />
              </Field>

              <Field label="Helper Text">
                <Textarea
                  placeholder="Optional guidance shown to the inspector alongside the question"
                  value={form.helper_text}
                  onChange={e => set('helper_text')(e.target.value)}
                />
              </Field>

              <div className="flex items-center justify-between p-3 rounded-lg bg-gray-50 border border-gray-100">
                <div>
                  <p className="text-sm font-semibold text-ink">Critical Item</p>
                  <p className="text-xs text-gray-400">Low scores on critical items automatically elevate the risk rating.</p>
                </div>
                <Toggle checked={form.is_critical} onChange={set('is_critical')} />
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-gray-500">Scoring Guide<span className="text-red-400 ml-0.5">*</span></p>
                <div className="space-y-2">
                  {form.scoring_guide.map(band => (
                    <div key={band.score} className="grid grid-cols-1 sm:grid-cols-[100px_1fr_1fr] gap-2 p-3 rounded-lg border border-gray-100">
                      <div className="flex sm:flex-col items-center sm:items-start gap-1 sm:gap-0 pt-1">
                        <span className="text-sm font-bold text-ink">{band.score}</span>
                        <span className="text-xs text-gray-400">{SCORE_LABELS[band.score]}</span>
                      </div>
                      <Textarea
                        rows={2}
                        placeholder="Description"
                        value={band.description}
                        onChange={e => setBand(band.score, 'description', e.target.value)}
                      />
                      <Textarea
                        rows={2}
                        placeholder="NC action required (optional)"
                        value={band.nc_action_required}
                        onChange={e => setBand(band.score, 'nc_action_required', e.target.value)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="bg-white rounded-xl px-6 py-4 flex items-center justify-between gap-3">
          <Btn variant="outline" disabled={saving} onClick={() => navigate('/checklist')}>Cancel</Btn>
          <Btn loading={saving} disabled={loading || !isValid} onClick={handleSubmit}>
            {isEditing ? 'Save Changes' : 'Create Item'}
          </Btn>
        </div>

      </motion.div>

      <Modal
        open={addDomainOpen}
        onClose={() => setAddDomainOpen(false)}
        title="Add Domain"
        subtitle="Appended to the end of the checklist"
        footer={
          <>
            <Btn variant="outline" disabled={addingDomain} onClick={() => setAddDomainOpen(false)}>Cancel</Btn>
            <Btn loading={addingDomain} disabled={!newDomainLabel.trim()} onClick={handleAddDomain}>Add</Btn>
          </>
        }
      >
        <Field label="Domain Name" required>
          <Inp
            autoFocus
            placeholder="e.g. Waste Management"
            value={newDomainLabel}
            onChange={e => setNewDomainLabel(e.target.value)}
          />
        </Field>
        <p className="text-xs text-amber-600 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
          This changes the overall biosecurity score&apos;s divisor — assessments taken before and after are no longer directly comparable.
        </p>
      </Modal>
    </div>
  );
};

export default ChecklistItemForm;
