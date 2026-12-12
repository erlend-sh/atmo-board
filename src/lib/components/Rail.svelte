<script lang="ts">
	import type { Snippet } from 'svelte';
	// The rail, far right of a thread or a chat: a grey map of the posts on the
	// page, one segment per post sized by a crude guess at its length. Posts fully
	// on screen are lit; the one last hovered or clicked (`focused`) is marked and
	// numbered. Dates, the position and button labels appear on hover.
	let { posts, total = posts.length, start = 0, from, to, focused = $bindable(null), lit = $bindable([]), actions }: {
		posts: { id: string; len: number }[];
		total?: number;
		/** How many posts come before the first one here, for the number shown. */
		start?: number;
		from?: { label: string; href?: string; title?: string };
		to?: { label: string; title?: string };
		focused?: number | null;
		lit?: number[];
		actions?: Snippet;
	} = $props();

	// Each unit of length is UNIT px; a long run of posts is squeezed to fit MAX_TRACK.
	const UNIT = 12, GAP = 3, MAX_TRACK = 260;
	const segments = $derived.by(() => {
		const weights = posts.map((p) => Math.min(6, Math.max(1, Math.ceil(p.len / 100))));
		const gaps = GAP * Math.max(0, weights.length - 1);
		const natural = weights.reduce((a, b) => a + b, 0) * UNIT;
		const scale = natural + gaps > MAX_TRACK ? Math.max(0, MAX_TRACK - gaps) / natural : 1;
		let top = 0;
		return posts.map((p, i) => {
			const h = Math.max(2, weights[i] * UNIT * scale);
			const seg = { id: p.id, top, h };
			top += h + GAP;
			return seg;
		});
	});
	const trackH = $derived(segments.length ? segments.at(-1)!.top + segments.at(-1)!.h : 0);
	// Fully on screen below the sticky header; a post taller than the screen counts while it covers the middle.
	$effect(() => {
		const ids = posts.map((p) => p.id);
		const onScroll = () => {
			const top = document.querySelector('.top')?.getBoundingClientRect().bottom ?? 0;
			const bottom = window.innerHeight, mid = (top + bottom) / 2;
			const rects = ids.map((id) => document.getElementById(id)?.getBoundingClientRect());
			let on = rects.flatMap((r, i) => (r && r.top >= top - 1 && r.bottom <= bottom + 1 ? [i] : []));
			if (!on.length) on = rects.flatMap((r, i) => (r && r.top <= mid && r.bottom >= mid ? [i] : []));
			lit = on;
		};
		onScroll();
		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', onScroll);
		return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); };
	});
	const picked = $derived(focused !== null && focused < posts.length ? focused : (lit[0] ?? 0));
</script>

<aside class="rail" aria-label="Timeline">
	{#if actions}<div class="rail-actions">{@render actions()}</div>{/if}
	{#if from}
		{#if from.href}<a class="when" href={from.href} title={from.title}>{from.label}</a>{:else}<span class="when" title={from.title}>{from.label}</span>{/if}
	{/if}
	<div class="track" style:height="{trackH}px">
		{#each segments as seg, i (seg.id)}
			<a class="seg" class:on={lit.includes(i)} class:focus={i === picked} onclick={() => (focused = i)} href="#{seg.id}" style:top="{seg.top}px" style:height="{seg.h}px" aria-label="Post {i + 1}"></a>
		{/each}
		{#if segments[picked]}
			<span class="pos" style:top="{segments[picked].top + segments[picked].h / 2 - 9}px">{picked + 1 + start} / {total}</span>
		{/if}
	</div>
	{#if to}<span class="when" title={to.title}>{to.label}</span>{/if}
</aside>

<style>
	/* Centred in its column, on the reply button's axis. */
	.rail { position: sticky; top: 68px; align-self: start; padding-top: 12px; font-size: 13px; color: var(--muted); display: flex; flex-direction: column; align-items: center; text-align: center; }
	.when { display: block; opacity: 0; transition: opacity .15s; }
	.rail:hover .when, .rail:focus-within .when { opacity: 1; }
	a.when:hover { color: var(--text); }
	.track { position: relative; width: 6px; margin: 10px 0; }
	.seg { position: absolute; left: 0; width: 6px; border-radius: 3px; background: color-mix(in srgb, var(--muted) 28%, transparent); transition: background-color .15s; }
	.seg:hover { background: color-mix(in srgb, var(--muted) 60%, transparent); }
	.seg.on { background: var(--muted); }
	.seg.focus { left: -1px; width: 8px; background: var(--text-2); }
	.pos { position: absolute; left: 16px; color: var(--text); font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; opacity: 0; transition: opacity .15s; pointer-events: none; }
	.rail:hover .pos, .rail:focus-within .pos { opacity: 1; }
	.rail-actions { display: grid; justify-items: center; gap: 6px; margin-bottom: 14px; }
	.rail-actions :global(.btn.icon-btn) { gap: 0; height: 28px; padding: 0 7px; }
	.rail-actions :global(.lbl) { max-width: 0; overflow: hidden; white-space: nowrap; opacity: 0; transition: max-width .2s, opacity .15s, margin .2s; }
	.rail-actions :global(.icon-btn:hover .lbl), .rail-actions :global(.icon-btn:focus-visible .lbl) { max-width: 100px; opacity: 1; margin-left: 6px; }
	.rail-actions :global(.reply) { background: var(--surface-2); border-color: transparent; color: var(--text-2); }
	.rail-actions :global(.reply:hover) { background: var(--border); color: var(--text); }
	@media (max-width: 1100px) { .rail { display: none; } }
</style>
