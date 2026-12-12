import { requestJson } from './api.service';

export type PresenceStatus = 'online' | 'idle' | 'dnd' | 'offline';

export type Member = {
  id: string;
  name: string;
  username: string;
  avatar?: string | null;
  isOwner: boolean;
  roles: string[];
  status: PresenceStatus;
};

export async function fetchServerMembers(serverId: string): Promise<Member[]> {
  const data = await requestJson<unknown>(`/servers/${serverId}/members`);
  return Array.isArray(data) ? (data as Member[]) : [];
}
