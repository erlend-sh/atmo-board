/** One laid-out timeline segment: `i` is its index in the weights given, `left` its column's offset. */
export type LaidSeg = { i: number; col: number; left: number; top: number; h: number };

/**
 * Lays out the timeline's segments, one per run of posts, each `weights[i]` steps of 12px tall before scaling.
 * A short thread keeps a short track (segments grow at most `grow` times), a long one squeezes to fit `max`.
 * Past 50 segments the track wraps into another column to the right, up to four, so it never grows taller
 * than `max`; past 200 the four columns share the segments evenly.
 */
export function railLayout(weights: number[], max: number, grow = 1.5): { segs: LaidSeg[]; trackH: number; cols: number } {
	const UNIT = 12, STEP = 10, PER = 50, COLS = 4;
	const n = weights.length;
	if (!n) return { segs: [], trackH: 0, cols: 1 };
	const per = n > PER * COLS ? Math.ceil(n / COLS) : PER;
	const cols: { w: number; i: number }[][] = [];
	for (let i = 0; i < n; i += per) cols.push(weights.slice(i, i + per).map((w, j) => ({ w, i: i + j })));
	// Each column's gap and smallest height, shrunk only if a full column wouldn't fit otherwise,
	// and the scale that fits it, with segments at the minimum held there.
	const fit = cols.map((c) => {
		const k = c.length;
		let gap = 3, minH = 2;
		if (k * minH + (k - 1) * gap > max) gap = 1;
		if (k * minH + (k - 1) * gap > max) minH = Math.max(0.5, (max - (k - 1) * gap) / k);
		const room = max - (k - 1) * gap;
		let s = room / (c.reduce((a, x) => a + x.w, 0) * UNIT);
		for (let pass = 0; pass < 4; pass++) {
			const small = c.filter((x) => x.w * UNIT * s < minH).length;
			const rest = c.reduce((a, x) => a + (x.w * UNIT * s < minH ? 0 : x.w), 0);
			if (!small || !rest) break;
			s = Math.max(0, room - small * minH) / (rest * UNIT);
		}
		return { gap, minH, s };
	});
	const scale = Math.min(grow, ...fit.map((f) => f.s));
	const segs: LaidSeg[] = [];
	let trackH = 0;
	cols.forEach((c, ci) => {
		let top = 0;
		const { gap, minH } = fit[ci];
		for (const x of c) {
			const h = Math.max(minH, x.w * UNIT * scale);
			segs.push({ i: x.i, col: ci, left: ci * STEP, top, h });
			top += h + gap;
		}
		trackH = Math.max(trackH, top - gap);
	});
	return { segs, trackH, cols: cols.length };
}
