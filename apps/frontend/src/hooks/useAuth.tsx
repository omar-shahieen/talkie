import { useEffect, useSyncExternalStore } from 'react';
import { getAccessToken } from '../app/authStorage';
import { fetchCurrentUser } from '../app/services/user.service';

/** Matches the subset of user fields stored in localStorage by login/OAuth flows. */
export type TalkieUser = {
  id?: string;
  email?: string;
  name?: string;
  username?: string;
  firstName?: string;
  lastName?: string;
  avatar?: string | null;
  appRole?: string;
};

function readStoredUser(): TalkieUser | null {
  try {
    const value = localStorage.getItem('user');
    return value ? (JSON.parse(value) as TalkieUser) : null;
  } catch {
    return null;
  }
}

let current = readStoredUser();
let loadedForToken: string | null = null;
const listeners = new Set<() => void>();

function publish(user: TalkieUser | null) {
  current = user;
  listeners.forEach((listener) => listener());
}

/** Fetches the profile once per session; every `useAuth` shares the result. */
export async function reloadCurrentUser(): Promise<void> {
  loadedForToken = getAccessToken();
  if (!loadedForToken) {
    publish(null);
    return;
  }

  try {
    const me = await fetchCurrentUser();
    if (!me?.id) return;

    const user: TalkieUser = {
      id: me.id,
      email: me.email ?? '',
      name:
        [me.firstName, me.lastName].filter(Boolean).join(' ') ||
        me.username ||
        (me.email ?? 'User').split('@')[0],
      username: me.username ?? '',
      firstName: me.firstName ?? '',
      lastName: me.lastName ?? '',
      appRole: me.appRole ?? 'user',
      avatar: me.avatar ?? null,
    };
    localStorage.setItem('user', JSON.stringify(user));
    publish(user);
  } catch {
    // Keep the cached identity while the profile endpoint is unavailable.
    loadedForToken = null;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useAuth(): TalkieUser | null {
  const user = useSyncExternalStore(subscribe, () => current);

  useEffect(() => {
    if (getAccessToken() && loadedForToken === null) {
      void reloadCurrentUser();
    }
  }, []);

  return user;
}
