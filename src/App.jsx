import { Suspense, lazy, useReducer, useCallback, useMemo, useEffect, useState } from "react";
import "@khmyznikov/pwa-install";
import "./App.css";
import { DispatchContext, StateContext } from "./store/index.js";
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import Landing from "./view/landing/Landing.jsx";
import SignIn from "./auth/SignIn.jsx";
import ResetPassword from "./auth/ResetPassword.jsx";
import { routes } from "./routes/Routes.jsx";
import { VDP_PATH } from "./view/vdp/vdpContent.js";

const VulnerabilityDisclosurePolicy = lazy(() => import("./view/vdp/VulnerabilityDisclosurePolicy.jsx"));
// SPS-NEMS: a separate area with its own sign-in, reached from the landing page.
const SpsModule = lazy(() => import("./modules/sps/SpsModule.jsx"));
import { protectedRoutes } from "./routes/ProtectedRoutes.jsx";
import ProtectedMain from "./layout/admin/main/ProtectedMain.jsx";
import AppErrorBoundary from "./components/AppErrorBoundary.jsx";
import { ApiUtils } from "./utils/ApiUtils.jsx";
import {
  commonReducer,
  initialUser,
  loaderReducer,
  loaderStateReducer,
  loaderValue,
  snackbarReducer,
  snackbarValue,
  userReducer,
  LOGIN,
  LOGOUT,
} from "./reducers/index.js";
import Notify from "./common/Snackbar/Snackbar";
import { startSyncManager } from "./services/sync/syncManager.js";
import { migrateLocalStorageToIdb, migrateAuthFromIdb, getStoredToken, getStoredUser, pruneExpiredApiCache, offlineDbExists } from "./utils/offlineDb.js";
import { bumpSessionGeneration } from "./utils/apiAuthRefresh.js";
import { getChecklist, getScoringConfig } from "./services/assessmentServices.jsx";
import { CHECKLIST_VERSION } from "./layout/pages/assessment/assessmentConstants.js";

const AppRoutes = ({ state }) => {
  const navigate = useNavigate();

  useEffect(() => {
    ApiUtils.navigate = navigate;
  }, [navigate]);

  return (
    <Routes>
      <Route path="/" element={<Landing />}>
        {routes.map((route) => (
          <Route key={route.path} element={<route.component />} path={route.path} />
        ))}
      </Route>
      <Route path={VDP_PATH} element={<VulnerabilityDisclosurePolicy />} />
      <Route path="/sps/*" element={<SpsModule />} />
      <Route
        path="/login"
        element={state?.user?.authenticated ? <Navigate to="/dashboard" replace /> : <SignIn />}
      />
      <Route
        path="/reset-password"
        element={state?.user?.authenticated ? <Navigate to="/dashboard" replace /> : <ResetPassword />}
      />
      <Route
        element={
          state?.user?.authenticated === true
            ? <ProtectedMain />
            : <Navigate to="/login" replace />
        }
      >
        {protectedRoutes.map((route) => (
          <Route
            key={route.path}
            element={
              route.allowedRoles && !route.allowedRoles.includes(state?.user?.role)
                ? <Navigate to="/dashboard" replace />
                : <route.component />
            }
            path={route.path}
          />
        ))}
      </Route>
    </Routes>
  );
};

function App() {
  const [booted, setBooted] = useState(false);
  const [user, userDispatch] = useReducer(userReducer, initialUser);
  const [notifyMessage, notifyDispatch] = useReducer(snackbarReducer, snackbarValue);
  const [loader, loaderDispatch] = useReducer(loaderReducer, loaderValue);
  const [loaderState, loaderStateDispatch] = useReducer(loaderStateReducer, false);
  const [commonUpdate, commonUpdateDispatch] = useReducer(commonReducer, { change: false });

  const state = useMemo(
    () => ({ user, notifyMessage, loader, loaderState, commonUpdate }),
    [user, notifyMessage, loader, loaderState, commonUpdate]
  );

  const dispatch = useCallback((action) => {
    userDispatch(action);
    notifyDispatch(action);
    loaderDispatch(action);
    loaderStateDispatch(action);
    commonUpdateDispatch(action);
  }, []);

  ApiUtils.dispatch = dispatch;
  ApiUtils.state = state;

  useEffect(() => {
    // A logout navigates via SPA routing, not a full reload, so the browser
    // can still bfcache the previous protected page with its old in-memory
    // authenticated state. Pressing Back then restores that frozen snapshot
    // without React re-rendering, bypassing the route guard entirely. Re-check
    // the stored token whenever a page is restored from bfcache and force a
    // logout if it's gone, so the route guard's redirect kicks back in.
    const handlePageShow = async (event) => {
      if (!event.persisted) return;
      const storedToken = getStoredToken();
      if (!storedToken?.token) {
        bumpSessionGeneration();
        dispatch({ type: LOGOUT });
      }
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, [dispatch]);

  // Every automatic upload trigger (reconnect, tab visible, boot, fallback
  // poll) goes through the sync manager - see services/sync/syncManager.js.
  // It only runs once boot has restored the session (an earlier run would go
  // out without a token, get a 401 and force a logout) and stops on logout.
  const authenticated = user?.authenticated === true;
  useEffect(() => (booted && authenticated ? startSyncManager() : undefined), [booted, authenticated]);

  // Signing out in another tab removes the token there; reload this tab too so
  // it drops its in-memory session and doesn't recreate the deleted offline DB.
  useEffect(() => {
    if (!authenticated) return undefined;
    const onStorage = (e) => {
      if ((e.key === 'token' || e.key === null) && !getStoredToken()?.token) {
        window.location.replace(import.meta.env.BASE_URL);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [authenticated]);

  const pwaInstallRef = useCallback((el) => {
    const root = el?.shadowRoot;
    if (!root || root.querySelector('#pwa-install-aqua-fix')) return;
    const style = document.createElement('style');
    style.id = 'pwa-install-aqua-fix';
    style.textContent = `
      @media (max-width: 480px) {
        #pwa-install-element .install-dialog.apple.dialog-body.aqua {
          left: 12px !important;
          right: 12px !important;
          margin: 0 !important;
          max-width: none !important;
          width: auto !important;
        }
      }
    `;
    root.appendChild(style);
  }, []);

  useEffect(() => {
    (async () => {
      // Signed out with no offline database (e.g. right after logout deleted
      // it): skip the housekeeping, since opening the database would recreate it.
      if (getStoredToken()?.token || await offlineDbExists()) {
        await migrateLocalStorageToIdb();
        await migrateAuthFromIdb();
        pruneExpiredApiCache();
      }
      const storedToken = getStoredToken();
      const storedUser = getStoredUser() || {};
      if (storedToken?.token) {
        dispatch({ type: LOGIN, payload: { ...storedUser, token: storedToken.token, refresh_token: storedToken.refresh_token } });

        // Bulk offline data (farms, assessments, details, locations, evidence)
        // is only downloaded on demand via the sidebar "Sync Offline" button,
        // so boot doesn't fire hundreds of background requests that time out
        // on weak connections.
        if (navigator.onLine) {
          getChecklist({ version: CHECKLIST_VERSION }).catch(() => { });
          getScoringConfig().catch(() => { });
        }
      }
      setBooted(true);
    })();
  }, [dispatch]);

  if (!booted) {
    return <div className="flex justify-center p-8">Loading...</div>;
  }

  return (
    <DispatchContext.Provider value={dispatch}>
      <StateContext.Provider value={state}>
        <Notify />
        <pwa-install
          ref={pwaInstallRef}
          manual-apple
          manual-chrome
          use-local-storage
          manifest-url={`${import.meta.env.BASE_URL}manifest.webmanifest`}
        ></pwa-install>
        <AppErrorBoundary>
          <Suspense fallback={<div className="flex justify-center p-8">Loading...</div>}>
            <BrowserRouter basename={import.meta.env.BASE_URL} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
              <AppRoutes state={state} />
            </BrowserRouter>
          </Suspense>
        </AppErrorBoundary>
      </StateContext.Provider>
    </DispatchContext.Provider>
  );
}

export default App;
