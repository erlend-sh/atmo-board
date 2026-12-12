<script lang="ts">
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import { page } from '$app/state';
	import { afterNavigate } from '$app/navigation';
	import { channelHref } from '#lib/colibri/space.ts';
	import Poller from '#lib/components/Poller.svelte';
	import { Avatar } from '@atmo-dev/kit';
	import { logout } from '@svelte-atproto/oauth/client';
	import { invalidateAll } from '$app/navigation';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();
	let menuOpen = $state(false);
	let signOutError = $state('');
	async function signOut() {
		try {
			await logout();
		} catch {
			signOutError = 'Could not sign out. Try again.';
			await invalidateAll();
		}
	}
	afterNavigate(() => (menuOpen = false));
	const title = $derived(data.configured ? data.community.name : 'atmo-board');
</script>

<svelte:head>
	<link rel="icon" href={data.configured && data.community.picture ? data.community.picture : favicon} />
	<title>{title}</title>
</svelte:head>

{#if !data.configured}
	<main class="mx-auto max-w-xl px-4 py-16">
		<h1 class="text-2xl font-bold">This forum isn't connected yet</h1>
		<p class="mt-4 text-base-600 dark:text-base-400">
			It reads its Colibri community through a reader account, and none is set. Give the server
			<code>READER_IDENTIFIER</code> and <code>READER_APP_PASSWORD</code> for an account that has joined the
			community and holds the role the public channels are visible to. The README has the steps.
		</p>
	</main>
{:else}
	<div class="min-h-screen bg-base-50 text-base-900 dark:bg-base-950 dark:text-base-100">
		<header class="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-base-200 bg-base-50/90 px-4 backdrop-blur dark:border-base-800 dark:bg-base-950/90">
			<button class="lg:hidden" aria-label="Channels" aria-expanded={menuOpen} onclick={() => (menuOpen = !menuOpen)}>☰</button>
			<a href="/" class="flex items-center gap-2 font-bold">
				{#if data.community.picture}<img src={data.community.picture} alt="" class="size-7 rounded-md" />{/if}
				{data.community.name}
			</a>
			<div class="ml-auto flex items-center gap-3">
				{#if signOutError}<span class="text-sm text-red-600">{signOutError}</span>{/if}
				{#if data.viewer}
					<a href="/u/{data.viewer.handle}" class="flex items-center gap-2 text-sm" title="Signed in as @{data.viewer.handle}">
						<Avatar name={data.viewer.displayName || data.viewer.handle} src={data.viewer.avatar} size={28} />
						<span class="hidden sm:inline">{data.viewer.displayName || data.viewer.handle}</span>
					</a>
					<button class="text-sm text-base-500 hover:underline" onclick={signOut}>Sign out</button>
				{:else if data.signInEnabled}
					<a href="/login?returnTo={encodeURIComponent(page.url.pathname)}" class="rounded-lg bg-accent-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-accent-700">Sign in</a>
				{/if}
			</div>
		</header>
		<div class="mx-auto flex max-w-6xl">
			<nav
				class="{menuOpen ? 'block' : 'hidden'} fixed inset-x-0 top-14 bottom-0 z-10 overflow-y-auto bg-base-50 p-4 lg:sticky lg:block lg:h-[calc(100vh-3.5rem)] lg:w-60 lg:shrink-0 dark:bg-base-950"
				aria-label="Channels"
			>
				<a href="/" class="block rounded-md px-2 py-1 {page.url.pathname === '/' ? 'bg-base-200 font-semibold dark:bg-base-800' : 'hover:bg-base-100 dark:hover:bg-base-900'}">Latest</a>
				{#each data.sections as s (s.key)}
					{#if s.name}<h2 class="mt-5 mb-1 px-2 text-xs font-semibold tracking-wide text-base-500 uppercase">{s.name}</h2>{:else}<div class="mt-3"></div>{/if}
					{#each s.channels as c (c.space)}
						{@const href = channelHref(c)}
						{@const here = page.url.pathname.startsWith(href.split('/').slice(0, 3).join('/') + '/')}
						<a {href} class="flex items-center gap-1 truncate rounded-md px-2 py-1 {here ? 'bg-base-200 font-semibold dark:bg-base-800' : 'hover:bg-base-100 dark:hover:bg-base-900'}">
							<span class="text-base-400">#</span>{c.name}
						</a>
					{/each}
				{/each}
			</nav>
			<main class="min-w-0 flex-1 px-4 py-6">
				{@render children()}
			</main>
			<Poller />
		</div>
	</div>
{/if}
