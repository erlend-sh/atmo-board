// Colibri addresses channels and threads as spaces:
// at:space/{community}/{type}/{key}. URLs carry only the key.

export const CHANNEL_TEXT = 'social.colibri.beta.channel.text';
export const CHANNEL_THREAD = 'social.colibri.beta.channel.thread';

export const spaceUri = (community: string, type: string, key: string) =>
	`at:space/${community}/${type}/${key}`;

/** The last segment of a space URI (also accepts the legacy at://{did}/space/… form). */
export const spaceKey = (space: string) => space.split('/').at(-1) ?? '';

/** Discourse-style decorative slug. */
export function slugify(title: string | undefined) {
	const s = (title ?? '')
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[^\w\s-]/g, '')
		.trim()
		.replace(/[\s_-]+/g, '-')
		.slice(0, 60)
		.replace(/-+$/, '');
	return s || '-';
}

export const channelHref = (c: { space: string; name: string }, chat = false) =>
	`/c/${spaceKey(c.space)}/${slugify(c.name)}${chat ? '/chat' : ''}`;

export const threadHref = (t: { space: string; name: string }, message?: string) =>
	`/t/${spaceKey(t.space)}/${slugify(t.name)}${message ? `/${message}` : ''}`;
