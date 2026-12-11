import { Navigate, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './components/Toast';
import { StoreProvider } from './store/StoreContext';
import { spsPath } from './lib/spsPath';
import Layout from './components/Layout';
import RequireSession from './components/session/RequireSession';
import Guard from './components/session/RouteGuard';
import { EXTRA_ROUTES } from './extraRoutes';
import Login from './pages/auth/Login';
import ForgotPassword from './pages/auth/ForgotPassword';
import Activate from './pages/auth/Activate';
import Outbox from './pages/admin/Outbox';
import Dashboard from './pages/Dashboard';
import EnquiryList from './pages/enquiries/EnquiryList';
import EnquiryForm from './pages/enquiries/EnquiryForm';
import EnquiryDetail from './pages/enquiries/EnquiryDetail';
import ReopenRequests from './pages/enquiries/ReopenRequests';
import Reports from './pages/reports/Reports';
import Users from './pages/admin/Users';
import Masters from './pages/admin/Masters';
import Settings from './pages/admin/Settings';
import Audit from './pages/admin/Audit';
import './sps.css';

const PAGES = [
  { index: true, perm: 'dashboard', el: Dashboard },
  { path: 'enquiries', perm: 'enquiry.view', el: EnquiryList },
  { path: 'enquiries/new', perm: 'enquiry.create', el: EnquiryForm },
  { path: 'enquiries/:id', perm: 'enquiry.view', el: EnquiryDetail },
  { path: 'enquiries/:id/edit', perm: 'enquiry.edit', el: EnquiryForm },
  { path: 'reopen-requests', perm: 'reopen.approve', el: ReopenRequests },
  { path: 'reports', perm: 'reports', el: Reports },
  { path: 'users', perm: 'users', el: Users },
  { path: 'masters', perm: 'masters', el: Masters },
  { path: 'settings', perm: 'settings', el: Settings },
  { path: 'audit', perm: 'audit', el: Audit },
  { path: 'outbox', perm: null, el: Outbox },
];

/**
 * SPS-NEMS: a separate area of the app at /sps/*, reached from the landing
 * page's "SPS-NEMS" button. It has its own sign-in (Bhutan NDI or Employee ID
 * + password), its own layout and session rules, independent of the NABAS login.
 */
export default function SpsModule() {
  return (
    <ToastProvider>
      <StoreProvider>
        <Routes>
          {/* Public SPS pages: sign-in, password reset, account activation, demo mailbox. */}
          <Route path="login" element={<div className="sps-module"><Login /></div>} />
          <Route path="forgot" element={<div className="sps-module"><ForgotPassword /></div>} />
          <Route path="activate/:token" element={<div className="sps-module"><Activate /></div>} />
          <Route path="mailbox" element={<div className="sps-module mx-auto max-w-4xl p-4 sm:p-6"><Outbox standalone /></div>} />

          {/* Everything else needs an SPS session. */}
          <Route element={<RequireSession><Layout /></RequireSession>}>
            {PAGES.map(({ index, path, perm, el: Page }) => (
              <Route key={path || 'index'} index={index} path={path} element={<Guard perm={perm}><Page /></Guard>} />
            ))}
            {EXTRA_ROUTES.map(({ path, perm, Component }) => (
              <Route key={path} path={path.replace(/^\//, '')} element={<Guard perm={perm}><Component /></Guard>} />
            ))}
          </Route>
          <Route path="*" element={<Navigate to={spsPath('/')} replace />} />
        </Routes>
      </StoreProvider>
    </ToastProvider>
  );
}
