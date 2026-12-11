import { useState, useEffect, useCallback } from 'react';
import { Plus, ChevronUp, ChevronDown, Check, X, Pencil } from 'lucide-react';
import { Modal, Btn, Inp, Sk, Field } from '../../../../components/ui';
import { listChecklistDomains, createChecklistDomain, updateChecklistDomain } from '../../../../services/assessmentServices';

const DomainManagerModal = ({ open, onClose, onChanged }) => {
  const [domains, setDomains] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newLabel, setNewLabel] = useState('');
  const [adding, setAdding] = useState(false);
  const [editingCode, setEditingCode] = useState(null);
  const [editLabel, setEditLabel] = useState('');
  const [busyCode, setBusyCode] = useState(null);

  const fetchDomains = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listChecklistDomains({ active_only: false });
      setDomains((res.data ?? []).slice().sort((a, b) => a.sort_order - b.sort_order));
    } catch {
        // ApiUtils already showed the error.
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (open) fetchDomains(); }, [open, fetchDomains]);

  const handleAdd = async () => {
    const label = newLabel.trim();
    if (!label) return;
    setAdding(true);
    try {
      await createChecklistDomain({ display_label: label });
      setNewLabel('');
      await fetchDomains();
      onChanged?.();
    } catch {
        // ApiUtils already showed the error.
    } finally {
      setAdding(false);
    }
  };

  const startEdit = (d) => { setEditingCode(d.code); setEditLabel(d.display_label); };
  const cancelEdit = () => { setEditingCode(null); setEditLabel(''); };

  const saveEdit = async (code) => {
    const label = editLabel.trim();
    if (!label) return;
    setBusyCode(code);
    try {
      await updateChecklistDomain(code, { display_label: label });
      setEditingCode(null);
      await fetchDomains();
      onChanged?.();
    } catch {
        // ApiUtils already showed the error.
    } finally {
      setBusyCode(null);
    }
  };

  const toggleActive = async (d) => {
    setBusyCode(d.code);
    try {
      await updateChecklistDomain(d.code, { is_active: !d.is_active });
      await fetchDomains();
      onChanged?.();
    } catch {
        // ApiUtils already showed the error.
    } finally {
      setBusyCode(null);
    }
  };

  const move = async (index, dir) => {
    const current = domains[index];
    const target = domains[index + dir];
    if (!target) return;
    setBusyCode(current.code);
    try {
      await Promise.all([
        updateChecklistDomain(current.code, { sort_order: target.sort_order }),
        updateChecklistDomain(target.code, { sort_order: current.sort_order }),
      ]);
      await fetchDomains();
      onChanged?.();
    } catch {
        // ApiUtils already showed the error.
    } finally {
      setBusyCode(null);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Manage Domains"
      subtitle="The checklist's sections, in display order"
      size="lg"
      scrollBody
    >
      <div className="space-y-3">
        <Field label="Add Domain">
          <div className="flex items-center gap-2">
            <Inp
              placeholder="e.g. Waste Management"
              value={newLabel}
              onChange={e => setNewLabel(e.target.value)}
              disabled={adding}
              onKeyDown={e => e.key === 'Enter' && handleAdd()}
            />
            <Btn onClick={handleAdd} loading={adding} disabled={!newLabel.trim()}>
              <Plus className="w-4 h-4" /> Add
            </Btn>
          </div>
        </Field>
        <p className="text-xs text-amber-600 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
          Adding a domain changes the overall biosecurity score&apos;s divisor — assessments taken before and after are no longer directly comparable.
        </p>

        {loading ? (
          <div className="space-y-2 pt-1">
            {Array.from({ length: 4 }, (_, i) => `sk-${i}`).map(k => <Sk key={k} className="h-14 rounded-lg" />)}
          </div>
        ) : (
          <div className="divide-y divide-gray-100 pt-1">
            {domains.map((d, i) => (
              <div key={d.code} className="py-2.5 flex items-center gap-2">
                <div className="flex flex-col shrink-0">
                  <button
                    onClick={() => move(i, -1)}
                    disabled={i === 0 || !!busyCode}
                    className="text-gray-400 hover:text-forest-2 disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => move(i, 1)}
                    disabled={i === domains.length - 1 || !!busyCode}
                    className="text-gray-400 hover:text-forest-2 disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex-1 min-w-0">
                  {editingCode === d.code ? (
                    <div className="flex items-center gap-1.5">
                      <Inp
                        value={editLabel}
                        onChange={e => setEditLabel(e.target.value)}
                        autoFocus
                        className="flex-1"
                        onKeyDown={e => e.key === 'Enter' && saveEdit(d.code)}
                      />
                      <button onClick={() => saveEdit(d.code)} disabled={busyCode === d.code} className="p-1.5 rounded-lg text-forest-2 hover:bg-forest-2/10">
                        <Check className="w-4 h-4" />
                      </button>
                      <button onClick={cancelEdit} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <p className={`text-sm font-semibold truncate ${d.is_active ? 'text-ink' : 'text-gray-400 line-through'}`}>{d.display_label}</p>
                      <p className="text-xs text-gray-400 font-mono">{d.code} · {d.item_count} item{d.item_count === 1 ? '' : 's'}</p>
                    </>
                  )}
                </div>

                {editingCode !== d.code && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => toggleActive(d)}
                      disabled={busyCode === d.code}
                      title={d.is_active ? 'Deactivate' : 'Activate'}
                      className={`px-2.5 py-1 rounded text-xs font-semibold border transition-colors disabled:opacity-40 ${d.is_active ? 'text-gray-500 border-gray-300 hover:bg-gray-50' : 'text-forest-2 border-forest-2/30 hover:bg-forest-2/10'}`}
                    >
                      {d.is_active ? 'Active' : 'Inactive'}
                    </button>
                    <button onClick={() => startEdit(d)} className="p-1.5 rounded-lg text-gray-400 hover:text-forest-2 hover:bg-forest-2/10">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ))}
            {domains.length === 0 && <p className="text-center py-8 text-sm text-gray-400">No domains yet</p>}
          </div>
        )}
      </div>
    </Modal>
  );
};

export default DomainManagerModal;
