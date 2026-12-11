import { ROLE_LABEL } from '../../lib/permissions';
import { DEMO_PASSWORD } from '../../data/seed';

/**
 * Demo personas with how each one signs in. Picking a Manager opens the NDI
 * (or, while NDI is down, security-key) dialog, because password sign-in is
 * disabled for Managers; others get their Employee ID and password filled in.
 */
export default function LoginDemoAccounts({ users, onPick }) {
  return (
    <details className="mt-5 rounded-md bg-slate-50 p-3 text-xs text-slate-600" open>
      <summary className="cursor-pointer font-medium text-slate-700">Demo accounts (password {DEMO_PASSWORD})</summary>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full min-w-[18rem]">
          <caption className="sr-only">Demo accounts and how they sign in</caption>
          <thead className="text-left text-[11px] uppercase text-slate-500">
            <tr><th scope="col" className="py-1">Account</th><th scope="col">Role</th><th scope="col" className="text-right">Sign-in</th></tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const manager = u.roles.includes('MANAGER');
              const usable = u.status === 'ACTIVE';
              return (
                <tr key={u.id} className="border-t border-slate-200">
                  <td className="py-1.5">
                    {usable ? (
                      <button type="button" className="text-left text-emerald-700 hover:underline" onClick={() => onPick(u)}>
                        {u.name}<span className="block text-slate-500">{u.empId}</span>
                      </button>
                    ) : (
                      <span>{u.name}<span className="block text-slate-500">{u.empId}</span></span>
                    )}
                  </td>
                  <td>{u.roles.map((r) => ROLE_LABEL[r]).join(', ')}</td>
                  <td className="text-right">{!usable ? u.status : manager ? 'NDI only' : 'NDI or password'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </details>
  );
}
