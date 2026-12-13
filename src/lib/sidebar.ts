// The sidebar's remembered state, kept in cookies so the server draws it right on the first paint, with or without JavaScript.

/** Set while the sidebar shows every channel. */
export const SIDE_ALL = 'side-all';
/** Which categories are folded or unfolded by hand: comma-separated, "-key" folded, "+key" open. */
export const FOLD = 'side-fold';

/** Only a local path: never send someone off-site. */
export const localPath = (r: string | null | undefined) =>
	r && r.startsWith('/') && !r.startsWith('//') && !r.startsWith('/\\') ? r : '/';

/** The fold cookie as a map from category key to open (true) or folded (false). */
export function parseFold(v: string | undefined): Record<string, boolean> {
	const out: Record<string, boolean> = {};
	for (const k of (v ?? '').split(',')) if (k.length > 1 && (k[0] === '+' || k[0] === '-')) out[k.slice(1)] = k[0] === '+';
	return out;
}

export const formatFold = (m: Record<string, boolean>) =>
	Object.entries(m).map(([k, open]) => (open ? '+' : '-') + k).join(',');
