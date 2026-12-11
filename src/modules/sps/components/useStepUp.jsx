import { useState } from 'react';
import StepUpModal from './StepUpModal';

/** `const [stepUpModal, requireStepUp] = useStepUp(); requireStepUp('grant roles', () => doIt())` */
export default function useStepUp() {
  const [pending, setPending] = useState(null);
  const modal = (
    <StepUpModal
      open={!!pending}
      reason={pending?.reason}
      onCancel={() => setPending(null)}
      onVerified={() => {
        const fn = pending.fn;
        setPending(null);
        fn();
      }}
    />
  );
  const require = (reason, fn) => setPending({ reason, fn });
  return [modal, require];
}
