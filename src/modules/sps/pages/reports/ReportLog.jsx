import { Badge, Card, Table } from '../../components/ui';
import { fmtDateTime } from '../../lib/utils';

export default function ReportLog({ db }) {
  return (
    <Card bodyClass="">
      <Table rows={db.reportLog.map((r, i) => ({ ...r, id: `${r.reportId}-${i}` }))} empty="No reports generated yet"
        rowClass={(r) => (r.format !== 'view' && r.rows >= db.settings.largeExportRows ? 'bg-amber-50' : '')}
        columns={[
          { key: 'at', label: 'When', render: (r) => fmtDateTime(r.at) },
          { key: 'u', label: 'User', render: (r) => r.userName },
          { key: 'id', label: 'Report ID', render: (r) => <span className="font-mono text-xs">{r.reportId}</span> },
          { key: 'n', label: 'Report', render: (r) => r.reportName },
          { key: 'f', label: 'Format', render: (r) => <Badge tone={r.format === 'view' ? 'gray' : 'blue'}>{r.format === 'excel' ? 'Excel (.xlsx)' : r.format}</Badge> },
          { key: 'r', label: 'Rows', render: (r) => r.rows },
          { key: 'fl', label: 'Filters', render: (r) => r.filters },
          { key: 'cl', label: 'Classification', render: (r) => r.classification || '—' },
          { key: 'h', label: 'File hash (SHA-256)', render: (r) => <span className="font-mono text-[10px] break-all">{r.hash || '—'}</span> },
        ]} />
    </Card>
  );
}
