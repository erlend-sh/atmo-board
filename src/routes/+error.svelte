<script lang="ts">
	import { page } from '$app/state';
	import TopBar from '#lib/components/TopBar.svelte';
</script>

<svelte:head><title>{page.status}</title></svelte:head>

<TopBar title={page.status === 404 ? 'Not found' : 'Something went wrong'} />
<div class="page center">
	<p class="code">{page.status}</p>
	<p>{page.status === 404 ? "This page doesn't exist, or it isn't public." : page.error?.message}</p>
	<a class="btn" href="/">Back to the forum</a>
</div>

<style>
	.center { text-align: center; padding-top: 64px; }
	.code { font-size: 40px; font-weight: 700; margin: 0; color: var(--text-2); }
	p { color: var(--muted); }
	.btn { margin-top: 12px; }
</style>
