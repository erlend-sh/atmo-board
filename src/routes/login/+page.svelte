<script lang="ts">
	import { page } from '$app/state';
	import { enhance } from '$app/forms';
	import TopBar from '#lib/components/TopBar.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
	let busy = $state(false);

	// Only a local path: never send someone off-site after signing in. The server checks it again.
	const returnTo = $derived.by(() => {
		const r = page.url.searchParams.get('returnTo') ?? '/';
		return r.startsWith('/') && !r.startsWith('//') && !r.startsWith('/\\') ? r : '/';
	});
	const callbackError = $derived(page.url.searchParams.get('error'));
</script>

<svelte:head><title>Sign in</title></svelte:head>

<TopBar title="Sign in" />
<div class="page narrow">
	<h1>Sign in with your atproto account</h1>
	<p class="lead">
		The one you use for Bluesky or colibri.social. Your posts are written to your own account, in this community's
		Colibri channels.
	</p>
	<!-- A plain form: it works without JavaScript. With it, the button shows progress until the redirect. -->
	<form method="POST" use:enhance={() => {
		busy = true;
		// The redirect goes to the member's own sign-in server, off this site, so leave the page for it.
		return async ({ result, update }) => {
			if (result.type === 'redirect') { window.location.assign(result.location); return; }
			busy = false;
			await update();
		};
	}}>
		<input type="hidden" name="returnTo" value={returnTo} />
		<label>
			<span>Handle</span>
			<input name="handle" value={form?.handle ?? ''} required autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="you.bsky.social" />
		</label>
		<button class="btn primary" disabled={busy}>{busy ? 'Redirecting…' : 'Continue'}</button>
		{#if form?.failure}<p class="error" role="alert">{form.failure}</p>{/if}
		{#if callbackError === 'auth_denied'}<p class="error" role="alert">Sign-in was cancelled.</p>
		{:else if callbackError}<p class="error" role="alert">Sign-in didn't complete ({callbackError}). Try again.</p>{/if}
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
