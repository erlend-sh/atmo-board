<script lang="ts">
	import { enhance } from '$app/forms';

	let {
		action,
		placeholder = 'Write a reply…',
		label = 'Post',
		title = false,
		parent = $bindable<{ uri: string; name: string } | null>(null),
		error = null
	}: {
		action: string;
		placeholder?: string;
		label?: string;
		title?: boolean;
		parent?: { uri: string; name: string } | null;
		error?: string | null;
	} = $props();

	let busy = $state(false);
	let form: HTMLFormElement;
</script>

<form
	bind:this={form}
	method="POST"
	{action}
	class="mt-4 rounded-xl border border-base-200 bg-white p-3 dark:border-base-800 dark:bg-base-900"
	use:enhance={() => {
		busy = true;
		return async ({ result, update }) => {
			busy = false;
			await update({ reset: result.type === 'success' || result.type === 'redirect' });
			if (result.type === 'success') parent = null;
		};
	}}
>
	{#if parent}
		<p class="mb-2 flex items-center gap-2 text-sm text-base-500">
			Replying to {parent.name}
			<button type="button" class="text-accent-600 hover:underline" onclick={() => (parent = null)}>cancel</button>
		</p>
		<input type="hidden" name="parent" value={parent.uri} />
	{/if}
	{#if title}
		<input name="title" required maxlength="128" placeholder="Title" class="mb-2 w-full rounded-lg border border-base-200 bg-transparent px-3 py-2 font-semibold dark:border-base-700" />
	{/if}
	<textarea
		name="text"
		required
		maxlength="2048"
		rows="3"
		{placeholder}
		class="w-full resize-y rounded-lg border border-base-200 bg-transparent px-3 py-2 dark:border-base-700"
		onkeydown={(e) => {
			if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
				e.preventDefault();
				form.requestSubmit();
			}
		}}
	></textarea>
	<div class="mt-2 flex items-center gap-3">
		{#if error}<p class="text-sm text-red-600">{error}</p>{/if}
		<button disabled={busy} class="ml-auto rounded-lg bg-accent-600 px-4 py-1.5 font-semibold text-white hover:bg-accent-700 disabled:opacity-50">
			{busy ? 'Posting…' : label}
		</button>
	</div>
</form>
