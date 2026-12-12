import type { ProfileView } from '#lib/colibri/types.ts';

type Person = Pick<ProfileView, 'did' | 'handle'> & { displayName?: string };

export const displayName = (p: Person) => p.displayName || p.handle || p.did.slice(0, 18) + '…';
export const initials = (p: Person) => displayName(p).replace(/^@/, '').slice(0, 1).toUpperCase();

/** A stable hue per DID, for generated avatars. */
export function hue(did: string): number {
	let h = 0;
	for (let i = 0; i < did.length; i++) h = (h * 31 + did.charCodeAt(i)) % 360;
	return h;
}
