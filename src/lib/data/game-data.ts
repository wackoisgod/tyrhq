import { ammoDescription } from '$lib/game-engine/ammo';
import runtimeData from '$gamedata/generated/runtime.json';

import { fillTemplatedComponentDescription } from '$lib/game-engine/component-format';
import { calculateFirepower } from '$lib/game-engine/firepower';
import { compareStatKeys } from '$lib/game-engine/tank-compare';
import { calculateRealAccelerationMps2 } from './vehicle-real-acceleration';
import type {
	AmmoSummary,
	CompareTank,
	ComponentSummary,
	GameDataBundle,
	GameSnapshot,
	MapSummary,
	TalentSummary,
	TalentTreeSummary,
	TankSummary,
	VehicleRecord
} from '$lib/types/game';

type RawGameDataBundle = Omit<GameDataBundle, 'ammo'> & {
	ammo: Array<Omit<GameDataBundle['ammo'][number], 'displayName'> & { displayName?: string }>;
};

function deriveAmmoDisplayName(key: string, fallbackName: string) {
	const rawName = key.split('.').at(-1) ?? fallbackName;
	return rawName
		.replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
		.replace(/([a-z0-9])([A-Z])/g, '$1 $2')
		.trim();
}

function normalizeComponentDescription(component: GameDataBundle['components'][number]) {
	return fillTemplatedComponentDescription(
		component.descriptionTemplate || component.description,
		component.pointValues
	);
}

function normalizeBundle(rawBundle: GameDataBundle): GameDataBundle {
	return {
		...rawBundle,
		ammo: rawBundle.ammo.map((ammo) => ({
			...ammo,
			description: ammoDescription(ammo),
			displayName: ammo.displayName || deriveAmmoDisplayName(ammo.key, ammo.name)
		})),
		components: rawBundle.components.map((component) => ({
			...component,
			description: normalizeComponentDescription(component)
		}))
	};
}

const bundle = normalizeBundle(runtimeData as RawGameDataBundle as GameDataBundle);

function toTankSummary(): TankSummary[] {
	return bundle.vehicles.map((vehicle) => {
		const firepower = calculateFirepower(vehicle.stats);
		return {
			id: vehicle.id,
			key: vehicle.key,
			slug: vehicle.slug,
			name: vehicle.name,
			classId: vehicle.classId,
			classLabel: vehicle.classLabel,
			isWorkInProgress: Boolean(vehicle.isWorkInProgress),
			selectable: vehicle.selectable,
			weightKg: Number(vehicle.weightKg ?? 0),
			stats: {
				health: Number(vehicle.stats.MaxHealth ?? 0),
				maxSpeed: Number(vehicle.stats.MaxSpeed ?? 0),
				reverseSpeed: Number(vehicle.stats.MaxReverseSpeed ?? 0),
				realAccelerationMps2: calculateRealAccelerationMps2(
					Number(vehicle.stats.MaxSpeed ?? 0),
					Number(vehicle.stats.AccelerationTime ?? 0)
				),
				reloadTime: Number(vehicle.stats.ReloadTime ?? 0),
				damage: Number(vehicle.stats.ShellDamage ?? 0),
				dpm: Math.round(firepower?.dpm ?? 0),
				burstDamage: firepower?.burstDamage ?? 0,
				penetration: Number(vehicle.stats.ShellPenetration ?? 0),
				vision: Number(vehicle.stats.VisionRadius ?? 0),
				detection: Number(vehicle.stats.DetectionRadius ?? 0),
				camo: Number(vehicle.stats.CamoPercentage ?? 0),
				difficulty: Number(vehicle.stats.DifficultyRating ?? 0),
				abilityCost: Number(vehicle.stats.AbilityCost ?? 0)
			},
			ability: vehicle.ability
		};
	});
}

function toAmmoSummary(): AmmoSummary[] {
	return bundle.ammo.map((ammo) => ({
		id: ammo.id,
		key: ammo.key,
		slug: ammo.slug,
		name: ammo.name,
		displayName: ammo.displayName,
		description: ammo.description,
		selectable: ammo.selectable,
		canLoadSecondary: ammo.canLoadSecondary,
		modifiers: ammo.modifiers
	}));
}

function toComponentSummary(): ComponentSummary[] {
	return bundle.components.map((component) => ({
		id: component.id,
		key: component.key,
		slug: component.slug,
		name: component.name,
		description: component.description,
		descriptionTemplate: component.descriptionTemplate,
		valueTokens: component.valueTokens,
		categoryId: component.categoryId,
		category: component.category,
		pointValues: component.pointValues
	}));
}

function toTalentSummary(): TalentSummary[] {
	return bundle.talents.map((talent) => ({
		id: talent.id,
		key: talent.key,
		slug: talent.slug,
		name: talent.name,
		description: talent.description,
		descriptionTemplate: talent.descriptionTemplate,
		valueTokens: talent.valueTokens,
		maxPoints: talent.maxPoints
	}));
}

function toTalentTreeSummary(): TalentTreeSummary[] {
	return bundle.talentTrees.map((tree) => ({
		id: tree.id,
		slug: tree.slug,
		name: tree.name,
		vehicleId: tree.vehicleId,
		talentCount: tree.talentCount
	}));
}

function toMapSummary(): MapSummary[] {
	return (bundle.maps ?? []).map((map) => ({
		id: map.id,
		slug: map.slug,
		name: map.name,
		displayName: map.displayName,
		status: map.status
	}));
}

export function getGameDataBundle() {
	return bundle;
}

/** Compare keys that aren't raw exported stats. */
const derivedCompareStats: Record<string, (vehicle: VehicleRecord) => number> = {
	weightKg: (vehicle) => Number(vehicle.weightKg ?? 0),
	realAccelerationMps2: (vehicle) =>
		calculateRealAccelerationMps2(
			Number(vehicle.stats.MaxSpeed ?? 0),
			Number(vehicle.stats.AccelerationTime ?? 0)
		),
	dpm: (vehicle) => Math.round(calculateFirepower(vehicle.stats)?.dpm ?? 0),
	burstDamage: (vehicle) => calculateFirepower(vehicle.stats)?.burstDamage ?? 0
};

function getCompareStatValue(vehicle: VehicleRecord, key: string) {
	const derive = derivedCompareStats[key];
	return Number(derive ? derive(vehicle) : (vehicle.stats[key] ?? 0));
}

export function getCompareTanks(): CompareTank[] {
	return bundle.vehicles.map((vehicle) => ({
		id: vehicle.id,
		slug: vehicle.slug,
		name: vehicle.name,
		classId: vehicle.classId,
		classLabel: vehicle.classLabel,
		isWorkInProgress: Boolean(vehicle.isWorkInProgress),
		stats: Object.fromEntries(
			compareStatKeys.map((key) => [key, getCompareStatValue(vehicle, key)])
		),
		ability: vehicle.ability
	}));
}

export function getGameSnapshot(): GameSnapshot {
	return {
		tanks: toTankSummary(),
		ammo: toAmmoSummary(),
		components: toComponentSummary(),
		talents: toTalentSummary(),
		talentTrees: toTalentTreeSummary(),
		maps: toMapSummary(),
		lastGeneratedAt: bundle.metadata.generatedAt
	};
}
