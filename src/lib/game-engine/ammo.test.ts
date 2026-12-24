import { describe, expect, it } from 'vitest';
import { getGameDataBundle } from '$lib/data/game-data';
import { computeBuild, computeBuildFirepower, createPlannerCatalog } from './build';
import { formatShellDamageRange } from './firepower';
import { ammoChips } from './ammo';

describe('equipped shells on Pyre', () => {
	const catalog = createPlannerCatalog(getGameDataBundle());
	function loadout(ammo: string, flashover = false, hotChamber = false) {
		return {
			vehicleId: 'burn',
			ammoIds: ['standard', ammo],
			previewAmmoSlot: 1,
			componentIds: hotChamber ? ['hotchamber'] : [],
			talentPoints: { 'burn-talent026': flashover ? 1 : 0 }
		};
	}

	it.each([
		[true, false, 424, '360.4'],
		[false, true, 422.4, '359'],
		[true, true, 462.4, '393']
	] as const)('HE with Flashover=%s and Hot Chamber=%s', (flashover, hot, expected, minimum) => {
		const selection = loadout('highexplosive', flashover, hot);
		const build = computeBuild(catalog, selection)!;
		expect(build.stats.ShellDamage).toBeCloseTo(expected, 3);
		expect(formatShellDamageRange(build.stats.ShellDamage)?.min).toBe(minimum);
		expect(build.stats.ShellPenetration).toBe(45);
		const entries = build.breakdown.ShellDamage;
		expect(entries.find(e => e.source.startsWith('Ammo:'))?.delta).toBeCloseTo(64, 3);
		expect(entries.reduce((n, e) => n + e.delta, 320)).toBeCloseTo(expected, 3);
		const firepower = computeBuildFirepower(catalog, selection)!;
		expect(firepower.guaranteed?.shellDamage).toBeCloseTo(384, 3);
		expect(firepower.withConditional?.dpm).toBeCloseTo(expected * 60 / 11, 2);
	});

	it('adds a shell penalty to the same pool without changing detection radius', () => {
		const build = computeBuild(catalog, loadout('silenced', true))!;
		expect(build.stats.ShellDamage).toBeCloseTo(320 * (1 - 0.34 + 0.125), 3);
		expect(build.stats.DetectionRadius).toBe(build.baseStats.DetectionRadius);
	});

	it('applies Momentum to the projectile only with conditional effects enabled', () => {
		const selection = loadout('momentum', true);
		const build = computeBuild(catalog, selection)!;
		expect(build.stats.ShellVelocity).toBe(500);
		expect(build.stats.ShellDamage).toBeCloseTo(320 * 1.125 * 1.35);
		expect(computeBuildFirepower(catalog, selection)?.guaranteed?.shellDamage).toBe(320);
	});

	it('applies dispersion changes only to the attributes each round modifies', () => {
		const accurate = computeBuild(catalog, loadout('highaccuracy'))!;
		const giant = computeBuild(catalog, loadout('gargantuan'))!;
		expect(accurate.stats.MovementDispersionPenalty).toBe(accurate.baseStats.MovementDispersionPenalty);
		expect(giant.stats.MovementDispersionPenalty).toBeCloseTo(giant.baseStats.MovementDispersionPenalty * 1.5);
		expect(giant.stats.FiringDispersionPenalty).toBe(giant.baseStats.FiringDispersionPenalty);
		expect(giant.stats.DispersionReductionSpeed).toBeCloseTo(giant.baseStats.DispersionReductionSpeed / 2);
	});

	it('preserves fractional percentages on ammo chips', () => {
		expect(ammoChips(catalog.ammoById.get('impact')!)[0].text).toBe('+7.5%');
	});
});
