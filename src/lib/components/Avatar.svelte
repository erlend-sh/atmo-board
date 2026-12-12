<script lang="ts">
	import type { ProfileView } from '#lib/colibri/types.ts';
	import { displayName, hue, initials } from '#lib/names.ts';
	let { author, size = 36 }: { author: Pick<ProfileView, 'did' | 'handle' | 'avatar'> & { displayName?: string }; size?: number } = $props();
</script>

{#if author.avatar}
	<img class="avatar" src={author.avatar} alt="" width={size} height={size} loading="lazy" style:width="{size}px" style:height="{size}px" />
{:else}
	<span class="avatar" aria-hidden="true" title={displayName(author)}
		style:width="{size}px" style:height="{size}px" style:font-size="{Math.round(size * 0.45)}px"
		style:background="oklch(52% .13 {hue(author.did)})">{initials(author)}</span>
{/if}

<style>
	.avatar { display: inline-grid; place-items: center; flex: none; border-radius: 50%; color: #fff; font-weight: 600; object-fit: cover; user-select: none; }
</style>
