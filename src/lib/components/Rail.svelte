<script lang="ts">
	// The rail, in the grey strip right of a thread or a chat: a grey map of the posts on the
	// page, one segment per run of posts by one person (the posts that read as one, see
	// grouping.ts), sized by a crude guess at its length. Runs with a post fully on screen
	// are lit; the one with the post last hovered or clicked (`focused`) is marked, and that
	// post numbered. Dates and the position appear on hover.
	let { posts, total = posts.length, start = 0, from, to, focused = $bindable(null), lit = $bindable([]) }: {
		/** `joined`: the post continues the run above it. `focused` and `lit` count posts, not runs. */
		posts: { id: string; len: number; joined?: boolean }[];
		total?: number;
		/** How many posts come before the first one here, for the number shown. */
		start?: number;
		from?: { label: string; href?: string; title?: string };
		to?: { label: string; title?: string };
		focused?: number | null;
		lit?: number[];
	} = $props();

	// Segments are sized by length, then squeezed so the track fits about 3/5 down the screen.
	// A short thread keeps a short track: segments grow at most GROW times their natural size.
	const UNIT = 12, GAP = 3, GROW = 1.5;
	let vh = $state(800);
	// It also leaves room for whatever sits below it in the right sidebar (the people list, the Privacy link),
	// so the sidebar never needs scrolling. Only a very long thread on a very short screen can still overflow.
	let railEl = $state<HTMLElement>();
	let room = $state(Infinity);
	const trackMax = $derived(Math.max(120, Math.min(Math.round(vh * 0.6 - 95), room)));
	// Runs: the index of each post's run, and each run's first post and total length.
	const runOf = $derived.by(() => {
		let r = -1;
		return posts.map((p, i) => (i === 0 || !p.joined ? ++r : r));
	});
	const runs = $derived.by(() => {
		const out: { id: string; first: number; len: number }[] = [];
		posts.forEach((p, i) => {
			if (runOf[i] === out.length) out.push({ id: p.id, first: i, len: 0 });
			out[runOf[i]].len += p.len;
		});
		return out;
	});
	const segments = $derived.by(() => {
		const weights = runs.map((p) => Math.min(6, Math.max(1, Math.ceil(p.len / 100))));
		const gaps = GAP * Math.max(0, weights.length - 1);
		const natural = weights.reduce((a, b) => a + b, 0) * UNIT;
		const scale = natural ? Math.min(GROW, Math.max(0, trackMax - gaps) / natural) : 1;
		let top = 0;
		return runs.map((p, i) => {
			const h = Math.max(2, weights[i] * UNIT * scale);
			const seg = { id: p.id, first: p.first, top, h };
			top += h + GAP;
			return seg;
		});
	});
	const trackH = $derived(segments.length ? segments.at(-1)!.top + segments.at(-1)!.h : 0);
	$effect(() => {
		void trackH; void vh;
		const side = railEl?.closest('.side') as HTMLElement | null;
		if (!side) return;
		const top = side.getBoundingClientRect().top - side.scrollTop;
		const bottom = Math.max(...[...side.children].map((k) => k.getBoundingClientRect().bottom));
		const other = bottom - top - trackH;
		const next = Math.round(side.clientHeight - parseFloat(getComputedStyle(side).paddingBottom) - 40 - other);
		if (next !== room) room = next;
	});
	// While the content body scrolls, the times and position show dimmed, and fade once it stops.
	let scrolling = $state(false);
	$effect(() => {
		let t: ReturnType<typeof setTimeout>;
		const on = () => { scrolling = true; clearTimeout(t); t = setTimeout(() => (scrolling = false), 900); };
		window.addEventListener('scroll', on, { passive: true });
		return () => { window.removeEventListener('scroll', on); clearTimeout(t); };
	});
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
	const pickedRun = $derived(runOf[picked] ?? 0);
	const litRuns = $derived(new Set(lit.map((i) => runOf[i])));
	// The dates sit beside the track's ends. The position label follows its segment but never covers them:
	// at either end it rests just below the first date or just above the last.
	let fromH = $state(0), toH = $state(0), posH = $state(0);
	const posTop = $derived.by(() => {
		const seg = segments[pickedRun];
		if (!seg) return 0;
		let top = seg.top + seg.h / 2 - 9;
		if (to && toH) top = Math.min(top, trackH + 3 - toH - posH - 2);
		if (from && fromH) top = Math.max(top, -3 + fromH + 2);
		return top;
	});
</script>

<svelte:window bind:innerHeight={vh} />

<aside class="rail" class:few={posts.length < 5} class:scrolling bind:this={railEl} aria-label="Timeline"><div class="col">
	<div class="track" style:height="{trackH}px">
		{#if from}
			{#if from.href}<a class="when from" href={from.href} title={from.title} bind:offsetHeight={fromH}>{from.label}</a>{:else}<span class="when from" title={from.title} bind:offsetHeight={fromH}>{from.label}</span>{/if}
		{/if}
		{#if to}<span class="when to" title={to.title} bind:offsetHeight={toH}>{to.label}</span>{/if}
		{#each segments as seg, i (seg.id)}
			<a class="seg" class:on={litRuns.has(i)} class:focus={i === pickedRun} onclick={() => (focused = seg.first)} href="#{seg.id}" style:top="{seg.top}px" style:height="{seg.h}px" aria-label="Post {seg.first + 1 + start}"></a>
		{/each}
		{#if segments[pickedRun]}
			<span class="pos" style:top="{posTop}px" bind:offsetHeight={posH}>{picked + 1 + start} / {total}<small>posts</small></span>
		{/if}
	</div>
</div></aside>

<style>
	/* In the grey strip (inside Side), under its search, towards the strip's left. */
	.rail { padding: 18px 0 0 4px; font-size: 13px; color: var(--muted); }
	.col { width: max-content; display: flex; flex-direction: column; align-items: flex-start; }
	/* Dates beside the top and bottom of the track, shown on hover; none of the labels show under five posts. */
	.when { position: absolute; left: 16px; white-space: nowrap; line-height: 1.3; opacity: 0; transition: opacity .15s; }
	.when.from { top: -3px; }
	.when.to { bottom: -3px; }
	.few .when, .few .pos { display: none; }
	.rail.scrolling .when, .rail.scrolling .pos { opacity: .45; }
	.rail:hover .when, .rail:focus-within .when { opacity: 1; }
	a.when:hover { color: var(--text); }
	/* The track's centre and the avatars below it sit on the search icon's centre, 17px into the strip's content. */
	.track { position: relative; width: 6px; margin: 10px 0 10px 10px; }
	.seg { position: absolute; left: 0; width: 6px; border-radius: 3px; background: color-mix(in srgb, var(--muted) 28%, transparent); transition: background-color .15s; }
	.seg:hover { background: color-mix(in srgb, var(--muted) 60%, transparent); }
	.seg.on { background: var(--muted); }
	.seg.focus { left: -1px; width: 8px; background: var(--text-2); }
	.pos { position: absolute; left: 16px; color: var(--text); font-weight: 600; line-height: 1.3; text-align: left; font-variant-numeric: tabular-nums; white-space: nowrap; opacity: 0; transition: opacity .15s; pointer-events: none; }
	.pos small { display: block; font-weight: 400; font-size: 12px; line-height: 1.2; color: var(--muted); }
	.rail:hover .pos, .rail:focus-within .pos { opacity: 1; }
</style>
