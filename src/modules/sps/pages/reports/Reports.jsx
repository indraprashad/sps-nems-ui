import { useMemo, useState } from 'react';
import { FileDown, FileSpreadsheet, FileText, Printer, Play } from 'lucide-react';
import { useStore } from '../../store/StoreContext';
import { useToast } from '../../components/Toast';
import { can, canExportClass, canPrintClass, highestClassLabel, visibleEnquiries } from '../../lib/permissions';
import { label, options } from '../../lib/masters';
import { cls, fmtDateTime, nowIso, randomToken } from '../../lib/utils';
import { logReport } from '../../actions/reports';
import { Alert, Button, Card, Field, Input, PageHeader, Select, Tabs } from '../../components/ui';
import { REPORTS } from './reportDefs';
import { exportCsv, exportPdf, exportXlsx } from './exporters';
import ReportTable from './ReportTable';
import ReportLog from './ReportLog';

const EMPTY = { from: '', to: '', status: '', originId: '', categoryId: '', countryId: '' };

export default function Reports() {
  const { db, me, run } = useStore();
  const toast = useToast();
  const [tab, setTab] = useState('run');
  const [key, setKey] = useState(REPORTS[0].key);
  const [f, setF] = useState(EMPTY);
  const [result, setResult] = useState(null);
  const def = REPORTS.find((r) => r.key === key);
  const fullExport = can(me, 'reports.exportFull');
  const canExport = fullExport || def.summaryLevel;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const filterText = useMemo(() => {
    const parts = [];
    if (f.from || f.to) parts.push(`Date ${f.from || '…'} to ${f.to || '…'}`);
    if (f.status) parts.push(`Status ${f.status}`);
    if (f.originId) parts.push(`Origin ${label(db, f.originId)}`);
    if (f.categoryId) parts.push(`Category ${label(db, f.categoryId)}`);
    if (f.countryId) parts.push(`Country ${label(db, f.countryId)}`);
    return parts.join('; ') || 'None';
  }, [f, db]);

  const generate = () => {
    const base = visibleEnquiries(db, me).filter((e) => e.status !== 'DRAFT'
      && (!f.from || e.date >= f.from) && (!f.to || e.date <= f.to) && (!f.status || e.status === f.status)
      && (!f.originId || e.originId === f.originId) && (!f.categoryId || e.categoryId === f.categoryId)
      && (!f.countryId || e.countryRaisingId === f.countryId || e.countryReceivingId === f.countryId));
    const rows = def.rows(db, base);
    const meta = {
      reportId: `RPT-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${randomToken(5)}`,
      reportName: def.name, user: `${me.name} (${me.empId})`, generatedAt: fmtDateTime(nowIso()), dataAsOf: fmtDateTime(nowIso()),
      filters: filterText, classification: highestClassLabel(db, base),
    };
    setResult({ key, rows, cols: def.cols(db), meta, base });
    run(logReport, { reportId: meta.reportId, reportName: def.name, format: 'view', rows: rows.length, filters: filterText, hash: null });
  };

  // Export only what this user may export under the classification rules (NFR 1.2.1e).
  const exportPayload = () => {
    const allowed = result.base.filter((e) => canExportClass(db, me, e));
    const rows = def.rows(db, allowed);
    const excluded = result.base.length - allowed.length;
    return { ...result, rows, meta: { ...result.meta, classification: highestClassLabel(db, allowed), excluded } };
  };
  const doExport = async (format) => {
    const payload = exportPayload();
    const fn = { excel: exportXlsx, pdf: exportPdf, csv: exportCsv }[format];
    const hash = await fn(payload);
    run(logReport, { reportId: payload.meta.reportId, reportName: def.name, format, rows: payload.rows.length, filters: payload.meta.filters, hash, classification: payload.meta.classification });
    toast(`${format === 'excel' ? 'Excel (.xlsx)' : format.toUpperCase()} downloaded and logged with its SHA-256 file hash${payload.meta.excluded ? ` (${payload.meta.excluded} restricted record(s) left out)` : ''}`, 'green');
  };
  const printBlocked = result && result.base.some((e) => !canPrintClass(db, me, e));
  const doPrint = () => {
    run(logReport, { reportId: result.meta.reportId, reportName: def.name, format: 'print', rows: result.rows.length, filters: result.meta.filters, hash: null, classification: result.meta.classification });
    setTimeout(() => window.print(), 50);
  };

  return (
    <div>
      <div className="no-print">
        <PageHeader title="Reports" subtitle="Generate, sort, print and export predefined SPS enquiry reports." />
        {can(me, 'audit') && <Tabs value={tab} onChange={setTab} tabs={[{ value: 'run', label: 'Generate' }, { value: 'log', label: 'Report & export log', count: db.reportLog.length }]} />}
      </div>
      {tab === 'log' ? <ReportLog db={db} /> : (
        <>
          <div className="no-print grid gap-4 lg:grid-cols-[280px_1fr]">
            <Card title="Report type" bodyClass="p-2">
              {REPORTS.map((r) => (
                <button key={r.key} type="button" onClick={() => { setKey(r.key); setResult(null); }}
                  className={cls('block w-full rounded-md px-3 py-2 text-left text-sm', key === r.key ? 'bg-emerald-50 font-medium text-emerald-800' : 'text-slate-700 hover:bg-slate-50')}>
                  {r.name}
                </button>
              ))}
            </Card>
            <Card title={def.name}>
              <p className="mb-3 text-sm text-slate-500">{def.desc}</p>
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Date from"><Input type="date" value={f.from} onChange={set('from')} /></Field>
                <Field label="Date to"><Input type="date" value={f.to} onChange={set('to')} /></Field>
                <Field label="Status"><Select options={[{ value: 'OPEN', label: 'Open' }, { value: 'CLOSED', label: 'Closed' }]} value={f.status} onChange={set('status')} placeholder="All" /></Field>
                <Field label="Origin"><Select options={options(db, 'origin')} value={f.originId} onChange={set('originId')} placeholder="All" /></Field>
                <Field label="Category"><Select options={options(db, 'category')} value={f.categoryId} onChange={set('categoryId')} placeholder="All" /></Field>
                <Field label="Country"><Select options={options(db, 'country')} value={f.countryId} onChange={set('countryId')} placeholder="All" /></Field>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button icon={Play} onClick={generate}>Generate</Button>
                <Button variant="secondary" icon={FileSpreadsheet} disabled={!result || !canExport} onClick={() => doExport('excel')}>Export Excel</Button>
                <Button variant="secondary" icon={FileText} disabled={!result || !canExport} onClick={() => doExport('pdf')}>Export PDF</Button>
                <Button variant="ghost" icon={FileDown} disabled={!result || !canExport} onClick={() => doExport('csv')}>CSV</Button>
                <Button variant="ghost" icon={Printer} disabled={!result || !canExport || printBlocked} onClick={doPrint}>Print</Button>
              </div>
              {printBlocked && <Alert tone="amber" className="mt-3">This report includes records whose classification you may not print. Use Export instead; restricted records are left out of exports.</Alert>}
              {!canExport && <Alert tone="amber" className="mt-3">Read-only users are limited to summary-level exports. Use the “SPS Enquiry Summary Report” to export.</Alert>}
            </Card>
          </div>
          {result && result.key === key && <ReportTable result={result} />}
        </>
      )}
    </div>
  );
}
