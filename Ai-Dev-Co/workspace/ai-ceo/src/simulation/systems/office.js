// Office and infrastructure (GDD §8). Rooms are simulated objects with upkeep and
// measurable effects, so the floor plan is a strategy surface, not decoration.
import { FACILITIES, FACILITY_BY_ID, INFRASTRUCTURE } from '../content.js';
import { notice } from '../helpers.js';

export const roomCount = (s, id) => Math.max(0, s.office.rooms[id] || 0);
export const roomsBuilt = s => FACILITIES.reduce((a, f) => a + roomCount(s, f.id), 0);
export const hireCapacity = s => INFRASTRUCTURE.baseDeskSlots + roomCount(s, 'desk');
export const hireBlocked = s => s.employees.length >= hireCapacity(s);

export function officeReport(s) {
  return FACILITIES.map(f => {
    const count = roomCount(s, f.id);
    return {
      ...f, count, remaining: f.max - count,
      nextCost: f.cost * (1 + count * 0.35),
      active: count > 0,
      contribution: f.effect === 'capacity' ? `+${count} desk${count === 1 ? '' : 's'}`
        : f.effect === 'ownedCompute' ? `+${count * f.per} owned units`
          : f.effect === 'morale' ? `+${Math.round(count * 6)} morale floor`
            : f.effect === 'skillGrowth' ? (count ? 'training doubled' : 'not built')
              : `+${Math.round(count * f.per * 100)}%`,
    };
  });
}

export function roomPrice(s, id) {
  const f = FACILITY_BY_ID[id];
  return Math.round(f.cost * (1 + roomCount(s, id) * 0.35));
}

export function buildRoom(s, id) {
  const f = FACILITY_BY_ID[id];
  if (!f) return notice(s, 'That space does not exist.', true);
  if (roomCount(s, id) >= f.max) return notice(s, `${f.name} cannot be expanded beyond ${f.max} on this floor.`, true);
  const cost = roomPrice(s, id);
  if (s.cash < cost) return notice(s, `Not enough cash. ${f.name} requires $${cost.toLocaleString()}.`, true);
  s.cash -= cost;
  s.office.rooms[id] = roomCount(s, id) + 1;
  if (id === 'server') { s.compute += f.per; s.computeOwned += f.per; }
  return null;
}

export function releaseRoom(s, id) {
  if (!roomCount(s, id)) return notice(s, 'There is nothing there to sell.', true);
  if (id === 'desk' && roomCount(s, 'desk') + INFRASTRUCTURE.baseDeskSlots <= s.employees.length) return notice(s, 'Your team needs those desks before you can sell them.', true);
  const f = FACILITY_BY_ID[id];
  s.office.rooms[id] = roomCount(s, id) - 1;
  s.cash += Math.round(f.cost * 0.4);
  if (id === 'server') { s.compute = Math.max(40, s.compute - f.per); s.computeOwned = Math.max(0, s.computeOwned - f.per); }
  return null;
}
