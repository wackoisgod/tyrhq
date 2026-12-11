<script module lang="ts">
	export type BuildListRow = {
		slug: string;
		title: string;
		vehicle_id: string;
		is_public: boolean | null;
		star_count: number;
		created_at: string | null;
		updated_at: string | null;
	};
</script>

<script lang="ts" generics="Build extends BuildListRow">
	import type { Snippet } from 'svelte';
	import type { VehicleRecord } from '$lib/types/game';

	let {
		builds,
		vehicles,
		actions
	}: {
		builds: Build[];
		vehicles: Pick<VehicleRecord, 'id' | 'name' | 'classLabel'>[];
		actions?: Snippet<[Build]>;
	} = $props();

	const vehicleMap = $derived(new Map(vehicles.map((vehicle) => [vehicle.id, vehicle])));
	const dateFormat = new Intl.DateTimeFormat('en-US', {
		month: 'short',
		day: 'numeric',
		year: 'numeric'
	});
</script>

<ul class="build-list" aria-label={actions ? 'Saved builds' : 'Public builds'}>
	{#each builds as build (build.slug)}
		{@const vehicle = vehicleMap.get(build.vehicle_id)}
		{@const updated = build.updated_at ?? build.created_at}
		<li class="build-row">
			<div class="build-name">
				<svelte:element this={actions ? 'h2' : 'h3'} class="build-title">
					<a href="/tools/builds?slug={build.slug}" title={actions ? 'Edit build' : 'Open build'}>{build.title}</a>
				</svelte:element>
				<p>{vehicle?.name ?? build.vehicle_id}{vehicle?.classLabel ? ` · ${vehicle.classLabel}` : ''}</p>
			</div>
			<div class="build-status">
				{#if actions}
					<span class="visibility" class:visibility--public={build.is_public}>
						{build.is_public ? 'Public' : 'Private'}
					</span>
				{/if}
				{#if build.is_public && build.star_count > 0}
					<span class="build-stars" aria-label="{build.star_count} {build.star_count === 1 ? 'star' : 'stars'}">
						<span aria-hidden="true">★</span> {build.star_count}
					</span>
				{/if}
			</div>
			<div class="build-date">
				{#if updated}
					<time datetime={updated} title="Last updated">{dateFormat.format(new Date(updated))}</time>
				{/if}
			</div>
			<div class="build-actions">
				{#if actions}
					{@render actions(build)}
				{:else}
					<span class="build-open" aria-hidden="true">Open Build →</span>
				{/if}
			</div>
		</li>
	{/each}
</ul>

<style>
	.build-list {
		background: var(--hud-panel);
		border-inline: 1px solid var(--hud-outline-variant);
	}

	.build-row {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr) 7rem 7rem 9rem;
		align-items: center;
		gap: 0.35rem 1.1rem;
		min-height: 4.65rem;
		padding: 0.6rem 1.15rem;
		border-bottom: 1px solid var(--hud-outline-variant);
		transition: background-color 150ms ease;
	}

	.build-row:first-child { border-top: 1px solid var(--hud-outline-variant); }
	.build-row:hover, .build-row:focus-within { background: var(--hud-panel-mid); }

	.build-name { min-width: 0; overflow-wrap: anywhere; }
	.build-title { font-size: 1rem; font-weight: 700; line-height: 1.3; color: var(--hud-text); }
	.build-title a::after { content: ''; position: absolute; inset: 0; }
	.build-title a:hover { color: var(--hud-teal); text-decoration: underline; text-underline-offset: 0.2em; }
	.build-title a:focus-visible { outline: 2px solid var(--hud-teal); outline-offset: 2px; }
	.build-name p { margin-top: 0.25rem; font-size: 0.8rem; color: var(--hud-muted); }

	.build-status { display: flex; flex-wrap: wrap; align-items: center; gap: 0.4rem 0.65rem; }
	.visibility {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		font-size: 0.78rem;
		color: var(--hud-muted);
	}

	.visibility::before {
		content: '';
		width: 0.35rem;
		height: 0.35rem;
		background: currentColor;
	}

	.visibility--public { color: var(--hud-teal); }
	.build-stars, .build-date { font-size: 0.78rem; color: var(--hud-muted); }
	.build-stars > span { color: var(--hud-xp-gold); }

	.build-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 0.1rem; }
	.build-open { padding-inline-end: 0.5rem; color: var(--hud-teal); font-size: 0.8rem; white-space: nowrap; }

	@media (max-width: 690px) {
		.build-row { grid-template-columns: minmax(0, 1fr) auto; gap: 0.35rem 0.8rem; padding: 0.8rem; }
		.build-status { justify-content: flex-end; }
		.build-date { align-self: center; }
		.build-actions { grid-column: 2; }
	}

	@media (prefers-reduced-motion: reduce) {
		.build-row { transition: none; }
	}
</style>
