import { describe, expect, it } from 'vitest';

import { getGameDataBundle } from '$lib/data/game-data';
import {
	componentSupportsMaxStacks,
	computeBuild,
	createPlannerCatalog,
	formatStat,
	getDefaultSelection
} from '$lib/game-engine/build';

const KEY = 'ExtraDamageToModulesPercent';

describe('bonus module damage', () => {
	const catalog = createPlannerCatalog(getGameDataBundle());

	function cardFor(
		picks: { components?: string[]; talents?: Record<string, number> },
		options: Parameters<typeof computeBuild>[2] = {}
	) {
		const selection = getDefaultSelection(catalog, 'burn');
		selection.componentIds = picks.components ?? [];
		selection.talentPoints = picks.talents ?? {};
		const build = computeBuild(catalog, selection, options)!;
		const card = build.statCards.find((c) => c.definition.key === KEY)!;
		return { build, card, text: formatStat(card.definition, card.value) };
	}

	it('sits in the Weapon group and starts at 0%', () => {
		const { card, text } = cardFor({});
		expect(card.definition.group).toBe('Weapon');
		expect(text).toBe('0%');
	});

	it('adds the talent and Vuln Breaker together and lists both sources', () => {
		const { build, text } = cardFor(
			{ components: ['vulnbreaker'], talents: { 'burn-talent016': 5 } },
			{ includeConditionalEffects: false }
		);
		expect(text).toBe('29%'); // 15% + 14%
		expect(build.breakdown[KEY]).toHaveLength(2);
	});

	it('ramps Vuln Breaker only through conditional effects and max stacks', () => {
		const components = ['vulnbreaker'];
		expect(componentSupportsMaxStacks(catalog.componentById.get('vulnbreaker')!, catalog.effectById)).toBe(true);
		expect(
			cardFor({ components }, { includeConditionalEffects: false, assumeMaxStacks: true }).text
		).toBe('15%');
		expect(cardFor({ components }).text).toBe('17.5%'); // one module hit
		expect(cardFor({ components }, { assumeMaxStacks: true }).text).toBe('50%'); // 15% + 14 × 2.5%
	});

	it('leaves shell damage alone', () => {
		const { card, build } = cardFor({ components: ['vulnbreaker'] }, { assumeMaxStacks: true });
		expect(card.delta).toBeGreaterThan(0);
		expect(build.stats.ShellDamage).toBe(cardFor({}).build.stats.ShellDamage);
	});
});
