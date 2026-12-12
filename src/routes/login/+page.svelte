<script lang="ts">
	import { page } from '$app/state';
	import { login } from '@svelte-atproto/oauth/client';
	import TopBar from '#lib/components/TopBar.svelte';

	let handle = $state('');
	let busy = $state(false);
	let failure = $state('');

	// Only a local path: never send someone off-site after signing in.
	const returnTo = $derived.by(() => {
		const r = page.url.searchParams.get('returnTo') ?? '/';
		return r.startsWith('/') && !r.startsWith('//') && !r.startsWith('/\\') ? r : '/';
	});
	const callbackError = $derived(page.url.searchParams.get('error'));

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		busy = true;
		failure = '';
		try {
			await login(handle.trim().replace(/^@/, ''), { returnTo });
		} catch {
			failure = "Couldn't start signing in. Check the handle and try again.";
			busy = false;
		}
	}
</script>

<svelte:head><title>Sign in</title></svelte:head>

<TopBar title="Sign in" />
<div class="page narrow">
	<h1>Sign in with your atproto account</h1>
	<p class="lead">
		The one you use for Bluesky or colibri.social. Your posts are written to your own account, in this community's
		Colibri channels.
	</p>
	<form onsubmit={submit}>
		<label>
			<span>Handle</span>
			<input bind:value={handle} required autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="you.bsky.social" />
		</label>
		<button class="btn primary" disabled={busy}>{busy ? 'Redirecting…' : 'Continue'}</button>
		{#if failure}<p class="error">{failure}</p>{/if}
		{#if callbackError === 'auth_denied'}<p class="error">Sign-in was cancelled.</p>
		{:else if callbackError}<p class="error">Sign-in didn't complete ({callbackError}). Try again.</p>{/if}
	</form>
</div>

<style>
	.narrow { max-width: 440px; padding-top: 48px; }
	h1 { font-size: 22px; font-weight: 600; }
	.lead { color: var(--muted); margin: 8px 0 22px; text-wrap: pretty; }
	form { display: grid; gap: 12px; }
	label { display: grid; gap: 6px; }
	label span { font-size: 13px; font-weight: 600; color: var(--text-2); }
	input { height: 38px; padding: 0 12px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); color: var(--text); font: inherit; }
	input:focus { outline: none; border-color: var(--accent); }
	.btn { justify-content: center; height: 38px; }
	.error { color: var(--danger); font-size: 14px; margin: 0; }
</style>
