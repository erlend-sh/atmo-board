<script lang="ts">
	import Avatar from '#lib/components/Avatar.svelte';
	import TopBar from '#lib/components/TopBar.svelte';
	import { displayName } from '#lib/names.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const p = $derived(data.profile);
	const parts = $derived((p.description ?? '').split(/(https?:\/\/[^\s<>()]+[^\s<>().,!?;:'"])/g));
</script>

<svelte:head><title>{displayName(p)}</title></svelte:head>

<TopBar title={displayName(p)} />
<div class="page">
	{#if p.banner}<img class="banner" src={p.banner} alt="" />{/if}
	<div class="head" class:over={!!p.banner}>
		<span class="ring"><Avatar author={p} size={84} /></span>
	</div>
	<div class="id">
			<h1>{displayName(p)}</h1>
		<p class="handle">@{p.handle}{#if p.pronouns}&ensp;·&ensp;{p.pronouns}{/if}{#if p.isBot}&ensp;·&ensp;bot{/if}</p>
	</div>
	{#if p.description}
		<p class="bio">{#each parts as part, i}{#if i % 2}<a href={part} rel="nofollow ugc noopener">{part}</a>{:else}{part}{/if}{/each}</p>
	{/if}
	<dl class="facts">
		<dt>Account</dt><dd><code>{p.did}</code></dd>
	</dl>
	<p class="links"><a href="https://bsky.app/profile/{p.did}" rel="noopener">Bluesky profile ↗</a></p>
</div>

<style>
	.banner { display: block; width: 100%; aspect-ratio: 3 / 1; object-fit: cover; border-radius: 10px; background: var(--surface-2); }
	.head { display: flex; }
	.head.over { margin: -42px 0 0 18px; }
	.ring { display: inline-flex; border-radius: 50%; box-shadow: 0 0 0 4px var(--bg); }
	.id { margin-top: 10px; min-width: 0; }
	h1 { font-size: 22px; font-weight: 600; overflow-wrap: anywhere; }
	.handle { margin: 2px 0 0; color: var(--muted); }
	.bio { margin: 16px 0 0; white-space: pre-wrap; text-wrap: pretty; overflow-wrap: anywhere; }
	.bio a, .links a { color: var(--accent); }
	.facts { display: grid; grid-template-columns: auto 1fr; gap: 4px 14px; margin: 18px 0 0; font-size: 13px; }
	dt { color: var(--muted); }
	dd { margin: 0; min-width: 0; overflow-wrap: anywhere; }
	code { font-size: 12px; background: var(--surface-2); padding: 1px 6px; border-radius: 4px; }
	.links { margin: 14px 0 0; font-size: 14px; }
</style>
