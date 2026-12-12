// Members sign in with their atproto account (OAuth). The forum asks for the
// same Colibri permission sets as colibri.social's own client, minus voice,
// push and emoji, so a member can read their channels and post.
import { join } from 'node:path';
import { dev } from '$app/env';
import { createAtprotoAuth } from '@svelte-atproto/oauth/server';
import { COLIBRI_APPVIEW, DATA_DIR, OAUTH_PRIVATE_KEY, PUBLIC_URL, SESSION_SECRET } from '$app/env/private';
import { fileStore } from './file-store.ts';

const appview = `${COLIBRI_APPVIEW}#colibri_appview`;

export const scope = [
	'atproto',
	'blob:*/*',
	'rpc:social.colibri.beta.sync.subscribeEvents?aud=*',
	`include:social.colibri.beta.permissionAccount?aud=${appview}`,
	`include:social.colibri.beta.permissionCommunity?aud=${appview}`,
	`include:social.colibri.beta.permissionMessaging?aud=${appview}`
];

/**
 * Sign-in needs PUBLIC_URL, SESSION_SECRET and OAUTH_PRIVATE_KEY in production
 * (in development it uses atproto's loopback client). Without them the forum
 * runs read-only.
 */
export const signInEnabled = dev || !!(PUBLIC_URL && SESSION_SECRET && OAUTH_PRIVATE_KEY);

export const atproto = signInEnabled ? createAtprotoAuth({
	origin: PUBLIC_URL,
	cookieSecret: SESSION_SECRET,
	clientAssertionKey: OAUTH_PRIVATE_KEY,
	scope,
	sessions: fileStore(join(DATA_DIR, 'sessions')),
	// On disk too, so a sign-in that's in flight during a redeploy still completes.
	states: fileStore(join(DATA_DIR, 'oauth-states'))
}) : null;
