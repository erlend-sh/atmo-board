// Markdown from other people's records (wiki pages) to HTML that is safe to
// show: raw HTML in the source is shown as text, links and images keep only
// http(s), mailto and same-site addresses, and [[wiki links]] point at the
// forum's own copy of the page.
import { Marked, type Tokens } from 'marked';

const esc = (s: string) =>
	s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** An address that is safe in href or src, or undefined. */
function safeUrl(href: string) {
	const h = href.trim();
	if (/^(https?:|mailto:)/i.test(h) || /^\/(?!\/)/.test(h) || h.startsWith('#')) return h;
	return undefined;
}

export const slugify = (s: string) =>
	s.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');

export function renderMarkdown(md: string, wikiLink: (slug: string) => string) {
	const marked = new Marked({
		gfm: true,
		breaks: true,
		renderer: {
			html: ({ text }: Tokens.HTML | Tokens.Tag) => esc(text),
			link({ href, title, tokens }: Tokens.Link) {
				const body = this.parser.parseInline(tokens);
				const url = safeUrl(href);
				if (!url) return body;
				const ext = /^https?:/i.test(url);
				return `<a href="${esc(url)}"${title ? ` title="${esc(title)}"` : ''}${ext ? ' target="_blank" rel="noopener nofollow ugc"' : ''}>${body}</a>`;
			},
			image({ href, title, text }: Tokens.Image) {
				const url = safeUrl(href);
				if (!url || !/^https:/i.test(url)) return esc(text);
				return `<img src="${esc(url)}" alt="${esc(text)}"${title ? ` title="${esc(title)}"` : ''} loading="lazy">`;
			}
		}
	});
	// [[Page]] and [[Page|label]] become links to the page here.
	const withLinks = md.replace(/\[\[([^\]|\n]+)(?:\|([^\]\n]+))?\]\]/g, (_, target: string, label?: string) =>
		`[${(label ?? target).replace(/[[\]]/g, '')}](${wikiLink(slugify(target))})`
	);
	return marked.parse(withLinks, { async: false }) as string;
}
