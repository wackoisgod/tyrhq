<script lang="ts">
	import { page } from '$app/state';
	import { getAbsoluteUrl } from '$lib/site-url';

	let { profilePath }: { profilePath: string } = $props();

	const profileUrl = $derived(getAbsoluteUrl(profilePath, page.url.origin));
	let copyStatus = $state<'idle' | 'copied' | 'manual'>('idle');

	async function copyProfileLink() {
		try {
			await navigator.clipboard.writeText(profileUrl);
			copyStatus = 'copied';
		} catch {
			copyStatus = 'manual';
		}
	}
</script>

<button type="button" class="profile-share" onclick={copyProfileLink}>
	<span class="copy-icon" aria-hidden="true"></span>
	{copyStatus === 'copied' ? 'Link Copied' : 'Copy Profile Link'}
</button>
<span class="sr-only" role="status">
	{copyStatus === 'copied' ? 'Profile link copied.' : copyStatus === 'manual' ? 'Copy the profile link from the field below.' : ''}
</span>
{#if copyStatus === 'manual'}
	<input
		class="hud-input w-full max-w-72 px-3 py-2 text-sm text-[var(--hud-text)]"
		aria-label="Profile link"
		readonly
		value={profileUrl}
		onfocus={(event) => event.currentTarget.select()}
	/>
{/if}

<style>
	.profile-share {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.6rem;
		min-height: 2.65rem;
		padding: 0.5rem 0.85rem;
		border: 1px solid var(--hud-purple-400);
		background: var(--hud-inset);
		color: var(--hud-teal);
		font-size: 0.82rem;
		font-weight: 700;
		white-space: nowrap;
		cursor: pointer;
		transition: background-color 150ms ease, border-color 150ms ease;
	}

	.profile-share:hover { border-color: var(--hud-teal); background: var(--hud-panel-mid); }
	.profile-share:focus-visible { outline: 2px solid var(--hud-teal); outline-offset: 3px; }

	.copy-icon {
		position: relative;
		width: 0.7rem;
		height: 0.7rem;
		border: 1px solid currentColor;
	}

	.copy-icon::after {
		content: '';
		position: absolute;
		inset: -0.24rem 0.12rem 0.12rem -0.24rem;
		border-inline-start: 1px solid currentColor;
		border-block-start: 1px solid currentColor;
	}

	@media (prefers-reduced-motion: reduce) {
		.profile-share { transition: none; }
	}
</style>
