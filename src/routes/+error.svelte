<script lang="ts">
	import { page } from '$app/state';
</script>

<svelte:head><title>{page.status}</title></svelte:head>

<div class="py-16 text-center">
	<h1 class="text-4xl font-bold">{page.status}</h1>
	<p class="mt-2 text-base-500">{page.status === 404 ? "This page doesn't exist, or it isn't public." : page.error?.message}</p>
	<a href="/" class="mt-6 inline-block text-accent-600 hover:underline">Back to the forum</a>
</div>
