// The group's links: a Semble collection (network.cosmik.collection). Semble keeps
// links as cards (network.cosmik.card) in each saver's repo, tied to a collection
// by a network.cosmik.collectionLink, also in the saver's repo. An open collection
// takes links from anyone, so its links are spread over many repos; Semble's
// public API gathers them, with each page's title, description and picture, and
// needs no account. Margin (margin.at) and other bookmarkers that read Semble's
// records see the same collection.
//
// For now the collection is one person's; once Atmosphere Groups hold links,
// this moves to a space of the group.
import { SEMBLE_COLLECTION } from '$app/env/private';
import { cached, json, query } from './xrpc.ts';

const API = 'https://api.semble.so/xrpc';
const SITE = 'https://semble.so';

/** The collection's owner and record key, from its at:// URI. */
function parts(uri: string) {
	const m = /^at:\/\/([^/]+)\/network\.cosmik\.collection\/([^/]+)$/.exec(uri);
	return m ? { owner: m[1], rkey: m[2] } : undefined;
}

export const linksConfigured = () => !!SEMBLE_COLLECTION && !!parts(SEMBLE_COLLECTION);

export interface Link {
	uri: string;
	url: string;
	title: string;
	description?: string;
	site?: string;
	image?: string;
	/** Who saved it: their DID and handle. */
	by: { did: string; handle: string; name?: string; avatar?: string };
	savedAt: string;
}

export interface LinkCollection {
	uri: string;
	name: string;
	description?: string;
	open: boolean;
	/** The collection on semble.so. */
	href: string;
	links: Link[];
}

interface Card {
	uri: string;
	url: string;
	createdAt: string;
	cardContent?: { url?: string; title?: string; description?: string; siteName?: string; imageUrl?: string };
	author: { id: string; handle: string; name?: string; avatarUrl?: string };
}

/** The collection with all its links, newest first. Cached for five minutes. */
export function getLinks(): Promise<LinkCollection> {
	const uri = SEMBLE_COLLECTION!;
	const { owner, rkey } = parts(uri)!;
	return cached(`links:${uri}`, 300_000, async () => {
		const cards: Card[] = [];
		let head: Record<string, unknown> = {};
		for (let page = 1; page <= 10; page++) {
			const body = await json(
				await fetch(`${API}/network.cosmik.collection.getByAtUri?${query({ handle: owner, recordKey: rkey, limit: 100, page, sortBy: 'createdAt', sortOrder: 'desc' })}`)
			);
			head = body;
			cards.push(...((body.urlCards as Card[]) ?? []));
			if (!body.pagination?.hasMore) break;
		}
		const author = head.author as { handle?: string } | undefined;
		return {
			uri,
			name: String(head.name ?? 'Links'),
			description: (head.description as string) || undefined,
			open: head.accessType === 'OPEN',
			href: `${SITE}/profile/${author?.handle ?? owner}/collections/${rkey}`,
			links: cards.map((c) => ({
				uri: c.uri,
				url: c.cardContent?.url ?? c.url,
				title: c.cardContent?.title || c.url,
				description: c.cardContent?.description || undefined,
				site: c.cardContent?.siteName || hostOf(c.url),
				image: c.cardContent?.imageUrl || undefined,
				by: { did: c.author.id, handle: c.author.handle, name: c.author.name, avatar: c.author.avatarUrl },
				savedAt: c.createdAt
			}))
		};
	});
}

function hostOf(url: string) {
	try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return undefined; }
}
