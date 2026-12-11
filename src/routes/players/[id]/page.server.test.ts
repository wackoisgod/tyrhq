import { createClient } from '@supabase/supabase-js';
import { describe, expect, it, vi } from 'vitest';

import { load } from './+page.server';

vi.mock('$lib/server/supabase-admin', () => ({
	getSupabaseAdminClient: () => null
}));

const playerId = 'c387ce42-57aa-42bb-ad27-f096a39ecfaa';

function isProfileRequest(request: URL) {
	return request.pathname.endsWith('/profiles');
}

function setup({ hasProfile = true, publicBuildCount = 1, search = '' } = {}) {
	const requests: URL[] = [];
	const fetcher: typeof fetch = async (input) => {
		const request = new URL(String(input));
		requests.push(request);

		if (isProfileRequest(request)) {
			return Response.json(
				hasProfile ? [{ id: playerId, display_name: 'Test Pilot' }] : []
			);
		}

		const builds = [
			...Array.from({ length: publicBuildCount }, (_, index) => ({
				slug: `public-build-${index + 1}`,
				owner: playerId,
				public: true
			})),
			{ slug: 'private-loadout', owner: playerId, public: false },
			{ slug: 'another-pilots-loadout', owner: 'another-pilot', public: true }
		].filter((build) => {
			const owner = request.searchParams.get('user_id');
			const visibility = request.searchParams.get('is_public');
			return (!owner || owner === `eq.${build.owner}`) && (!visibility || visibility === `eq.${build.public}`);
		});

		const start = Number(request.searchParams.get('offset') ?? '0');
		const limit = Number(request.searchParams.get('limit') ?? builds.length);
		const page = builds.slice(start, start + limit);
		return Response.json(page.map(({ slug }) => ({ slug })), {
			headers: { 'Content-Range': `${start}-${start + page.length - 1}/${builds.length}` }
		});
	};
	const supabase = createClient('https://supabase.example.com', 'test-key', {
		auth: { autoRefreshToken: false, persistSession: false },
		global: { fetch: fetcher }
	});

	const event = {
		params: { id: playerId },
		locals: { supabase },
		url: new URL(`https://www.tyrhq.com/players/${playerId}${search}`)
	} as Parameters<typeof load>[0];

	return { event, requests };
}

describe('public player profiles', () => {
	it('shows only the player’s public builds even when the database client can read private builds', async () => {
		const { event } = setup();
		const result = await load(event);

		expect(result).toMatchObject({
			player: { displayName: 'Test Pilot' },
			profilePath: `/players/${playerId}`,
			builds: [{ slug: 'public-build-1' }],
			totalBuilds: 1
		});
	});

	it('requests the next page using a stable build order', async () => {
		const { event, requests } = setup({ publicBuildCount: 25, search: '?page=2' });
		expect(await load(event)).toMatchObject({
			builds: [{ slug: 'public-build-25' }],
			page: 2,
			totalPages: 2
		});

		const buildRequest = requests.find((request) => request.pathname.endsWith('/builds'));
		expect(buildRequest?.searchParams.get('offset')).toBe('24');
		expect(buildRequest?.searchParams.get('limit')).toBe('24');
		expect(buildRequest?.searchParams.get('order')).toBe('updated_at.desc.nullslast,slug.asc');
	});

	it('returns 404 for a missing profile before fetching builds', async () => {
		const { event, requests } = setup({ hasProfile: false });

		await expect(load(event)).rejects.toMatchObject({ status: 404 });
		expect(requests).toHaveLength(1);
		expect(isProfileRequest(requests[0])).toBe(true);
	});
});
