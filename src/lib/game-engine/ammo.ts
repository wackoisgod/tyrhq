import type { AmmoSummary } from '$lib/types/game';

// The ammo UI export contains ratios only. These equip overrides and the delayed
// projectile effect come from GE_EquipAmmunition_* and GE_MomentumShellDamageIncrease_AppliedShellBuff.
export const fixedPenetration = (id: string) => id === 'highexplosive' ? 45 : undefined;
export const fixedVelocity = (id: string) => id === 'momentum' ? 500 : undefined;
export const projectileMultiplier = (id: string) => id === 'momentum' ? 1.35 : 1;

export function ammoDescription(ammo: AmmoSummary) {
	return ammo.id === 'momentum'
		? 'Travels at a fixed 500 m/s. After 0.36 seconds in flight, the shell deals 35% more damage.'
		: ammo.description;
}

export function formatAmmoPercent(value: number) {
	const pct = Math.round((value - 1) * 1000) / 10;
	return (pct > 0 ? '+' : '') + pct + '%';
}

export function ammoChips(ammo: AmmoSummary) {
	const m = ammo.modifiers;
	const chips: { label: string; text: string; tip: string; buff?: boolean }[] = [];
	function percent(label: string, tip: string, value = 1, lowerBetter = false) {
		if (value !== 1) chips.push({ label, tip, text: formatAmmoPercent(value), buff: lowerBetter ? value < 1 : value > 1 });
	}
	const pen = fixedPenetration(ammo.id);
	const velocity = fixedVelocity(ammo.id);
	const projectile = projectileMultiplier(ammo.id);
	if (projectile !== 1) percent('DMG after delay', 'Damage after the flight delay', projectile);
	else percent('DMG', 'Shell Damage', m.damage);
	if (pen !== undefined) chips.push({ label: 'PEN', tip: 'Fixed penetration', text: pen + ' mm' });
	else percent('PEN', 'Shell Penetration', m.penetration);
	percent('RLD', 'Reload Time', m.reload, true);
	percent('DSP', 'Base Dispersion', m.dispersion, true);
	if (ammo.id === 'gargantuan') percent('AIM', 'Aim Speed', 0.5);
	percent('Reveal', 'Shot Reveal', m.detection, true);
	if (velocity !== undefined) chips.push({ label: 'VEL', tip: 'Fixed velocity', text: velocity + ' m/s' });
	else percent('VEL', 'Shell Velocity', m.velocity);
	percent('SPD', 'Top Speed', m.maxSpeed);
	percent('REV', 'Reverse Speed', m.reverseSpeed);
	percent('STR', 'Strafing Speed', m.strafeSpeed);
	return chips;
}
