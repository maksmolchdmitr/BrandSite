import { wrappedAngleDelta } from './dialControl.js';

const turn = 2 * Math.PI;
export const wrapMinute = m => ((m % 1440) + 1440) % 1440;

// Coordinates are relative to the face radius, with y pointing up. Pick
// the nearest tip so both hands remain selectable when they coincide.
export function grabHand(time, x, y) {
  const distance = (period, r) => Math.hypot(
    x - r * Math.sin(turn * time / period), y - r * Math.cos(turn * time / period));
  const hour = distance(720, .55) < distance(60, .85);
  let angle = Math.atan2(x, y), travel = 0;
  return (u, v) => {
    if (Math.hypot(u,v) < .14) return;
    const next = Math.atan2(u, v);
    travel += wrappedAngleDelta(next, angle);
    angle = next;
    // Whole-hour detents preserve the minute. Count complete revolutions
    // of the long hand to carry into the next hour, even across midnight.
    return wrapMinute(time + (hour ? 60 * Math.round(travel * 12 / turn) : Math.round(travel * 60 / turn)));
  };
}
