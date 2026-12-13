<script lang="ts">
	import { enhance } from '$app/forms';
	import { MAX_TEXT } from '#lib/limits.ts';
	import Icon from './Icon.svelte';

	let { action, placeholder = 'Write a reply…', submit = 'Reply', title = false, inline = false, parent = $bindable<{ uri: string; name: string } | null>(null),
		error = null, textarea = $bindable(), onactive, onposted, replyButton = false }: {
		action: string; placeholder?: string; submit?: string; title?: boolean;
		/** One row, Send on the right: the chat box. */
		inline?: boolean;
		parent?: { uri: string; name: string } | null; error?: string | null;
		textarea?: HTMLTextAreaElement; onactive?: () => void; onposted?: () => void;
		/** The thread's reply button, arrow and "reply": with nothing written yet it opens the box instead of sending. */
		replyButton?: boolean;
	} = $props();

	let text = $state('');
	let busy = $state(false);
	let form: HTMLFormElement;
	// On a phone there's no hardware Enter, so Enter adds a line there.
	const coarse = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
	function keydown(e: KeyboardEvent) {
		if (e.key === 'Enter' && (e.metaKey || e.ctrlKey || (!title && !coarse && !e.shiftKey))) {
			e.preventDefault();
			if (text.trim()) form.requestSubmit();
		}
	}
</script>

<form bind:this={form} method="POST" {action} class="composer" class:inline use:enhance={() => {
	busy = true;
	return async ({ result, update }) => {
		busy = false;
		await update({ reset: result.type === 'success' || result.type === 'redirect' });
		if (result.type === 'success') { text = ''; parent = null; onposted?.(); }
	};
}}>
	{#if parent}
		<p class="replying">↩ Replying to {parent.name} <button type="button" aria-label="Cancel reply" onclick={() => (parent = null)}>✕</button></p>
		<input type="hidden" name="parent" value={parent.uri} />
	{/if}
	{#if title}<input name="title" required maxlength="128" placeholder="Thread title" autocomplete="off" />{/if}
	<div class="field">
	<textarea name="text" bind:this={textarea} bind:value={text} {placeholder} rows={title ? 5 : inline ? 1 : 2} required maxlength={MAX_TEXT}
		onkeydown={keydown} oninput={() => onactive?.()}></textarea>
	<div class="row">
		<span class="grow">{title || coarse ? '' : 'Enter sends, Shift+Enter for a new line.'}</span>
		{#if replyButton}
			<button class="btn square reply-btn" type="submit" disabled={busy} onclick={(e) => { if (!text.trim()) { e.preventDefault(); onactive?.(); textarea?.focus(); } }}><Icon name="replyArrow" /><span>{busy ? 'posting…' : 'reply'}</span></button>
		{:else}
			<button class="btn primary small" type="submit" disabled={busy || !text.trim()}>{busy ? 'Posting…' : submit}</button>
		{/if}
	</div>
	</div>
	{#if error}<p class="error">{error}</p>{/if}
</form>

<style>
	.composer { display: grid; gap: 6px; padding: 8px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); }
	.composer:focus-within { border-color: var(--accent); }
	input, textarea { width: 100%; border: 0; background: none; color: var(--text); font: inherit; padding: 6px 8px; }
	input { font-weight: 600; font-size: 16px; border-bottom: 1px solid var(--border); }
	textarea { resize: none; min-height: 48px; field-sizing: content; max-height: 40vh; }
	input:focus, textarea:focus { outline: none; }
	.replying { margin: 0; padding: 0 8px; font-size: 13px; color: var(--muted); display: flex; gap: 8px; align-items: center; }
	.replying button { background: none; border: 0; color: var(--muted); cursor: pointer; }
	.row { display: flex; gap: 8px; align-items: center; }
	.grow { flex: 1; min-width: 0; font-size: 12.5px; color: var(--muted); }
	.field { display: grid; gap: 6px; }
	/* The chat box: one row with Send on the right, as tall as the profile box beside it. */
	.inline .field { display: flex; align-items: flex-end; gap: 8px; }
	.inline textarea { flex: 1; min-height: 34px; padding: 7px 8px; }
	.inline .grow { display: none; }
	.inline .row { flex: none; padding-bottom: 2px; }
	.error { color: var(--danger); margin: 0; font-size: 14px; }
	.btn.reply-btn { width: auto; gap: 6px; padding: 0 12px 0 10px; font-size: 13px; font-weight: 500; }
	.btn.reply-btn:hover { color: var(--text); background: var(--hover); }
</style>
