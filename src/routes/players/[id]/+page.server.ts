import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

import type { BuildListRow } from '$lib/components/BuildList.svelte';
import { getGameDataBundle } from '$lib/data/game-data';
import { getPlayerCompetition } from '$lib/server/player-profiles';
import { getSupabaseAdminClient } from '$lib/server/supabase-admin';

const PAGE_SIZE = 24;
const PLAYER_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const load: PageServerLoad = async ({ params, locals, url }) => {
	if (!PLAYER_ID.test(params.id) || !locals.supabase) error(404, 'Player not found');

	let { data: profile, error: profileError } = await locals.supabase
		.from('profiles')
		.select('id, display_name, discord_handle, steam_profile')
		.eq('id', params.id)
		.maybeSingle();
	if (profileError?.message.includes('discord_handle') || profileError?.message.includes('steam_profile')) {
		const fallback = await locals.supabase
			.from('profiles')
			.select('id, display_name')
			.eq('id', params.id)
			.maybeSingle();
		profile = fallback.data ? { ...fallback.data, discord_handle: null, steam_profile: null } : null;
		profileError = fallback.error;
	}
	if (profileError) error(500, 'Could not load player profile.');
	if (!profile) error(404, 'Player not found');

	const player = {
		id: profile.id,
		displayName: profile.display_name?.trim() || 'Unknown player',
		discordHandle: profile.discord_handle?.trim() || null,
		steamProfile: profile.steam_profile?.trim() || null
	};
	const profilePath = `/players/${player.id}`;
	const requestedPage = Number(url.searchParams.get('page') ?? '1');
	const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
	const end = page * PAGE_SIZE - 1;
	if (end > 2_147_483_647) redirect(303, `${profilePath}#public-builds`);

	const admin = getSupabaseAdminClient();
	const [builds, competition] = await Promise.all([
		locals.supabase
			.from('builds')
			.select('slug, title, vehicle_id, is_public, star_count, created_at, updated_at', { count: 'exact' })
			.eq('user_id', player.id)
			.eq('is_public', true)
			.order('updated_at', { ascending: false, nullsFirst: false })
			.order('slug')
			.range(end - PAGE_SIZE + 1, end)
			.returns<BuildListRow[]>(),
		admin ? getPlayerCompetition(admin, player.id) : null
	]);

	if (page > 1 && (builds.status === 416 || (!builds.error && !builds.data?.length))) {
		redirect(303, `${profilePath}#public-builds`);
	}
	if (builds.error) error(500, 'Could not load public builds.');

	const totalBuilds = builds.count ?? 0;
	return {
		player,
		profilePath,
		competition,
		builds: builds.data ?? [],
		vehicles: getGameDataBundle().vehicles.map(({ id, name, classLabel }) => ({ id, name, classLabel })),
		totalBuilds,
		page,
		totalPages: Math.max(1, Math.ceil(totalBuilds / PAGE_SIZE))
	};
};
