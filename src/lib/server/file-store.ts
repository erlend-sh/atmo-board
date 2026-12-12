// A small key-value store on disk, one JSON file per key, for OAuth sessions
// that should survive a restart. Point DATA_DIR at a persistent volume.
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync } from 'node:fs';
import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export function fileStore<V>(dir: string) {
	mkdirSync(dir, { recursive: true, mode: 0o700 });
	const path = (key: string) => join(dir, createHash('sha256').update(key).digest('hex') + '.json');
	const load = async (file: string) => {
		try {
			return JSON.parse(await readFile(file, 'utf8')) as { key: string; value: V };
		} catch {
			return undefined;
		}
	};
	return {
		async get(key: string) {
			return (await load(path(key)))?.value;
		},
		async set(key: string, value: V) {
			const file = path(key);
			const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
			await writeFile(tmp, JSON.stringify({ key, value }), { mode: 0o600 });
			await rename(tmp, file);
		},
		async delete(key: string) {
			await rm(path(key), { force: true });
		},
		async clear() {
			for (const f of readdirSync(dir)) await rm(join(dir, f), { force: true });
		},
		async keys(prefix: string) {
			const keys: string[] = [];
			for (const f of readdirSync(dir)) {
				if (!f.endsWith('.json')) continue;
				const entry = await load(join(dir, f));
				if (entry?.key.startsWith(prefix)) keys.push(entry.key);
			}
			return keys;
		}
	};
}
