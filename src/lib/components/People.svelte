<script lang="ts">
	import Avatar from './Avatar.svelte';
	import { displayName } from '#lib/names.ts';
	import type { ProfileView } from '#lib/colibri/types.ts';
	// The people in a thread or a chat, for the grey strip: the five who posted most recently, with their post
	// counts, then how many more.
	let { title, people }: { title: string; people: { author: ProfileView; n: number }[] } = $props();
</script>

{#if people.length}
	<section><h4>{title}</h4>
		<ul class="people">{#each people.slice(0, 5) as p (p.author.did)}<li><Avatar author={p.author} size={20} /><a class="grow" href="/u/{p.author.handle}">{displayName(p.author)}</a><span class="n">{p.n}</span></li>{/each}</ul>
		{#if people.length > 5}<p>{people.length - 5} more</p>{/if}
	</section>
{/if}
