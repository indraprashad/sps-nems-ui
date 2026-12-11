import { useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { StateContext } from '../store';

// Redirects a signed-in user whose role isn't in `allow`. Default deny: a
// missing or unrecognised role is blocked too. UX only; the API enforces roles.
export const useRequireRole = ({ allow, redirectTo = '/dashboard' } = {}) => {
  const { user } = useContext(StateContext);
  const navigate = useNavigate();

  const blocked = user?.authenticated === true && !!allow && !allow.includes(user?.role);

  useEffect(() => {
    if (blocked) navigate(redirectTo, { replace: true });
  }, [blocked, navigate, redirectTo]);
};
