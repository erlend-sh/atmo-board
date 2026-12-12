const units: [Intl.RelativeTimeFormatUnit, number][] = [
	['year', 31536000],
	['month', 2592000],
	['week', 604800],
	['day', 86400],
	['hour', 3600],
	['minute', 60]
];

/** Compact age, as forum lists show it: 5m, 3h, 2d, 4w, Mar 3. */
export function age(iso: string, now = Date.now()) {
	const s = Math.max(0, (now - Date.parse(iso)) / 1000);
	if (s < 60) return 'now';
	if (s < 3600) return `${Math.floor(s / 60)}m`;
	if (s < 86400) return `${Math.floor(s / 3600)}h`;
	if (s < 604800) return `${Math.floor(s / 86400)}d`;
	if (s < 2592000) return `${Math.floor(s / 604800)}w`;
	return new Date(iso).toLocaleDateString('en', { month: 'short', day: 'numeric' });
}

export function fullDate(iso: string) {
	return new Date(iso).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' });
}

export function relative(iso: string, now = Date.now()) {
	const s = (Date.parse(iso) - now) / 1000;
	const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
	for (const [unit, secs] of units) if (Math.abs(s) >= secs) return rtf.format(Math.round(s / secs), unit);
	return 'just now';
}
