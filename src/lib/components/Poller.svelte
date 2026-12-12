<script lang="ts">
	// Re-runs the page's loads every few seconds while the tab is visible.
	// The server answers from a short cache, so many readers cost Colibri
	// one call per page every READ_CACHE_MS at most. See docs/slow-realtime.md.
	import { invalidateAll } from '$app/navigation';

	let { every = 2000 }: { every?: number } = $props();

	$effect(() => {
		let busy = false;
		const tick = async () => {
			if (busy || document.visibilityState !== 'visible') return;
			busy = true;
			await invalidateAll().catch(() => {});
			busy = false;
		};
		const id = setInterval(tick, every);
		document.addEventListener('visibilitychange', tick);
		return () => {
			clearInterval(id);
			document.removeEventListener('visibilitychange', tick);
		};
	});
</script>
