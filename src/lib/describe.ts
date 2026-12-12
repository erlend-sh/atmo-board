// A page description in the top bar is short (about seven words) and never cut off: a longer one shows its
// first sentence or clause, whole.
const DESC_MAX = 50;
export function shortDesc(d: string): string {
	d = d.trim().replace(/\.$/, '');
	if (d.length <= DESC_MAX) return d;
	const sentence = d.split(/(?<=[.!?])\s/)[0].replace(/\.$/, '');
	return sentence.length <= DESC_MAX ? sentence : sentence.split(/[,;:–—]\s/)[0];
}
