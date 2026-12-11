import { Trash2 } from 'lucide-react';
import ConfirmDialog from '../../../../common/ConfirmDialog/ConfirmDialog';
import useDeleteDraft from './useDeleteDraft';

// Delete action for one draft row in the assessments table, with its own
// confirmation. The server removes the draft's evidence photos too.
const DeleteDraftButton = ({ assessment, onDeleted }) => {
  const { confirmOpen, deleting, openConfirm, cancelConfirm, confirmDelete } = useDeleteDraft(assessment.id, onDeleted);

  return (
    <>
      <button
        type="button"
        onClick={openConfirm}
        disabled={deleting}
        className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors whitespace-nowrap flex items-center gap-1 disabled:opacity-40"
      >
        <Trash2 className="w-3 h-3" /> Delete
      </button>
      <ConfirmDialog
        open={confirmOpen}
        title="Delete Draft Assessment"
        message={`Delete this draft${assessment.reference_no ? ` (${assessment.reference_no})` : ''}? Its checklist answers and evidence photos will be permanently removed. This cannot be undone.`}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        confirmLoading={deleting}
        onConfirm={confirmDelete}
        onCancel={cancelConfirm}
      />
    </>
  );
};

export default DeleteDraftButton;
