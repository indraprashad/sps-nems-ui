import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { useAction, useStore } from '../../store/StoreContext';
import { updateTemplate } from '../../actions/templates';
import { renderTemplate, TEMPLATE_SAMPLE } from '../../lib/templates';
import { fmtDateTime } from '../../lib/utils';
import { Alert, Badge, Button, Card, Field, Input, Modal, PageHeader, Table, Textarea } from '../../components/ui';

function TemplateModal({ t, onClose }) {
  const { db } = useStore();
  const act = useAction();
  const [f, setF] = useState({ subject: t.subject, body: t.body, active: t.active });
  const [errors, setErrors] = useState({});
  const preview = renderTemplate({ ...db, templates: [{ ...t, ...f, active: true }] }, t.key, TEMPLATE_SAMPLE);
  const save = () => {
    const res = act(updateTemplate, [t.key, f], 'Template saved and logged');
    if (res.ok) onClose(); else setErrors(res.error.fields || {});
  };
  return (
    <Modal open onClose={onClose} wide title={`Edit template · ${t.key}`}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={save}>Save template</Button></>}>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          {t.channel === 'email' && (
            <Field label="Subject" required error={errors.subject}><Input value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} /></Field>
          )}
          <Field label="Message" required error={errors.body} hint={t.channel === 'sms' ? `${f.body.length}/160 characters` : undefined}>
            <Textarea rows={6} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} />
          </Field>
          <p className="text-xs text-slate-600">Placeholders you can use: {t.vars.length ? t.vars.map((v) => <code key={v} className="mr-1 rounded bg-slate-100 px-1">{`{{${v}}}`}</code>) : 'none'}</p>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} />
            Active (when off, the built-in default text is sent)
          </label>
        </div>
        <div>
          <h3 className="mb-2 text-xs font-semibold text-slate-700 uppercase">Preview with sample data</h3>
          <div className="rounded-md border border-slate-200 bg-slate-50 p-3 text-sm">
            {t.channel === 'email' && <p className="mb-2 font-medium text-slate-900">{preview.subject}</p>}
            <p className="whitespace-pre-wrap text-slate-700">{preview.body}</p>
          </div>
        </div>
      </div>
    </Modal>
  );
}

/** Notification templates master (ToR 3.1.4): email/SMS text kept as configuration. */
export default function NotificationTemplates() {
  const { db } = useStore();
  const [editing, setEditing] = useState(null);
  return (
    <div>
      <PageHeader title="Notification Templates" subtitle="Email and SMS text used by the system. Changes are validated, take effect immediately and are audited." />
      <Alert className="mb-4">Use <code>{'{{placeholder}}'}</code> markers for values filled in at send time. Unknown placeholders are rejected.</Alert>
      <Card bodyClass="">
        <Table label="Notification templates" rows={db.templates.map((t) => ({ ...t, id: t.key }))} columns={[
          { key: 'k', label: 'Template', render: (t) => <span className="font-mono text-xs">{t.key}</span> },
          { key: 'c', label: 'Channel', render: (t) => <Badge tone={t.channel === 'sms' ? 'violet' : 'blue'}>{t.channel.toUpperCase()}</Badge> },
          { key: 's', label: 'Subject / text', render: (t) => <div className="max-w-md"><div className="text-sm text-slate-900">{t.channel === 'email' ? t.subject : t.body}</div>{t.channel === 'email' && <div className="truncate text-xs text-slate-600">{t.body}</div>}</div> },
          { key: 'a', label: 'Status', render: (t) => <Badge tone={t.active ? 'green' : 'gray'}>{t.active ? 'Active' : 'Default text'}</Badge> },
          { key: 'u', label: 'Last changed', render: (t) => <span className="text-xs">{t.updatedAt ? `${fmtDateTime(t.updatedAt)} · ${t.updatedBy}` : 'Built-in'}</span> },
          { key: 'e', label: '', render: (t) => <Button size="sm" variant="secondary" icon={Pencil} onClick={() => setEditing(t)} aria-label={`Edit ${t.key}`}>Edit</Button> },
        ]} />
      </Card>
      {editing && <TemplateModal t={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
