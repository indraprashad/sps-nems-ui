import { useContext, useEffect } from "react";
import { CheckCircle, XCircle, AlertCircle, X } from 'lucide-react'
import { DispatchContext, StateContext } from "../../store";
import { SNACKBAR_CLOSE } from "../../reducers";

export default function Notify() {
  const { notifyMessage } = useContext(StateContext);
  const dispatch = useContext(DispatchContext);

  useEffect(() => {
    if (!notifyMessage?.isNotify) return;
    const timer = setTimeout(() => {
      dispatch({ type: SNACKBAR_CLOSE, payload: { isNotify: false } });
    }, 5000);
    return () => clearTimeout(timer);
  }, [notifyMessage, dispatch]);

  const handleClose = () => {
    dispatch({ type: SNACKBAR_CLOSE, payload: { isNotify: false } });
  };

  const getIcon = () => {
    switch (notifyMessage?.severity) {
      case 'success':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'error':
        return <XCircle className="w-5 h-5 text-red-500" />;
      case 'warning':
        return <AlertCircle className="w-5 h-5 text-yellow-500" />;
      default:
        return <AlertCircle className="w-5 h-5 text-blue-500" />;
    }
  };

  const getBackgroundColor = () => {
    switch (notifyMessage?.severity) {
      case 'success':
        return 'bg-green-50 border-green-200 text-green-800';
      case 'error':
        return 'bg-red-50 border-red-200 text-red-800';
      case 'warning':
        return 'bg-yellow-50 border-yellow-200 text-yellow-800';
      default:
        return 'bg-blue-50 border-blue-200 text-blue-800';
    }
  };

  if (!notifyMessage?.isNotify) return null;

  return (
    <output
      aria-live="polite"
      aria-atomic="true"
      className={`fixed bottom-4 right-4 z-[9999] flex items-center p-4 rounded-lg border shadow-lg max-w-sm animate-in slide-in-from-bottom ${getBackgroundColor()}`}
    >
      <div className="flex-shrink-0">
        {getIcon()}
      </div>
      <div className="ml-3 flex-1">
        <p className="text-sm font-medium">
          {notifyMessage?.message}
        </p>
      </div>
      <div className="ml-4 flex-shrink-0">
        <button
          onClick={handleClose}
          aria-label="Dismiss notification"
          className="inline-flex hover:opacity-75 focus:outline-none"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </output>
  );
}
