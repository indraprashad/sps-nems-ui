import ConfirmDialog from '../../../../common/ConfirmDialog/ConfirmDialog';

const AssessmentConfirmDialogs = ({
  showIncompleteConfirm,
  answeredItems,
  totalItems,
  saving,
  onConfirmIncomplete,
  onCancelIncomplete,
  pendingGps,
  onConfirmGps,
  onCancelGps,
}) => (
  <>
    <ConfirmDialog
      open={showIncompleteConfirm}
      title="Checklist Incomplete"
      message={`You have not answered all the checklist items (${answeredItems}/${totalItems} answered). If you continue, the unanswered items will be considered as poor.`}
      confirmLabel="Continue Anyway"
      cancelLabel="Go Back"
      variant="amber"
      confirmLoading={saving}
      onConfirm={onConfirmIncomplete}
      onCancel={onCancelIncomplete}
    />

    <ConfirmDialog
      open={!!pendingGps}
      title="Update Location?"
      message="This will update the assessment's location to your current GPS position. Do you want to continue?"
      confirmLabel="Update"
      cancelLabel="Cancel"
      variant="amber"
      onConfirm={onConfirmGps}
      onCancel={onCancelGps}
    />
  </>
);

export default AssessmentConfirmDialogs;
