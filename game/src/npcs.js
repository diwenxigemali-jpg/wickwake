// The islanders and the things worth walking up to: a neighbour with something to say, the
// parked sled, a signpost at a crossroads. findInteractable answers "what would E do now?".

import { PLAYER, SLED } from './config.js';
import { ISLANDERS, SIGNPOSTS, DELIVERIES } from './worlddata.js';
import { deliverLetter } from './quests.js';

export function createNpcs() {
  return ISLANDERS.map((n) => ({ ...n, talked: false }));
}

export function findInteractable(state, world) {
  const p = state.player;
  let best = null;
  let bestD = PLAYER.interactRange;
  for (const npc of state.npcs) {
    const d = Math.hypot(npc.x - p.x, npc.y - p.y);
    if (d < bestD) {
      bestD = d;
      best = { kind: 'npc', npc };
    }
  }
  if (best) return best;
  for (const sign of SIGNPOSTS) {
    const d = Math.hypot(sign.x - p.x, sign.y - p.y);
    if (d < bestD) {
      bestD = d;
      best = { kind: 'sign', sign };
    }
  }
  if (best) return best;
  if (!p.onSled && Math.hypot(state.sled.x - p.x, state.sled.y - p.y) < SLED.mountRange) {
    return { kind: 'sled' };
  }
  return null;
}

export function openDialog(state, target) {
  if (target.kind === 'sign') {
    state.dialog = { name: 'Signpost', lines: [target.sign.text], index: 0, npc: null };
    return;
  }
  const npc = target.npc;
  const lines = [];
  const delivery = DELIVERIES.find((d) => d.site === npc.site);
  if (delivery) {
    const letter = state.letters.find((l) => l.site === npc.site);
    if (letter && !letter.delivered) {
      deliverLetter(state, letter);
      lines.push(`"${delivery.letter}" — delivered to ${npc.name}.`);
      lines.push('The seal is broken. A receipt is written in your book.');
    }
  }
  for (const line of npc.lines) lines.push(line);
  npc.talked = true;
  state.dialog = { name: npc.name, lines, index: 0, npc };
}

export function advanceDialog(state) {
  const d = state.dialog;
  if (!d) return false;
  d.index++;
  if (d.index >= d.lines.length) {
    state.dialog = null;
    return false;
  }
  return true;
}

export function promptFor(state, target, world) {
  if (!target) return null;
  if (target.kind === 'npc') {
    const delivery = DELIVERIES.find((d) => d.site === target.npc.site);
    const letter = delivery && state.letters.find((l) => l.site === delivery.site);
    if (letter && !letter.delivered) return `E  Deliver "${delivery.letter}" to ${target.npc.name}`;
    return `E  Talk to ${target.npc.name}`;
  }
  if (target.kind === 'sign') return 'E  Read the signpost';
  if (target.kind === 'sled') return 'E  Ride the wind-sled';
  return null;
}

export function npcById(state, id) {
  return state.npcs.find((n) => n.id === id);
}
