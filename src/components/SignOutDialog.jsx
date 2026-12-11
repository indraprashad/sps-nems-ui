import { useEffect, useState } from 'react';
import ConfirmDialog from '../common/ConfirmDialog/ConfirmDialog';
import { countUnsyncedWork } from '../utils/offlineDb';

const BASE_MESSAGE = "You'll be returned to the login screen, and the data this app saved on this device for offline use will be removed.";

// Signing out wipes this device's offline data, including any work that hasn't
// synced yet, so the dialog says so when there is some.
const SignOutDialog = ({ open, loggingOut, onConfirm, onCancel }) => {
  const [unsynced, setUnsynced] = useState(0);

  useEffect(() => {
    if (!open) return undefined;
    let ignore = false;
    countUnsyncedWork().then(n => { if (!ignore) setUnsynced(n); });
    return () => { ignore = true; };
  }, [open]);

  const message = unsynced > 0
    ? `${BASE_MESSAGE} ${unsynced} offline change${unsynced === 1 ? " hasn't" : "s haven't"} synced yet and will be permanently deleted. Connect to the internet and let them sync first if you need them.`
    : BASE_MESSAGE;

  return (
    <ConfirmDialog
      open={open}
      variant={unsynced > 0 ? 'danger' : 'warning'}
      title="Sign out?"
      message={message}
      confirmLabel={loggingOut ? 'Signing out…' : unsynced > 0 ? 'Sign out & delete' : 'Sign out'}
      cancelLabel="Stay"
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
};

export default SignOutDialog;
