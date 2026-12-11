import { AlertTriangle, Trash2 } from 'lucide-react';
import { Modal, Btn, Spinner } from '../../components/ui';

const ConfirmDialog = ({
  open,
  title = 'Are you sure?',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  confirmLoading = false,
  onConfirm,
  onCancel,
}) => {
  const isDanger = variant === 'danger';

  return (
    <Modal
      open={open}
      onClose={onCancel}
      size="sm"
      title={title}
      headerIcon={
        <div className={`flex h-9 w-9 items-center justify-center rounded-xl shrink-0 ${isDanger ? 'bg-red-50' : 'bg-amber-50'}`}>
          {isDanger
            ? <Trash2 className="w-4 h-4 text-red-500" />
            : <AlertTriangle className="w-4 h-4 text-amber-500" />}
        </div>
      }
      footer={
        <div className="flex gap-2 ml-auto">
          <Btn variant="outline" onClick={onCancel}>{cancelLabel}</Btn>
          <button
            onClick={onConfirm}
            disabled={confirmLoading}
            className={`px-4 py-2 rounded-lg text-sm font-semibold text-white transition-all duration-150 flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed ${isDanger
              ? 'bg-red-500 hover:bg-red-600'
              : 'bg-amber-500 hover:bg-amber-600'
              }`}
          >
            {confirmLoading && <Spinner />}
            {confirmLabel}
          </button>
        </div>
      }
    >
      {message && <p className="text-sm text-gray-500 leading-relaxed">{message}</p>}
    </Modal>
  );
};

export default ConfirmDialog;
