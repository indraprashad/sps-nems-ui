import { useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { useAction, useStore } from '../../store/StoreContext';
import { importMigrated, MIGRATION_COLUMNS, MIGRATION_SAMPLE, validateMigrationRows } from '../../actions/migration';
import { csvObjects } from '../../lib/csv';
import { downloadBytes, escapeCell, fmtDateTime } from '../../lib/utils';
import { Alert, Badge, Button, Card, ConfirmDialog, PageHeader, Table } from '../../components/ui';

/** Legacy register import (FRD 6.2, ToR 3.1.6): upload, validate, preview, import, reconcile. */
export default function DataMigration() {
  const { db } = useStore();
  const act = useAction();
  const [file, setFile] = useState(null);
  const [rows, setRows] = useState([]);
  const [check, setCheck] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState(null);

  const sample = () => downloadBytes('sps-legacy-register-template.csv',
    `\uFEFF${MIGRATION_SAMPLE.map((r) => r.map(escapeCell).join(',')).join('\r\n')}`, 'text/csv;charset=utf-8');

  const onFile = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const parsed = csvObjects(await f.text());
    const missing = MIGRATION_COLUMNS.filter((c) => !(parsed[0] && c in parsed[0]));
    setFile(f.name);
    setRows(parsed);
    setDone(null);
    setCheck(missing.length && parsed.length ? { valid: [], errors: [{ rowNo: 1, ref: 'Header', messages: [`Missing column(s): ${missing.join(', ')}`] }] } : validateMigrationRows(db, parsed));
  };

  const doImport = () => {
    const res = act(importMigrated, [file, rows]);
    setConfirm(false);
    if (res.ok) { setDone(res.result); setCheck(null); setRows([]); }
  };

  return (
    <div>
      <PageHeader title="Data Migration" subtitle="Import enquiries from the legacy spreadsheet register. Imported records are flagged as migrated and kept out of response-time statistics."
        actions={<Button variant="secondary" icon={Download} onClick={sample}>Download template</Button>} />
      <Card title="1. Choose the file" className="mb-4">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-slate-400 px-4 py-3 text-sm hover:bg-slate-50">
          <Upload size={16} aria-hidden="true" /> {file || 'Choose a CSV file (UTF-8)'}
          <input type="file" accept=".csv,text/csv" className="sr-only" onChange={onFile} />
        </label>
        <p className="mt-2 text-xs text-slate-600">Columns: {MIGRATION_COLUMNS.join(', ')}. Names must match active master values (name or code). Save an Excel sheet as “CSV UTF-8”.</p>
      </Card>

      {check && (
        <Card title="2. Validation" className="mb-4">
          <div className="mb-3 flex flex-wrap gap-2 text-sm">
            <Badge tone="gray">{rows.length} row(s) in file</Badge>
            <Badge tone="green">{check.valid.length} valid</Badge>
            <Badge tone={check.errors.length ? 'red' : 'gray'}>{check.errors.length} with errors</Badge>
          </div>
          {check.errors.length > 0 && (
            <Table label="Rows with errors" rows={check.errors.map((e) => ({ ...e, id: e.rowNo }))} columns={[
              { key: 'r', label: 'Row', render: (e) => e.rowNo },
              { key: 'ref', label: 'Legacy reference', render: (e) => e.ref },
              { key: 'm', label: 'Problems', render: (e) => <ul className="list-disc pl-4 text-xs text-red-800">{e.messages.map((m) => <li key={m}>{m}</li>)}</ul> },
            ]} />
          )}
          <div className="mt-4 flex items-center gap-3">
            <Button disabled={!check.valid.length} onClick={() => setConfirm(true)}>Import {check.valid.length} valid row(s)</Button>
            {check.errors.length > 0 && <span className="text-xs text-slate-600">Rows with errors are skipped. Fix them in the file and import again.</span>}
          </div>
        </Card>
      )}

      {done && (
        <Alert tone="green" className="mb-4">
          Reconciliation: {done.rowsInFile} row(s) in {done.file} = {done.imported} imported + {done.rejected} rejected.
          Batch {done.batch}. Each record keeps its source file and row number.
        </Alert>
      )}

      <Card title="Import history" bodyClass="">
        <Table label="Import history" rows={db.migrations.map((m) => ({ ...m, id: m.batch }))} empty="No imports yet" columns={[
          { key: 'a', label: 'When', render: (m) => fmtDateTime(m.at) },
          { key: 'f', label: 'File', render: (m) => m.file },
          { key: 'n', label: 'Rows in file', render: (m) => m.rowsInFile },
          { key: 'i', label: 'Imported', render: (m) => m.imported },
          { key: 'r', label: 'Rejected', render: (m) => m.rejected },
          { key: 'b', label: 'Batch', render: (m) => <span className="font-mono text-xs">{m.batch}</span> },
        ]} />
      </Card>

      <ConfirmDialog open={confirm} title="Import legacy records?" confirmLabel="Import"
        message="These records will be added to the register as migrated records. This cannot be undone from the UI."
        rows={[['File', file || ''], ['Valid rows', String(check?.valid.length ?? 0)], ['Skipped rows', String(check?.errors.length ?? 0)]]}
        onConfirm={doImport} onCancel={() => setConfirm(false)} />
    </div>
  );
}
