import { useNavigate } from 'react-router-dom';
import { Pencil } from 'lucide-react';
import { Btn } from './ui';

// Actions the inspector has on their own draft assessment.
const DraftActions = ({ assessment, submitting, onSubmit }) => {
  const navigate = useNavigate();

  return (
    <div className="flex items-center gap-2 pl-0 sm:pl-8">
      <Btn
        variant="outline"
        className="flex-1 sm:flex-none justify-center px-2 sm:px-4"
        onClick={() => navigate('/assessments/new', { state: { draft: assessment } })}
      >
        <Pencil className="w-3.5 h-3.5 shrink-0" />
        <span className="sm:hidden">Edit</span>
        <span className="hidden sm:inline">Continue Editing</span>
      </Btn>
      <Btn
        loading={submitting}
        className="flex-1 sm:flex-none justify-center px-2 sm:px-4"
        onClick={onSubmit}
      >
        <span className="sm:hidden">Submit</span>
        <span className="hidden sm:inline">Submit Assessment</span>
      </Btn>
    </div>
  );
};

export default DraftActions;
