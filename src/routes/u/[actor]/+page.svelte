<script lang="ts">
	import { Avatar } from '@atmo-dev/kit';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const p = $derived(data.profile);
	const name = $derived(p.displayName || p.handle);
</script>

<svelte:head><title>{name}</title></svelte:head>

<div class="flex items-center gap-4">
	<Avatar {name} src={p.avatar} size={72} />
	<div>
		<h1 class="text-2xl font-bold">{name}</h1>
		<p class="text-base-500">@{p.handle}{#if p.isBot} · bot{/if}</p>
	</div>
</div>
{#if p.description}<p class="mt-4 whitespace-pre-wrap">{p.description}</p>{/if}
<p class="mt-4 text-sm"><a href="https://bsky.app/profile/{p.did}" class="text-accent-600 hover:underline" rel="noopener">Bluesky profile ↗</a></p>
