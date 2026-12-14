<script lang="ts">
	import { page } from '$app/state';
</script>

<svelte:head>
	<title>Privacy · {page.url.host}</title>
	<meta name="description" content="What this forum stores about you, and what it doesn't." />
</svelte:head>

<article class="privacy">
	<h1>Privacy</h1>
	<p>Reading needs no account, and nothing tracks you: no analytics, ads or third-party trackers.</p>
	<p>Two cookies remember how you left the sidebar. If you sign in, a third keeps you signed in, and the server keeps your sign-in session until you sign out.</p>
	<p>What you post goes to your own atproto account and its Colibri community, not to this site. This site only shows it.</p>
	<p>The host keeps short-lived server logs, which include IP addresses, to keep the site running.</p>
</article>

<style>
	.privacy { max-width: 640px; padding: 32px var(--head-x, 40px); line-height: 1.6; }
	h1 { font-size: 24px; margin-bottom: 16px; }
	p { margin: 0 0 12px; }
</style>
