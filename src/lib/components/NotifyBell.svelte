<script lang="ts" module>
	export type Level = { id: string; label: string; desc: string };
	// Colibri's options: a thread can be followed (every reply) or muted; a channel can only be muted.
	export const THREAD_LEVELS: Level[] = [
		{ id: 'following', label: 'Following', desc: "You'll be notified of every new reply in this thread." },
		{ id: 'normal', label: 'Normal', desc: "You'll be notified if someone mentions you or replies to you." },
		{ id: 'muted', label: 'Muted', desc: "You won't be notified about this thread." }
	];
	export const CHANNEL_LEVELS: Level[] = [
		{ id: 'normal', label: 'Normal', desc: "You'll be notified if someone mentions you or replies to you in this channel." },
		{ id: 'muted', label: 'Muted', desc: "You won't be notified about this channel or its threads." }
	];
</script>

<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from './Icon.svelte';
	// The bell in a channel's, chat's or thread's top bar: a menu of notification levels, saved to Colibri.
	let { level, levels }: { level: string; levels: Level[] } = $props();
	let open = $state(false);
	let picked = $state<string | null>(null);
	let failed = $state(false);
	const current = $derived(levels.find((l) => l.id === (picked ?? level)) ?? levels[0]);
	let root: HTMLElement | undefined = $state();
</script>

<svelte:window onclick={(e) => { if (open && !root?.contains(e.target as Node)) open = false; }}
	onkeydown={(e) => { if (e.key === 'Escape') open = false; }} />

<form class="bell" bind:this={root} method="POST" action="?/notify" use:enhance={({ formData }) => {
	const prev = picked;
	picked = String(formData.get('level'));
	open = false;
	failed = false;
	return async ({ result, update }) => {
		if (result.type !== 'success') { picked = prev; failed = true; }
		await update({ reset: false });
		if (result.type === 'success') picked = null;
	};
}}>
	<button type="button" class="btn square" class:failed aria-haspopup="menu" aria-expanded={open} onclick={() => (open = !open)}
		aria-label="Notifications: {current.label}" title={failed ? "Couldn't save. Try again." : `Notifications: ${current.label}`}>
		<Icon name={current.id === 'muted' ? 'bellOff' : 'bell'} />
	</button>
	{#if open}
		<div class="menu" role="menu" aria-label="Notifications">
			{#each levels as l (l.id)}
				<button role="menuitemradio" aria-checked={l.id === current.id} name="level" value={l.id}>
					<Icon name={l.id === 'muted' ? 'bellOff' : 'bell'} /><b>{l.label}</b><small>{l.desc}</small>
				</button>
			{/each}
		</div>
	{/if}
</form>

<style>
	.bell { position: relative; display: flex; }
	.failed { border-color: var(--danger); }
	.menu { position: absolute; right: 0; top: calc(100% + 6px); width: 280px; z-index: 6; padding: 6px; background: var(--surface);
		border: 1px solid var(--border); border-radius: 8px; box-shadow: 0 4px 12px var(--shadow); }
	.menu button { display: grid; grid-template-columns: 20px 1fr; gap: 2px 8px; width: 100%; padding: 8px 10px; border: 0; border-radius: 6px;
		background: none; color: var(--text); font: inherit; text-align: left; cursor: pointer; }
	.menu button :global(svg) { grid-row: 1; margin-top: 3px; color: var(--muted); }
	.menu button:hover { background: var(--surface-2); }
	.menu button[aria-checked='true'] { background: var(--accent-soft); }
	.menu b { font-weight: 600; font-size: 14px; }
	.menu small { grid-column: 2; font-size: 12.5px; line-height: 1.4; color: var(--muted); }
</style>
