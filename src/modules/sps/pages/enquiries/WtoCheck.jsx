import { useState } from 'react';
import { SearchCheck } from 'lucide-react';
import { lookupWtoNotification } from '../../data/wtoNotifications';
import { validateWtoSymbol, fmtDate } from '../../lib/utils';
import { Alert, Button } from '../../components/ui';

/** "Check in WTO ePing" — verifies the notification symbol against the (simulated) WTO record (FRD 5.3.4 BL21). */
export default function WtoCheck({ symbol }) {
  const [result, setResult] = useState(null);
  const formatError = symbol ? validateWtoSymbol(symbol) : 'Enter a notification number first';
  const check = () => setResult(lookupWtoNotification(symbol));
  const stale = result && result.symbol !== symbol?.trim();
  return (
    <div className="mt-2">
      <Button size="sm" variant="secondary" icon={SearchCheck} disabled={!!formatError} onClick={check}>Check in WTO ePing</Button>
      <div aria-live="polite">
        {result && !stale && (result.found ? (
          <Alert tone="green" className="mt-2">
            <b>{result.symbol}</b> · {result.member}: {result.title}. Products: {result.products}. Distributed {fmtDate(result.distributedOn)}.
            {' '}{result.commentDeadline
              ? `Comment deadline ${fmtDate(result.commentDeadline)} (${result.commentPeriodOpen ? 'open' : 'closed'}).`
              : 'No comment period.'}
          </Alert>
        ) : (
          <Alert tone="amber" className="mt-2">{result.message} Check the symbol, or continue if the notification is not yet published.</Alert>
        ))}
      </div>
    </div>
  );
}
