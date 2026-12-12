<script lang="ts">
	import { page } from '$app/state';
	import { login } from '@svelte-atproto/oauth/client';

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

<div class="mx-auto max-w-sm py-10">
	<h1 class="text-2xl font-bold">Sign in</h1>
	<p class="mt-2 text-base-600 dark:text-base-400">
		Use your atproto account: the one you use for Bluesky or colibri.social. Your posts are written to your own
		account, in this community's Colibri channels.
	</p>
	<form class="mt-6 space-y-3" onsubmit={submit}>
		<label class="block">
			<span class="text-sm font-semibold">Handle</span>
			<input
				bind:value={handle}
				required
				autocomplete="username"
				autocapitalize="none"
				spellcheck="false"
				placeholder="you.bsky.social"
				class="mt-1 w-full rounded-lg border border-base-300 bg-transparent px-3 py-2 dark:border-base-700"
			/>
		</label>
		<button disabled={busy} class="w-full rounded-lg bg-accent-600 py-2 font-semibold text-white hover:bg-accent-700 disabled:opacity-50">
			{busy ? 'Redirecting…' : 'Continue'}
		</button>
		{#if failure}<p class="text-sm text-red-600">{failure}</p>{/if}
		{#if callbackError === 'auth_denied'}<p class="text-sm text-red-600">Sign-in was cancelled.</p>
		{:else if callbackError}<p class="text-sm text-red-600">Sign-in didn't complete ({callbackError}). Try again.</p>{/if}
	</form>
</div>
