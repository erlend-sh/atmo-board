// The forum's optional Atmosphere Group (org.atgrp). A group is its own atproto
// account, hosted by a group host; each of its tabs is a permissioned space that
// members write records into from their own repos. The host keeps an index of
// those records, and lets any account that can prove who it is list the spaces
// the group marks public. The reader account does that here, so the group's
// public spaces appear beside the Colibri forum for every visitor.
import { ATGRP_GROUP } from '$app/env/private';
import { readerConfigured, resolvePds, serviceAuth } from './reader.ts';
import { cached, json, query } from './xrpc.ts';

const LIST = 'org.atgrp.internal.listSpaceRecords';

export const groupConfigured = () => !!ATGRP_GROUP && readerConfigured();

export interface SpaceRecord<T = Record<string, unknown>> {
	uri: string;
	/** The member whose repo holds the record. */
	author: string;
	collection: string;
	rkey: string;
	value: T;
}

/** A DID's PDS, which for a group is its group host. Cached for an hour. */
const pdsOf = (did: string) => cached(`host:${did}`, 3_600_000, () => resolvePds(did));

/** All records in one of the group's spaces, e.g. "garden.atmo.articles". */
export function listSpace<T>(spaceType: string, ttl = 60_000): Promise<SpaceRecord<T>[]> {
	const group = ATGRP_GROUP!;
	return cached(`group:${group}:${spaceType}`, ttl, async () => {
		const host = await pdsOf(group);
		const token = await serviceAuth(`did:web:${new URL(host).hostname}`, LIST);
		const out: SpaceRecord<T>[] = [];
		let cursor: string | undefined;
		do {
			const res = await fetch(
				`${host}/xrpc/${LIST}?${query({ group, space: `at:space/${group}/${spaceType}/self`, limit: 100, cursor })}`,
				{ headers: { authorization: `Bearer ${token}` } }
			);
			const body = await json(res);
			for (const r of body.records ?? []) {
				// at:space/<group>/<type>/self/<author>/<collection>/<rkey>
				const [author, collection, rkey] = String(r.uri).split('/self/', 2)[1]?.split('/') ?? [];
				if (author && collection && rkey) out.push({ uri: r.uri, author, collection, rkey, value: r.value });
			}
			cursor = body.cursor;
		} while (cursor && out.length < 1000);
		return out;
	});
}

/** A record from its author's repo, cached for ten minutes. */
async function getRecord<T>(uri: string): Promise<{ pds: string; did: string; value: T }> {
	const [did, collection, rkey] = uri.replace('at://', '').split('/');
	return cached(`record:${uri}`, 600_000, async () => {
		const pds = await pdsOf(did);
		const body = await json(
			await fetch(`${pds}/xrpc/com.atproto.repo.getRecord?${query({ repo: did, collection, rkey })}`)
		);
		return { pds, did, value: body.value as T };
	});
}

interface Blob { ref: { $link: string } }
const blobUrl = (pds: string, did: string, blob?: Blob) =>
	blob?.ref?.$link ? `${pds}/xrpc/com.atproto.sync.getBlob?${query({ did, cid: blob.ref.$link })}` : undefined;

export interface Article {
	uri: string;
	author: string;
	title: string;
	description?: string;
	url?: string;
	cover?: string;
	publishedAt?: string;
	publication?: { name: string; url?: string; icon?: string };
	/** When it was shared to the group. */
	linkedAt?: string;
}

interface DocumentRecord {
	title: string;
	description?: string;
	path?: string;
	site?: string;
	coverImage?: Blob;
	publishedAt?: string;
}
interface PublicationRecord { name: string; url?: string; icon?: Blob }

/** The group's articles: standard.site documents that members linked into its articles space, newest first. */
export async function listArticles(): Promise<Article[]> {
	const links = await listSpace<{ document?: string; createdAt?: string }>('garden.atmo.articles');
	const articles = await Promise.all(
		links
			.filter((l) => l.collection === 'garden.atmo.articleLink' && l.value.document?.startsWith('at://'))
			.map(async (l): Promise<Article | null> => {
				try {
					const doc = await getRecord<DocumentRecord>(l.value.document!);
					const d = doc.value;
					const pub = d.site?.startsWith('at://') ? await getRecord<PublicationRecord>(d.site).catch(() => null) : null;
					const base = pub?.value.url ?? (d.site?.startsWith('https://') ? d.site : undefined);
					return {
						uri: l.value.document!,
						author: doc.did,
						title: d.title,
						description: d.description,
						url: base ? base.replace(/\/+$/, '') + '/' + (d.path ?? '').replace(/^\/+/, '') : undefined,
						cover: blobUrl(doc.pds, doc.did, d.coverImage),
						publishedAt: d.publishedAt,
						publication: pub ? { name: pub.value.name, url: pub.value.url, icon: blobUrl(pub.pds, pub.did, pub.value.icon) } : undefined,
						linkedAt: l.value.createdAt
					};
				} catch (e) {
					console.warn('group article unreadable', l.value.document, (e as Error)?.message ?? e);
					return null;
				}
			})
	);
	const when = (a: Article) => a.publishedAt ?? a.linkedAt ?? '';
	return articles.filter((a) => a !== null).sort((a, b) => when(b).localeCompare(when(a)));
}
