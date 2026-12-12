import { getAccessToken } from '../app/authStorage';

export const PENDING_INVITE_KEY = 'pending_invite';

/** Where a signed-in visitor should land. `/app` picks the server itself. */
export async function resolveDefaultRedirectRoute(): Promise<string> {
  if (!getAccessToken()) {
    return '/login';
  }

  const invite = sessionStorage.getItem(PENDING_INVITE_KEY);
  return invite ? `/invite/${invite}` : '/app';
}
