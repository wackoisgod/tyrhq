<script lang="ts">
	import BuildList from '$lib/components/BuildList.svelte';
	import ProfileShareButton from '$lib/components/ProfileShareButton.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const player = $derived(data.player);
	const competition = $derived(data.competition);
	const isOwner = $derived(data.user?.id === player.id);
	const profileTitle = $derived(`${player.displayName} | Tyr HQ Player Profile`);
	const description = $derived(`View public tank builds by ${player.displayName} on Tyr HQ.`);

	const stats = $derived(competition?.stats);
	const seriesPlayed = $derived(stats ? stats.seriesWins + stats.seriesLosses : 0);
	const gamesPlayed = $derived(stats ? stats.gameWins + stats.gameLosses : 0);
	const seriesWinRate = $derived(
		stats && seriesPlayed > 0 ? Math.round((stats.seriesWins / seriesPlayed) * 100) : 0
	);
	const gameWinRate = $derived(
		stats && gamesPlayed > 0 ? Math.round((stats.gameWins / gamesPlayed) * 100) : 0
	);

	function buildPageHref(page: number) {
		const query = page > 1 ? `?page=${page}` : '';
		return `${data.profilePath}${query}#public-builds`;
	}

	function initials(name: string) {
		return name
			.split(/\s+/)
			.filter(Boolean)
			.slice(0, 2)
			.map((part) => part[0]?.toUpperCase())
			.join('') || 'TY';
	}

	function formatDate(iso: string) {
		return new Date(iso).toLocaleDateString(undefined, {
			year: 'numeric',
			month: 'short',
			day: 'numeric'
		});
	}

	function statusLabel(status: string) {
		if (status === 'in_progress') return 'Live';
		if (status === 'open') return 'Registered';
		if (status === 'completed') return 'Completed';
		if (status === 'cancelled') return 'Cancelled';
		return status;
	}
</script>

<svelte:head>
	<title>{profileTitle}</title>
	<meta name="description" content={description} />
	<meta property="og:title" content={profileTitle} />
	<meta property="og:description" content={description} />
</svelte:head>

<section class="mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-10" aria-labelledby="player-heading">
	<nav class="player-breadcrumb" aria-label="Breadcrumb">
		<a href="/community">Community</a>
		<span aria-hidden="true">/</span>
		<span>Player profile</span>
	</nav>

	<header class="player-hero">
		<div class="player-avatar" aria-hidden="true">{initials(player.displayName)}</div>
		<div class="player-identity">
			<h1 id="player-heading">{player.displayName}</h1>
			{#if competition?.currentTeams.length}
				<div class="player-team-line">
					{#each competition.currentTeams as team (team.id)}
						<a href="/teams/{team.slug}" class="player-team">
							<strong>{team.name}</strong>
							<span aria-hidden="true">·</span>
							<small>{team.role}</small>
						</a>
					{/each}
				</div>
			{/if}
			{#if player.discordHandle || player.steamProfile}
				<div class="player-social-links">
					{#if player.discordHandle}
						<span>Discord <strong>{player.discordHandle}</strong></span>
					{/if}
					{#if player.steamProfile}
						<span>Steam <strong>{player.steamProfile}</strong></span>
					{/if}
				</div>
			{/if}
		</div>
		<div class="player-profile-actions">
			{#key player.id}
				<ProfileShareButton profilePath={data.profilePath} />
			{/key}
			{#if competition?.history.length}
				<a class="hud-link text-sm" href="#tournament-history">Tournament History <span aria-hidden="true">↓</span></a>
			{/if}
		</div>
	</header>

	<section id="public-builds" class="mt-7 scroll-mt-6" aria-labelledby="public-builds-heading">
		<div class="player-section-heading">
			<h2 id="public-builds-heading">Public Builds</h2>
			<span>{data.totalBuilds} build{data.totalBuilds === 1 ? '' : 's'}</span>
		</div>
		{#if data.builds.length}
			<BuildList builds={data.builds} vehicles={data.vehicles} />
			{#if data.totalPages > 1}
				<nav class="mt-4 flex flex-wrap items-center justify-between gap-3" aria-label="Public builds pages">
					<span class="hud-label">Page {data.page} of {data.totalPages}</span>
					<div class="flex flex-wrap gap-2">
						{#if data.page > 1}
							<a class="hud-cta-ghost px-4 py-2" href={buildPageHref(data.page - 1)} rel="prev">Previous</a>
						{/if}
						{#if data.page < data.totalPages}
							<a class="hud-cta-ghost px-4 py-2" href={buildPageHref(data.page + 1)} rel="next">Next</a>
						{/if}
					</div>
				</nav>
			{/if}
		{:else}
			<div class="player-empty">
				<p>No public builds yet.</p>
				{#if isOwner}
					<a href="/builds" class="hud-link mt-2 inline-block">Manage My Builds <span aria-hidden="true">→</span></a>
				{/if}
			</div>
		{/if}
	</section>

	{#if competition && stats && competition.history.length > 0}
		<section id="tournament-history" class="player-history scroll-mt-6" aria-labelledby="tournament-history-heading">
			<div class="player-section-heading">
				<h2 id="tournament-history-heading">Tournament History</h2>
				<span>{competition.history.length} roster appearance{competition.history.length === 1 ? '' : 's'}</span>
			</div>

			<div class="player-stat-grid">
				<article class="player-stat">
					<span class="hud-label">Tournaments played</span>
					<strong class="hud-numeric">{stats.tournamentsPlayed}</strong>
					<small>Events with a completed team series</small>
				</article>
				<article class="player-stat">
					<span class="hud-label">Series record</span>
					{#if seriesPlayed > 0}
						<strong class="hud-numeric">{stats.seriesWins}<i>–</i>{stats.seriesLosses}</strong>
						<small>{seriesWinRate}% team win rate · {stats.seriesAppearances} series</small>
					{:else}
						<strong class="hud-numeric">—</strong>
						<small>No completed team series</small>
					{/if}
				</article>
				<article class="player-stat player-stat--games">
					<span class="hud-label">Game record</span>
					{#if gamesPlayed > 0}
						<strong class="hud-numeric">{stats.gameWins}<i>–</i>{stats.gameLosses}</strong>
						<small>{gameWinRate}% win rate · {stats.gameAppearances} game{stats.gameAppearances === 1 ? '' : 's'} played</small>
					{:else}
						<strong class="hud-numeric">—</strong>
						<small>{stats.gameAppearances > 0 ? 'Game results not recorded' : 'No recorded game appearances'}</small>
					{/if}
				</article>
				<article class="player-stat player-stat--honors">
					<span class="hud-label">Tournament honors</span>
					<div class="player-honor-values">
						<strong class="hud-numeric">{stats.titles}<small>Titles</small></strong>
						<strong class="hud-numeric">{stats.topFourFinishes}<small>Top 4</small></strong>
					</div>
				</article>
			</div>

			<div class="player-history-list">
				{#each competition.history as entry}
					<article
						class="history-card"
						class:history-card--champion={entry.finish.tier === 'champion'}
						class:history-card--podium={entry.finish.tier === 'runner_up' || entry.finish.tier === 'semifinalist'}
						class:history-card--active={entry.finish.tier === 'active'}
					>
						<div class="history-logo" aria-hidden="true">
							{#if entry.tournament.logoUrl}
								<img src={entry.tournament.logoUrl} alt="" />
							{:else}
								<span>{initials(entry.tournament.name)}</span>
							{/if}
						</div>
						<div class="history-main">
							<div class="history-title-row">
								<div>
									<p class="hud-eyebrow">{formatDate(entry.tournament.startsAt)}</p>
									<h3><a href="/tournaments/{entry.tournament.slug}">{entry.tournament.name}</a></h3>
								</div>
								<span class="history-status" class:history-status--live={entry.tournament.status === 'in_progress'}>
									{statusLabel(entry.tournament.status)}
								</span>
							</div>
							<div class="history-meta">
								<span>Represented</span>
								{#if entry.team.isDisabled}
									<strong>{entry.team.name}</strong>
								{:else}
									<a href="/teams/{entry.team.slug}">{entry.team.name}</a>
								{/if}
								{#if entry.seed}<span>Seed #{entry.seed}</span>{/if}
								{#if entry.source === 'free_agent'}<span class="history-pickup">Free-agent pickup</span>{/if}
							</div>
						</div>
						<div class="history-result">
							<span class="history-placement">{entry.finish.placementLabel ?? entry.finish.label}</span>
							{#if entry.finish.placementLabel && entry.finish.placementLabel !== entry.finish.label}
								<strong>{entry.finish.label}</strong>
							{/if}
						</div>
						<div class="history-records">
							<div>
								<span>Series</span>
								<strong class="hud-numeric">
									{entry.record.seriesWins + entry.record.seriesLosses > 0 ? `${entry.record.seriesWins}–${entry.record.seriesLosses}` : '—'}
								</strong>
							</div>
							<div>
								<span>Games</span>
								<strong class="hud-numeric">
									{entry.record.gameWins + entry.record.gameLosses > 0 ? `${entry.record.gameWins}–${entry.record.gameLosses}` : '—'}
								</strong>
							</div>
						</div>
						<a class="history-link" href="/tournaments/{entry.tournament.slug}" aria-label="View {entry.tournament.name}">
							<span>View event</span><b aria-hidden="true">→</b>
						</a>
					</article>
				{/each}
			</div>
		</section>

		<p class="player-record-note">
			Series results and tournament placements credit the full registered roster. Game results count only recorded games
			where this pilot appears in the lineup. Tied semifinal finishes are shown as 3rd–4th.
		</p>
	{/if}
</section>

<style>
	.player-breadcrumb {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.6rem;
		margin-bottom: 0.85rem;
		color: var(--hud-muted);
		font-size: 0.82rem;
	}

	.player-breadcrumb a { color: var(--hud-teal); }
	.player-breadcrumb a:hover { text-decoration: underline; text-underline-offset: 0.2em; }

	.player-hero {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: 1.25rem;
		min-height: 9.5rem;
		padding: clamp(1.05rem, 3vw, 1.8rem);
		border: 1px solid var(--hud-purple-500);
		background:
			linear-gradient(90deg, var(--hud-inset) 0%, var(--hud-inset) 25%, rgb(15 21 33 / 79%) 70%, rgb(15 21 33 / 81%)),
			url('/images/tyr-open-playtest-hero.webp') right 61% / cover;
	}

	.player-avatar {
		display: grid;
		place-items: center;
		width: clamp(3.75rem, 7vw, 4.9rem);
		aspect-ratio: 1;
		border: 1px solid var(--hud-purple-400);
		border-left: 2px solid var(--hud-teal);
		background: var(--hud-panel-mid);
		color: var(--hud-teal);
		font: 900 clamp(1.45rem, 3vw, 2rem)/1 var(--font-display);
		letter-spacing: 0.05em;
	}

	.player-identity { min-width: 0; overflow-wrap: anywhere; }
	.player-identity h1 {
		font: 900 clamp(2.15rem, 5vw, 3.75rem)/1.02 var(--font-display);
		letter-spacing: 0.035em;
		text-transform: uppercase;
		color: var(--hud-text);
	}

	.player-team-line, .player-social-links { display: flex; flex-wrap: wrap; gap: 0.45rem 0.9rem; margin-top: 0.65rem; }
	.player-team { display: inline-flex; flex-wrap: wrap; gap: 0.25rem 0.45rem; align-items: baseline; color: var(--hud-muted); }
	.player-team strong { color: var(--hud-teal); font-size: 0.84rem; }
	.player-team:hover strong { text-decoration: underline; text-underline-offset: 0.2em; }
	.player-team small { font-size: 0.76rem; text-transform: capitalize; }
	.player-social-links { color: var(--hud-muted); font-size: 0.8rem; }
	.player-social-links strong { margin-inline-start: 0.25rem; color: var(--hud-text); }

	.player-profile-actions { display: grid; justify-items: end; gap: 0.7rem; min-width: 0; }
	.player-profile-actions a span { margin-inline-start: 0.2rem; }

	.player-empty {
		padding: 1.2rem;
		border: 1px solid var(--hud-outline-variant);
		background: var(--hud-panel);
		color: var(--hud-muted);
		font-size: 0.875rem;
	}

	.player-stat-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.75rem; margin: 0 0 0.9rem; }
	.player-stat { position: relative; min-height: 8.5rem; padding: 1.25rem; background: linear-gradient(180deg, rgba(26, 34, 51, 0.94), rgba(13, 17, 26, 0.98)); box-shadow: inset 0 0 0 1px rgba(160, 170, 217, 0.12); }
	.player-stat::before { content: ''; position: absolute; left: 0; top: 0; width: 2px; height: 45%; background: var(--hud-purple-300, var(--hud-ally)); }
	.player-stat > strong { display: block; margin-top: 0.75rem; font-size: 2rem; color: var(--hud-text); }
	.player-stat > strong i { padding: 0 0.22rem; font-style: normal; color: var(--hud-dim); }
	.player-stat > small { display: block; margin-top: 0.35rem; font-family: var(--font-mono); font-size: 0.64rem; color: var(--hud-muted); }
	.player-stat--games::before { background: var(--hud-teal); }
	.player-stat--honors::before { height: 100%; background: #ffd166; box-shadow: 0 0 16px rgba(255, 209, 102, 0.35); }
	.player-honor-values { display: flex; gap: 1.5rem; margin-top: 0.75rem; }
	.player-honor-values strong { font-size: 1.7rem; color: #ffd166; }
	.player-honor-values small { display: block; margin-top: 0.15rem; font-family: var(--font-mono); font-size: 0.55rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--hud-muted); }

	.player-history { margin-top: 2.5rem; }
	.player-section-heading { display: flex; align-items: end; justify-content: space-between; gap: 0.5rem 1rem; margin-bottom: 0.8rem; padding-bottom: 0.65rem; border-bottom: 1px solid var(--hud-outline-variant); }
	.player-section-heading h2 { font-family: var(--font-display); font-size: clamp(1.65rem, 3vw, 2.25rem); font-weight: 900; letter-spacing: 0.05em; text-transform: uppercase; color: var(--hud-text); }
	.player-section-heading > span { font-family: var(--font-mono); font-size: 0.7rem; letter-spacing: 0.05em; text-transform: uppercase; color: var(--hud-muted); }
	.player-history-list { display: flex; flex-direction: column; gap: 0.65rem; }

	.history-card { position: relative; display: grid; grid-template-columns: 4rem minmax(0, 1fr) minmax(6rem, auto) auto auto; gap: 1rem; align-items: center; min-height: 7.5rem; padding: 1rem 1.1rem; overflow: hidden; background: linear-gradient(90deg, rgba(21, 28, 43, 0.98), rgba(12, 17, 27, 0.98)); box-shadow: inset 3px 0 0 rgba(160, 170, 217, 0.35), inset 0 0 0 1px rgba(160, 170, 217, 0.11); }
	.history-card::after { content: ''; position: absolute; right: 0; top: 0; width: 5rem; height: 1px; background: rgba(153, 247, 255, 0.25); }
	.history-card--champion { box-shadow: inset 3px 0 0 #ffd166, inset 0 0 0 1px rgba(255, 209, 102, 0.18), 0 10px 35px rgba(255, 209, 102, 0.06); }
	.history-card--podium { box-shadow: inset 3px 0 0 var(--hud-purple-300, #a0aad9), inset 0 0 0 1px rgba(160, 170, 217, 0.16); }
	.history-card--active { box-shadow: inset 3px 0 0 var(--hud-teal), inset 0 0 0 1px rgba(153, 247, 255, 0.15), 0 10px 35px rgba(153, 247, 255, 0.05); }
	.history-logo { display: grid; width: 3.7rem; height: 3.7rem; place-items: center; overflow: hidden; background: rgba(10, 15, 24, 0.8); box-shadow: inset 0 0 0 1px rgba(160, 170, 217, 0.18); font-family: var(--font-display); font-weight: 900; color: var(--hud-teal); }
	.history-logo img { width: 100%; height: 100%; object-fit: cover; }
	.history-main { min-width: 0; }
	.history-title-row { display: flex; align-items: start; justify-content: space-between; gap: 0.75rem; }
	.history-title-row h3 { margin-top: 0.3rem; overflow: hidden; font-size: 1rem; font-weight: 800; text-overflow: ellipsis; white-space: nowrap; color: var(--hud-text); }
	.history-title-row h3 a:hover { color: var(--hud-teal); }
	.history-status { padding: 0.3rem 0.45rem; border: 1px solid rgba(160, 170, 217, 0.22); font-family: var(--font-mono); font-size: 0.52rem; font-weight: 800; letter-spacing: 0.13em; text-transform: uppercase; color: var(--hud-muted); }
	.history-status--live { border-color: rgba(153, 247, 255, 0.35); color: var(--hud-teal); }
	.history-meta { display: flex; flex-wrap: wrap; gap: 0.45rem 0.8rem; margin-top: 0.65rem; font-size: 0.7rem; color: var(--hud-dim); }
	.history-meta a, .history-meta strong { color: var(--hud-text); }
	.history-meta a:hover { color: var(--hud-teal); }
	.history-pickup { color: var(--hud-teal) !important; }
	.history-result { display: flex; flex-direction: column; align-items: flex-start; gap: 0.3rem; }
	.history-placement { font-family: var(--font-display); font-size: 1.1rem; font-weight: 900; letter-spacing: 0.05em; text-transform: uppercase; color: var(--hud-text); }
	.history-card--champion .history-placement { color: #ffd166; text-shadow: 0 0 16px rgba(255, 209, 102, 0.2); }
	.history-result strong { font-family: var(--font-mono); font-size: 0.55rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--hud-dim); }
	.history-records { display: flex; gap: 1rem; }
	.history-records > div { min-width: 3rem; }
	.history-records span { display: block; font-family: var(--font-mono); font-size: 0.5rem; letter-spacing: 0.15em; text-transform: uppercase; color: var(--hud-dim); }
	.history-records strong { display: block; margin-top: 0.25rem; color: var(--hud-text); }
	.history-link { display: flex; align-items: center; gap: 0.5rem; font-family: var(--font-mono); font-size: 0.55rem; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; color: var(--hud-teal); }
	.history-link b { font-size: 1rem; transition: transform 150ms ease; }
	.history-link:hover b { transform: translateX(0.25rem); }
	.player-record-note { max-width: 54rem; margin-top: 1.25rem; font-size: 0.72rem; line-height: 1.65; color: var(--hud-dim); }

	@media (max-width: 900px) {
		.player-stat-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
		.history-card { grid-template-columns: 3.7rem minmax(0, 1fr) auto; }
		.history-result, .history-records { grid-column: 2; }
		.history-link { grid-column: 3; grid-row: 1 / 4; }
		.history-logo { grid-row: 1 / 4; }
	}

	@media (max-width: 640px) {
		.player-hero { grid-template-columns: auto minmax(0, 1fr); gap: 0.85rem; }
		.player-profile-actions { grid-column: 1 / -1; justify-items: start; }
		.player-stat { min-height: 7rem; padding: 0.9rem; }
		.player-honor-values { gap: 0.8rem; }
		.player-section-heading { align-items: baseline; flex-wrap: wrap; }
		.history-card { grid-template-columns: 3.5rem minmax(0, 1fr); padding: 1rem; }
		.history-logo { grid-row: 1; }
		.history-main { grid-column: 2; }
		.history-title-row { align-items: start; flex-direction: column; }
		.history-title-row h3 { white-space: normal; }
		.history-result, .history-records, .history-link { grid-column: 2; grid-row: auto; }
		.history-link { margin-top: 0.35rem; }
	}

</style>
