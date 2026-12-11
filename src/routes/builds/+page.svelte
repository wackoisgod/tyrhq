<script lang="ts">
	import BuildList from '$lib/components/BuildList.svelte';
	import ProfileShareButton from '$lib/components/ProfileShareButton.svelte';
	import { getAbsoluteUrl } from '$lib/site-url';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let deleting = $state<string | null>(null);
	let deleteError = $state<string | null>(null);
	let copiedSlug = $state<string | null>(null);

	const savedCount = $derived(data.builds.length);
	const publicCount = $derived(data.builds.filter((build) => build.is_public).length);

	async function deleteBuild(id: string) {
		if (!confirm('Delete this build? This cannot be undone.')) return;
		deleting = id;
		deleteError = null;
		try {
			const res = await fetch('/api/builds', {
				method: 'DELETE',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ id })
			});
			if (!res.ok) {
				const body = await res.json().catch(() => ({ message: 'Delete failed' }));
				deleteError = body.message ?? 'Delete failed';
				return;
			}
			data.builds = data.builds.filter((build) => build.id !== id);
		} catch {
			deleteError = 'Network error. Could not delete build.';
		} finally {
			deleting = null;
		}
	}

	async function copyShareLink(slug: string) {
		try {
			await navigator.clipboard.writeText(
				getAbsoluteUrl(`/builds/${slug}`, window.location.origin)
			);
			copiedSlug = slug;
			setTimeout(() => {
				if (copiedSlug === slug) copiedSlug = null;
			}, 2000);
		} catch {}
	}
</script>

<svelte:head>
	<title>Tyr HQ | My Builds</title>
</svelte:head>

<section class="mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-10" aria-labelledby="my-builds-heading">
	<header class="library-header">
		<div>
			<h1 id="my-builds-heading">My Builds</h1>
			{#if data.authenticated}
				<p class="library-count">{savedCount} saved <span aria-hidden="true">/</span> {publicCount} public</p>
			{/if}
		</div>
		{#if data.authenticated}
			<a href="/tools/builds" class="hud-cta justify-self-end px-4 py-2.5">New Build</a>
			{#if data.user}
				<div class="profile-actions">
					<a href="/players/{data.user.id}" class="hud-link profile-link">View Profile</a>
					<ProfileShareButton profilePath={`/players/${data.user.id}`} />
				</div>
			{/if}
		{/if}
	</header>

	{#if !data.authenticated}
		<div class="library-empty">
			<p>Sign in to view and manage your saved builds.</p>
			<a href="/auth" class="hud-cta px-4 py-2.5">Sign In</a>
		</div>
	{:else}
		{#if deleteError}
			<p class="library-error" role="alert">{deleteError}</p>
		{/if}

		{#if savedCount === 0}
			<div class="library-empty">
				<p>No saved builds yet.</p>
				<a href="/tools/builds" class="hud-link">Open the Build Planner <span aria-hidden="true">→</span></a>
			</div>
		{:else}
			<BuildList builds={data.builds} vehicles={data.vehicles}>
				{#snippet actions(build)}
					{#if build.is_public}
						<button
							type="button"
							class="build-action"
							onclick={() => copyShareLink(build.slug)}
							aria-label="Copy link for {build.title}"
						>
							{copiedSlug === build.slug ? 'Copied' : 'Copy Link'}
						</button>
					{/if}
					<button
						type="button"
						class="build-action build-action--delete"
						disabled={deleting !== null}
						onclick={() => deleteBuild(build.id)}
						aria-label="Delete {build.title}"
					>
						{deleting === build.id ? 'Deleting…' : 'Delete'}
					</button>
				{/snippet}
			</BuildList>
			<span class="sr-only" role="status">{copiedSlug ? 'Build link copied.' : ''}</span>
		{/if}
	{/if}
</section>

<style>
	.library-header {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto auto;
		align-items: end;
		gap: 0.8rem 1rem;
		padding-bottom: 1.35rem;
		border-bottom: 1px solid var(--hud-outline-variant);
	}

	.library-header h1 {
		font: 900 clamp(2.2rem, 5vw, 3.75rem)/1.02 var(--font-display);
		letter-spacing: 0.035em;
		text-transform: uppercase;
		color: var(--hud-text);
	}

	.library-count {
		margin-top: 0.55rem;
		font-size: 0.875rem;
		color: var(--hud-muted);
	}

	.library-count span { margin-inline: 0.3rem; color: var(--hud-dim); }

	.profile-actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 0.85rem;
		min-width: 0;
		max-width: 100%;
	}

	.profile-link { padding-block: 0.6rem; font-size: 0.875rem; font-weight: 700; }

	.library-empty {
		display: grid;
		justify-items: start;
		gap: 0.8rem;
		padding: 1.65rem 0;
		color: var(--hud-muted);
	}

	.library-error {
		padding: 0.75rem 1rem;
		border-inline-start: 2px solid var(--hud-xp-gold);
		background: var(--hud-panel);
		color: var(--hud-text);
	}

	.build-action {
		position: relative;
		min-height: 2.5rem;
		padding: 0.5rem;
		font-size: 0.8rem;
		white-space: nowrap;
		color: var(--hud-muted);
		cursor: pointer;
	}

	.build-action:hover { color: var(--hud-teal); text-decoration: underline; text-underline-offset: 0.2em; }
	.build-action--delete:hover { color: var(--hud-text); }
	.build-action:disabled { opacity: 0.55; cursor: default; }
	.build-action:focus-visible {
		outline: 2px solid var(--hud-teal);
		outline-offset: 2px;
	}

	@media (max-width: 690px) {
		.library-header { grid-template-columns: minmax(0, 1fr) auto; align-items: center; }
		.profile-actions { grid-column: 1 / -1; }
	}
</style>
