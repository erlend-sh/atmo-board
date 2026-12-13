<script lang="ts">
	import type { Snippet } from 'svelte';
	// The grey strip right of the card, below its search: a page's timeline, then a little context about what's
	// in view. Optional sprinkles: nothing here is the only way to reach anything. Hidden below 1100px.
	let { children }: { children: Snippet } = $props();
</script>

<aside class="side" aria-label="About this page">{@render children()}</aside>

<style>
	.side { position: fixed; top: 65px; right: 0; bottom: 0; width: var(--strip); padding: 0 24px 32px; overflow-y: auto; scrollbar-width: none; z-index: 4; }
	.side::-webkit-scrollbar { display: none; }
	@media (max-width: 1099.98px) { .side { display: none; } }
</style>
