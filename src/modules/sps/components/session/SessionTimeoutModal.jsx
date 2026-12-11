import { Clock, LogOut } from 'lucide-react';
import { Button, Modal } from '../ui';

/** Warning shown 60 seconds before an idle sign-out. */
export default function SessionTimeoutModal({ secondsLeft, idleMinutes, onStay, onSignOut }) {
  return (
    <Modal open={secondsLeft !== null} onClose={onStay} title="Your session is about to expire"
      footer={<>
        <Button variant="secondary" icon={LogOut} onClick={onSignOut}>Sign out now</Button>
        <Button icon={Clock} onClick={onStay} autoFocus>Stay signed in</Button>
      </>}>
      <div role="alertdialog" aria-live="assertive" aria-label="Session timeout warning" className="space-y-2">
        <p className="text-sm text-slate-700">
          You have been inactive for almost {idleMinutes} minutes. For security you will be signed out in
          {' '}<b className="tabular-nums">{secondsLeft}</b> second{secondsLeft === 1 ? '' : 's'}.
        </p>
        <p className="text-xs text-slate-500">Anything you were typing on an enquiry or follow-up form is kept as a draft.</p>
      </div>
    </Modal>
  );
}
