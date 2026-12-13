import { defineEnvVars } from '@sveltejs/kit/env';

const optional = (value: string | undefined) => value || undefined;

export const variables = defineEnvVars({
	/** The Colibri community this forum shows. */
	COLIBRI_COMMUNITY: { schema: (v) => v || 'did:plc:zsqhucgfr3vai5hzfatrto4m' },
	/** The community's managing AppView. */
	COLIBRI_APPVIEW: { schema: (v) => v || 'did:web:api.colibri.social' },
	/** The Atmosphere Group (org.atgrp) this forum is paired with. Optional and additive: its public
	 *  spaces, such as articles, appear beside the forum. "off" turns the pairing off. */
	ATGRP_GROUP: { schema: (v) => (v === 'off' ? undefined : v || 'did:plc:f7wkcbuhvjld7tb4w2zbdr2y') },
	/** A lichen.wiki wiki shown as the Docs page: the at:// URI of its wiki.lichen.wiki record. "off" hides it. */
	LICHEN_WIKI: {
		schema: (v) => (v === 'off' ? undefined : v || 'at://did:plc:ad5bwszsc5m5jpj2sfa6uzjk/wiki.lichen.wiki/mu-socials')
	},
	/** The Links page: the at:// URI of a Semble collection (network.cosmik.collection). "off" hides it. */
	SEMBLE_COLLECTION: {
		schema: (v) => (v === 'off' ? undefined : v || 'at://did:plc:ad5bwszsc5m5jpj2sfa6uzjk/network.cosmik.collection/3mhwxbh3mly2d')
	},
	/** The reader account: a community member whose view is shown to everyone. */
	READER_IDENTIFIER: { schema: optional },
	READER_APP_PASSWORD: { schema: optional },
	// Skips DID resolution when set (handy for a PDS you already know).
	READER_PDS: { schema: optional },
	/** The text channels guests may read, by key (the part after /c/ in a channel's URL), comma-separated. A
	 *  second lock on top of the reader account's role: a channel shows to guests only if it is listed here and
	 *  the reader can see it. "*" allows every channel the reader can see; "off" hides everything from guests.
	 *  Defaults to mu socials' public channels: general, mu groups and mu crm. */
	PUBLIC_CHANNELS: { schema: (v) => v || '3n4fnzjsbwl2f,3n4fo3fvtne2f,3n4iaoqbmtd2m' },
	/** The sidebar's My channels for everyone who hasn't picked their own (picking isn't built yet): channel keys,
	 *  comma-separated, at most five; the sidebar shows the rest behind "show all". Defaults to general and mu groups. */
	MY_CHANNELS: { schema: (v) => v || '3n4fnzjsbwl2f,3n4fo3fvtne2f' },
	/** How long a public read is reused, in milliseconds. */
	READ_CACHE_MS: { schema: (v) => Number(v || 2000) },

	/** The forum's public https URL. Empty in development: OAuth then uses atproto's loopback client. */
	PUBLIC_URL: { schema: optional },
	/** Signs session cookies. Required when PUBLIC_URL is set: openssl rand -hex 32 */
	SESSION_SECRET: { schema: optional },
	/** The OAuth client's private key, a JSON-encoded JWK: pnpm exec atproto-oauth setup */
	OAUTH_PRIVATE_KEY: { schema: optional },
	/** Where signed-in sessions are kept. A persistent volume in production. */
	DATA_DIR: { schema: (v) => v || 'data' }
});
