import { isMessage, type MessageView } from '#lib/colibri/types.ts';

/** How far apart two messages by one person can be and still read as one post, as in Colibri and Discord. */
export const GROUP_MS = 5 * 60_000;

/**
 * Whether a message joins the one above it: same author, within a few minutes,
 * and not itself a reply. A joined message drops its avatar and name.
 */
export const joins = (m: unknown, prev: unknown) =>
	isMessage(m as MessageView) && isMessage(prev as MessageView) && !isMessage((m as MessageView).parent)
	&& (prev as MessageView).author.did === (m as MessageView).author.did
	&& Date.parse((m as MessageView).createdAt) - Date.parse((prev as MessageView).createdAt) < GROUP_MS;
