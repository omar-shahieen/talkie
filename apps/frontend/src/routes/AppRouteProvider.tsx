import React, { useEffect, useState } from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom';
import AppMainLayout from '../ui/layouts/MainLayout';
import SettingsLayout from '../ui/layouts/SettingsLayout';
import IndexView from '../ui/views/IndexView';
import HomeView from '../ui/views/HomeView';
import InviteView from '../ui/views/InviteView';
import NotFoundView from '../ui/views/NotFoundView';
import OAuthCallbackView from '../ui/views/OAuthCallbackView';
import SettingsView from '../ui/views/SettingsView';
import ResetPasswordView from '../ui/views/ResetPasswordView';
import AdminManagementView from '../ui/views/AdminManagementView';
import LoginView from '../ui/views/LoginView';
import { getAccessToken } from '../app/authStorage';
import { useAuth } from '../hooks/useAuth';
import { resolveDefaultRedirectRoute } from './defaultRoute';

function DefaultRedirect() {
  const [route, setRoute] = useState<string | null>(null);

  useEffect(() => {
    void resolveDefaultRedirectRoute().then(setRoute);
  }, []);

  return route ? <Navigate to={route} replace /> : null;
}

function ProtectedRoute({ children }: { children: React.ReactElement }) {
  if (!getAccessToken()) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

function AdminRoute({ children }: { children: React.ReactElement }) {
  const user = useAuth();
  if (user && user.appRole !== 'admin') {
    return <Navigate to="/settings" replace />;
  }
  return children;
}

const workspace = (view: React.ReactNode) => (
  <ProtectedRoute>
    <AppMainLayout>{view}</AppMainLayout>
  </ProtectedRoute>
);

const settings = (view: React.ReactNode) => (
  <ProtectedRoute>
    <SettingsLayout>{view}</SettingsLayout>
  </ProtectedRoute>
);

const AppRouteProvider = () => (
  <Router>
    <Routes>
      <Route path="/reset-password" element={<ResetPasswordView />} />
      <Route path="/oauth" element={<OAuthCallbackView />} />
      <Route path="/login" element={<LoginView />} />
      <Route path="/invite/:inviteCode" element={<InviteView />} />
      <Route path="/" element={<DefaultRedirect />} />
      <Route path="/app" element={workspace(<HomeView />)} />
      <Route
        path="/servers/:serverId/channels/:channelId"
        element={workspace(<IndexView />)}
      />
      <Route
        path="/servers/:serverId"
        element={workspace(<HomeView />)}
      />
      <Route path="/settings" element={settings(<SettingsView />)} />
      <Route
        path="/settings/admin"
        element={settings(
          <AdminRoute>
            <AdminManagementView />
          </AdminRoute>,
        )}
      />
      <Route path="*" element={<NotFoundView />} />
    </Routes>
  </Router>
);

export default AppRouteProvider;
