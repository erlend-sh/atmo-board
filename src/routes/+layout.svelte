<script lang="ts">
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import { page } from '$app/state';
	import { invalidateAll } from '$app/navigation';
	import { logout } from '@svelte-atproto/oauth/client';
	import { channelHref, spaceKey } from '#lib/colibri/space.ts';
	import Avatar from '#lib/components/Avatar.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Poller from '#lib/components/Poller.svelte';
	import { drawer } from '#lib/nav.svelte.ts';
	import { displayName } from '#lib/names.ts';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();
	let signOutError = $state('');
	const signInErrors: Record<string, string> = {
		auth_failed: "Sign-in didn't complete. Try again.",
		auth_denied: 'Sign-in was cancelled.',
		permissions_missing: "Sign-in didn't grant the permissions the forum needs."
	};
	const signInError = $derived(signInErrors[page.url.searchParams.get('error') ?? ''] ?? '');
	async function signOut() {
		try {
			await logout();
		} catch {
			signOutError = "Couldn't sign out. Try again.";
			await invalidateAll();
		}
	}
	$effect(() => { page.url.pathname; drawer.open = false; });
	const path = $derived(page.url.pathname);
	// The channel this page belongs to: its own page, or the channel a thread is in.
	const currentKey = $derived(
		path.startsWith('/c/') ? page.params.key
		: (page.data as { channel?: { space: string } }).channel ? spaceKey((page.data as { channel: { space: string } }).channel.space)
		: undefined
	);
	const title = $derived(data.configured ? data.community.name : 'atmo-board');
</script>

<svelte:head>
	<link rel="icon" href={data.configured && data.community.picture ? data.community.picture : favicon} />
	<title>{title}</title>
</svelte:head>

{#if !data.configured}
	<main class="setup">
		<h1>This forum isn't connected yet</h1>
		<p>
			It reads its Colibri community through a reader account, and none is set. Give the server
			<code>READER_IDENTIFIER</code> and <code>READER_APP_PASSWORD</code> for an account that has joined the
			community and holds the role the public channels are visible to. The README has the steps.
		</p>
	</main>
{:else}
	<div class="shell">
		<aside class:open={drawer.open}>
			<a class="side-head" href="/">
				{#if data.community.picture}<img class="logo" src={data.community.picture} alt="" />
				{:else}<span class="logo" aria-hidden="true">{data.community.name.slice(0, 1)}</span>{/if}
				<span class="forum"><b>{data.community.name}</b><small>{page.url.host}</small></span>
			</a>
			<nav aria-label="Channels">
				<a class="nav-item" class:on={path === '/'} href="/"><span class="ico"><Icon name="home" /></span><span class="lbl">Index</span></a>
				{#if data.group}
					<a class="nav-item" class:on={path.startsWith('/articles')} href="/articles"><span class="ico"><Icon name="article" /></span><span class="lbl">Articles</span></a>
				{/if}
				{#if data.links}
					<a class="nav-item" class:on={path.startsWith('/links')} href="/links"><span class="ico"><Icon name="link" /></span><span class="lbl">Links</span></a>
				{/if}
				{#if data.wiki}
					<a class="nav-item" class:on={path.startsWith('/docs')} href="/docs"><span class="ico"><Icon name="book" /></span><span class="lbl">Docs</span></a>
				{/if}
				{#each data.sections as s (s.key)}
					{#if s.name}<h2 class="sec">{s.name}</h2>{:else}<div class="gap"></div>{/if}
					{#each s.channels as c (c.space)}
						<a class="nav-item" class:on={currentKey === spaceKey(c.space)} href={channelHref(c)}>
							<span class="ico"><Icon name={c.private ? 'lock' : 'hash'} /></span><span class="lbl">{c.name}</span>
						</a>
					{/each}
				{/each}
			</nav>
			<div class="me">
				{#if data.viewer}
					<a class="me-link" href="/u/{data.viewer.handle}">
						<Avatar author={data.viewer} size={32} />
						<span class="who"><b>{displayName(data.viewer)}</b><span>@{data.viewer.handle}</span></span>
					</a>
					<button class="btn ghost small" onclick={signOut}>Sign out</button>
				{:else if data.signInEnabled}
					<a class="btn primary signin" href="/login?returnTo={encodeURIComponent(path)}">Sign in</a>
				{:else}
					<span class="who"><span>Reading as a guest</span></span>
				{/if}
			</div>
			{#if signOutError}<p class="side-error">{signOutError}</p>{/if}
			{#if signInError && !data.viewer}<p class="side-error">{signInError}</p>{/if}
		</aside>
		{#if drawer.open}<button class="scrim" aria-label="Close channels" onclick={() => (drawer.open = false)}></button>{/if}
		<main>{@render children()}</main>
		<!-- The grey strip right of the card: search at the top; a thread's or chat's timeline sits below it. -->
		<div class="strip">
			<!-- Search: a placeholder for now; it doesn't search yet. -->
			<form class="search" role="search" onsubmit={(e) => e.preventDefault()}>
				<Icon name="search" size={14} />
				<input type="search" placeholder="Search" aria-label="Search posts (coming soon)" title="Search is coming soon" autocomplete="off" />
			</form>
		</div>
		<Poller />
	</div>
{/if}

<style>
	/* Discourse's single-community shell with Discord's #channel sidebar. The
	   content is a card on the sidebar's grey: rounded and boxed at the top,
	   flowing straight down at the bottom. */
	/* The sidebar stays at the left edge, so its divider runs to the screen's edge. On every page the card leaves
	   a grey strip on its right, as wide as the sidebar on a wide screen (--strip, set in design.css). Search is
	   pinned at the strip's top, and a thread's or chat's timeline sits below it. Below 1100px the strip shrinks
	   to a margin and search moves back into the top bar. */
	.shell { display: grid; grid-template-columns: 268px minmax(0, 1fr); min-height: 100vh; padding-right: var(--strip); }
	.strip { display: none; }
	@media (min-width: 1100px) {
		.strip { display: flex; align-items: center; position: fixed; top: 8px; right: 0; width: var(--strip); height: 57px; padding: 0 24px; z-index: 5; }
		.search { position: relative; flex: 1; display: flex; align-items: center; }
		.search :global(svg) { position: absolute; left: 10px; color: var(--muted); pointer-events: none; }
		/* A shade lighter than the grey, like the profile box: no white field, no border. */
		.search input { width: 100%; height: 34px; border-radius: 6px; border: 1px solid transparent; background: color-mix(in srgb, var(--sidebar) 45%, var(--bg));
			color: var(--text); padding: 0 10px 0 32px; font: inherit; font-size: 14px; }
		.search input:focus { outline: none; border-color: var(--border); background: var(--bg); }
	}
	aside { display: flex; flex-direction: column; position: sticky; top: 0; height: 100vh; background: var(--sidebar); }
	/* Its divider lines up with the top bar's: 8px shell padding + 1px card border + 56px bar. */
	.side-head { flex: none; height: 65px; padding: 8px 14px 0; border-bottom: 1px solid var(--border); display: flex; align-items: center; gap: 10px; }
	.logo { width: 32px; height: 32px; border-radius: 50%; flex: none; display: grid; place-items: center; object-fit: cover;
		background: var(--accent); color: var(--on-accent); font-weight: 700; font-size: 15px; }
	img.logo { border-radius: 8px; background: none; }
	.forum { display: grid; min-width: 0; line-height: 1.2; }
	.forum b { font-size: 15px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.forum small { font-size: 12px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	nav { flex: 1; overflow-y: auto; padding: 10px 8px 16px; }
	.nav-item { display: flex; align-items: center; gap: 10px; padding: 6px 12px; border-radius: 12px; color: var(--text-2);
		font-size: 14px; font-weight: 500; transition: background-color .15s; }
	.nav-item:hover { background: var(--hover); color: var(--text); }
	.nav-item.on, .nav-item.on:hover { background: var(--nav-on); color: var(--text); box-shadow: var(--nav-on-shadow); }
	.nav-item.on .ico { color: var(--text-2); }
	.ico { width: 18px; display: grid; place-items: center; color: var(--muted); font-size: 14px; }
	.lbl { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.sec { font-size: 11px; font-weight: 500; text-transform: uppercase; letter-spacing: .05em; color: var(--muted); margin: 18px 12px 4px; }
	.gap { height: 10px; }
	.me { margin: 8px; padding: 9px 10px; display: flex; align-items: center; gap: 10px; border: 1px solid var(--border); border-radius: 10px;
		background: color-mix(in srgb, var(--sidebar) 45%, var(--bg)); }
	.me-link { flex: 1; min-width: 0; display: flex; align-items: center; gap: 10px; }
	.who { flex: 1; min-width: 0; display: grid; line-height: 1.25; }
	.who b { font-size: 14px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.who span { font-size: 12px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.signin { flex: 1; justify-content: center; }
	.side-error { margin: 0 12px 8px; font-size: 13px; color: var(--danger); }
	main { min-width: 0; overflow-x: clip; margin-top: 8px; display: flex; flex-direction: column; background: var(--bg); border: 1px solid var(--border); border-bottom: 0;
		border-radius: 12px 12px 0 0; --head-x: 42px; }
	.scrim { display: none; }
	.setup { max-width: 560px; margin: 0 auto; padding: 64px 16px; }
	.setup h1 { font-size: 24px; }
	.setup p { color: var(--muted); }
	@media (max-width: 820px) {
		.shell { grid-template-columns: minmax(0, 1fr); padding-right: 0; }
		aside { position: fixed; inset: 0 auto 0 0; width: min(300px, 86vw); height: auto; z-index: 40; transform: translateX(-105%);
			transition: transform .2s; padding-top: env(safe-area-inset-top, 0px); }
		aside.open { transform: none; box-shadow: 0 0 50px rgb(0 0 0 / .35); }
		.side-head { height: 57px; padding-top: 0; }
		.me { margin-bottom: calc(8px + env(safe-area-inset-bottom, 0px)); }
		.scrim { display: block; position: fixed; inset: 0; z-index: 39; border: 0; background: rgb(0 0 0 / .3); }
		main { margin-top: 0; border: 0; border-radius: 0; --head-x: 16px; }
	}
	@media (prefers-reduced-motion: reduce) { aside, .nav-item { transition: none; } }
</style>
