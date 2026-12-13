<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon, { type IconName } from './Icon.svelte';
	import { drawer } from '#lib/nav.svelte.ts';
	import { shortDesc } from '#lib/describe.ts';
	// The page's heading lives in the top bar, beside its controls: icon and
	// title, optional pills, a short description, then the page's actions.
	// `under` puts a smaller link below the title (a thread's channel); `over` puts it above (a chat's channel).
	// Either way the text lines up with a channel header's name, and the icon, if any, hangs to its left.
	type Small = { icon?: IconName; label: string; href: string };
	let { icon, title, href, description, pills, actions, under, over }: {
		icon?: IconName; title: string; href?: string; description?: string; pills?: Snippet; actions?: Snippet;
		under?: Small; over?: Small;
	} = $props();
</script>

<header class="top">
	<button class="menu-btn" aria-label="Open channels" onclick={() => (drawer.open = !drawer.open)}><Icon name="menu" /></button>
	<div class="top-title" class:stacked={!!(under || over)}>
		{#snippet small(l: Small)}<a class="under" href={l.href}>{#if l.icon}<Icon name={l.icon} size={12} />{/if}{l.label}</a>{/snippet}
		{#if under || over}
			<div class="stack">
				{#if over}{@render small(over)}{/if}
				{#if icon}<span class="top-ico hang"><Icon name={icon} /></span>{/if}
				<h1><span class="tt" {title}>{title}</span></h1>
				{#if under}{@render small(under)}{/if}
			</div>
		{:else}
		<h1>
			{#if href}
				<a class="link" {href}>{#if icon}<span class="top-ico"><Icon name={icon} /></span>{/if}<span class="tt">{title}</span></a>
			{:else}
				{#if icon}<span class="top-ico"><Icon name={icon} /></span>{/if}<span class="tt">{title}</span>
			{/if}
		</h1>
		{/if}
		{@render pills?.()}
		{#if description}
			<!-- Clickable: it will open the page's or channel's About page. It does nothing yet. -->
			<p class="top-desc"><button class="txt" type="button" title="About this page">{shortDesc(description)}</button></p>
		{/if}
	</div>
	{#if actions}<div class="top-right">{@render actions()}</div>{/if}
	<!-- Search: a placeholder for now. On a wide screen it sits in the grey strip instead (see the layout). -->
	<form class="search" role="search" onsubmit={(e) => e.preventDefault()}>
		<Icon name="search" size={14} />
		<input type="search" placeholder="Search posts" aria-label="Search posts (coming soon)" title="Search is coming soon" autocomplete="off" />
	</form>
</header>

<style>
	.top { flex: none; position: sticky; top: 0; z-index: 5; height: 56px; display: flex; align-items: center; gap: 10px; padding: 0 20px;
		background: var(--bg); border-bottom: 1px solid var(--border); border-radius: 12px 12px 0 0; }
	.top-title { flex: 1 1 auto; min-width: 0; display: flex; align-items: center; gap: 14px; }
	.top-title > :global(*) { flex: none; }
	h1 { font-size: 17px; line-height: 1.3; font-weight: 600; white-space: nowrap; min-width: 0; flex-shrink: 1 !important; }
	h1, .link { display: inline-flex; align-items: center; gap: 6px; }
	/* Lowercase titles sit low against the icon and the description: lift the words, leave the icon. */
	.tt { overflow: hidden; text-overflow: ellipsis; }
	.top-title:not(.stacked) .tt { position: relative; top: -1.5px; }
	/* 22px: a channel header's icon plus its gap, so the text starts where a channel's name does. */
	.stack { position: relative; display: flex; flex-direction: column; min-width: 0; flex-shrink: 1 !important; padding-left: 22px; }
	.stack h1 { display: flex; font-size: 17px; line-height: 1.25; }
	.stack .hang { position: absolute; left: 0; bottom: 3px; }
	.under { display: inline-flex; align-items: center; gap: 4px; align-self: flex-start; font-size: 12px; line-height: 1.3; color: var(--muted); }
	.under:hover { color: var(--accent-text); }
	.link:hover, .link:hover .top-ico { color: var(--accent-text); }
	.top-ico { color: var(--muted); display: inline-grid; place-items: center; width: 16px; font-size: 15px; }
	.top-title > .top-desc { flex: 0 1 auto; min-width: 0; position: relative; display: flex; align-items: baseline; gap: 6px; margin: 0;
		font-size: 13px; color: var(--muted); }
	.txt { white-space: nowrap; min-width: 0; background: none; border: 0; padding: 0; font: inherit; color: inherit; cursor: pointer;
		text-decoration: underline; text-decoration-color: transparent; text-underline-offset: 3px; transition: color .15s, text-decoration-color .15s; }
	.txt:hover, .txt:focus-visible { color: var(--text); text-decoration-color: currentColor; }
	.search { position: relative; flex: 0 1 240px; min-width: 120px; display: flex; align-items: center; }
	.search :global(svg) { position: absolute; left: 10px; color: var(--muted); pointer-events: none; }
	.search input { width: 100%; height: 34px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--text);
		padding: 0 10px 0 30px; font: inherit; font-size: 13.5px; }
	.search input:focus { outline: none; border-color: var(--accent); }
	.top-right { flex: none; display: flex; align-items: center; gap: 8px; }
	.menu-btn { display: none; width: 34px; height: 34px; flex: none; border-radius: 6px; border: 1px solid var(--border); background: var(--surface);
		place-items: center; cursor: pointer; color: var(--text-2); }
	@media (min-width: 1100px) { .search { display: none; } }
	@media (max-width: 820px) {
		.top { padding: 10px max(16px, env(safe-area-inset-right, 0px)) 10px max(16px, env(safe-area-inset-left, 0px)); border-radius: 0; }
		.menu-btn { display: grid; }
		.top-title > .top-desc { display: none; }
		.search { display: none; }
	}
</style>
