/** The open profile. None is open until the user picks, creates or imports one. */
import { getProfile, listProfiles, putProfile, removeProfile, type Profile } from './db';

const REMEMBER = 'surya-vadyaar-profile';

export const session = $state<{ profile: Profile | null; list: { id: string; name: string }[] }>({ profile: null, list: [] });

async function relist(): Promise<void> {
  session.list = (await listProfiles()).map(({ id, name }) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
}

/** Open a profile, or close with an empty id. Remembered for this browser tab only. */
export async function openProfile(id: string): Promise<void> {
  session.profile = id ? (await getProfile(id)) ?? null : null;
  if (session.profile) sessionStorage.setItem(REMEMBER, id);
  else sessionStorage.removeItem(REMEMBER);
  await relist();
}

/** Restore the profile this tab had open before a reload. */
export const restore = (): Promise<void> => openProfile(sessionStorage.getItem(REMEMBER) ?? '');

/** Save a new or imported profile and open it. */
export async function addProfile(profile: Profile): Promise<void> {
  await putProfile(profile);
  await openProfile(profile.id);
}

/**
 * Change a profile and save it. Addressed by id, so a slow reply is saved to
 * the profile that asked for it even after another has been opened.
 */
export async function change(id: string, mutate: (profile: Profile) => void): Promise<void> {
  const target = session.profile?.id === id ? session.profile : await getProfile(id);
  if (!target) return;
  mutate(target);
  await putProfile($state.snapshot(target) as Profile);
  await relist();
}

export async function deleteOpenProfile(): Promise<void> {
  if (!session.profile) return;
  await removeProfile(session.profile.id);
  await openProfile('');
}
