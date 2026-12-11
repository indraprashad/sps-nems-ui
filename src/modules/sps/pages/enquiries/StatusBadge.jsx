import { Badge } from '../../components/ui';

export default function StatusBadge({ e }) {
  return (
    <span className="inline-flex flex-wrap gap-1">
      {e.status === 'DRAFT' && <Badge tone="gray">Draft</Badge>}
      {e.status === 'OPEN' && <Badge tone="green">Open</Badge>}
      {e.status === 'CLOSED' && <Badge tone="blue">Closed</Badge>}
      {e.archived && <Badge tone="violet">Archived</Badge>}
      {e.reopenCount > 0 && <Badge tone="amber">Reopened ×{e.reopenCount}</Badge>}
      {e.migrated && <Badge tone="gray">Migrated</Badge>}
    </span>
  );
}
