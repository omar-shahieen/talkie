import { clearAccessToken } from './authStorage';
import { disconnectSockets } from './realtime';
import { logoutApi } from './services/auth-api.service';

/** Ends the session and reloads, which also drops all in-memory state. */
export async function signOut() {
  await logoutApi().catch(() => {});
  disconnectSockets();
  clearAccessToken();
  localStorage.removeItem('user');
  window.location.assign('/login');
}
