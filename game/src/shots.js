// Deterministic staged scenes for screenshots (?shot=cover|abilities|enemy|victory).
// Each scene is a real mid-battle state of the actual game — same units, terrain,
// overlays and HUD the player sees — arranged so one frame shows the whole game.

import { buildTurnOrder, addFloater, burst } from './state.js';

function place(state, name, x, y, hp) {
  const unit = state.units.find((u) => u.name === name);
  unit.x = x; unit.y = y; unit.px = x; unit.py = y;
  if (hp !== undefined) unit.hp = hp;
  return unit;
}

function activate(state, name) {
  state.order = buildTurnOrder(state);
  const unit = state.units.find((u) => u.name === name);
  state.activeIndex = state.order.indexOf(unit.id);
  for (const id of state.order) {
    const u = state.units.find((v) => v.id === id);
    u.done = state.order.indexOf(id) < state.activeIndex;
    u.ap = u.id === unit.id ? 2 : 0;
  }
  return unit;
}

function setLog(state, lines) {
  state.log = lines.map(([text, color]) => ({ text, color: color || '#e8dcc3' }));
}

export function applyShot(state, shot) {
  state.banner = null;
  if (shot === 'cover') {
    state.round = 3;
    place(state, 'Pip', 7, 4, 14); // beside Ghor: he is flanked for Wren's shot
    place(state, 'Fang', 8, 5, 9);
    place(state, 'Wren', 4, 2, 19);
    place(state, 'Rook', 10, 1, 12);
    place(state, 'Old Tam', 3, 5, 13);
    place(state, 'Ser Branna', 5, 3, 24);
    place(state, 'Captain Voss', 10, 3, 29);
    place(state, 'Sella', 8, 4, 16);
    place(state, 'Sister Lio', 2, 4, 21);
    place(state, 'Mother Ash', 9, 6, 14);
    place(state, 'Ghor', 7, 3, 21);
    activate(state, 'Wren');
    setLog(state, [
      ['Pip slips across the bridge and flanks Ghor.', '#bcd9ff'],
      ['Fang bites Ser Branna for 5. Venom takes hold.', '#ffc9c9'],
      ['Wren draws on Ghor — Pip flanks him: +15% hit, +2 damage. Click to loose!', '#ffd166'],
    ]);
    return { hover: { x: 7, y: 3 } };
  }
  if (shot === 'abilities') {
    state.round = 4;
    place(state, 'Pip', 6, 3, 11);
    place(state, 'Fang', 7, 5, 13);
    place(state, 'Wren', 4, 1, 15);
    place(state, 'Rook', 9, 2, 15);
    place(state, 'Old Tam', 5, 5, 17);
    place(state, 'Ser Branna', 6, 4, 19).guard = true;
    place(state, 'Captain Voss', 9, 4, 27);
    place(state, 'Sella', 7, 4, 19);
    place(state, 'Sister Lio', 3, 4, 18);
    place(state, 'Mother Ash', 10, 6, 10);
    place(state, 'Ghor', 8, 5, 24);
    const mage = activate(state, 'Old Tam');
    mage.ap = 2;
    state.mode = 'ability';
    setLog(state, [
      ['Ser Branna raises a Shield Wall over herself and Pip.', '#bcd9ff'],
      ['Sella and Fang bunch up on the east bank…', '#ffc9c9'],
      ['Old Tam readies Ember Nova — one blast, three enemies in the 3x3.', '#ffd166'],
    ]);
    return { hover: { x: 7, y: 5 } };
  }
  if (shot === 'enemy') {
    state.round = 5;
    place(state, 'Pip', 7, 4, 8);
    place(state, 'Fang', 8, 3, 0).alive = false;
    place(state, 'Wren', 5, 3, 12);
    place(state, 'Rook', 9, 1, 7);
    place(state, 'Old Tam', 4, 5, 9);
    place(state, 'Ser Branna', 7, 3, 15);
    place(state, 'Captain Voss', 8, 4, 22);
    place(state, 'Sella', 9, 5, 13);
    place(state, 'Sister Lio', 5, 4, 16);
    place(state, 'Mother Ash', 10, 6, 14);
    place(state, 'Ghor', 8, 2, 18);
    activate(state, 'Captain Voss');
    addFloater(state, 5, 3, 'MISS — forest cover', '#cfd8e3');
    setLog(state, [
      ['Rook shoots at Wren (62% — forest cover) and misses: the trees take the bolt.', '#cfd8e3'],
      ['Pip poisons Captain Voss. Venom takes hold.', '#9be15d'],
      ['Captain Voss advances on Ser Branna, greatsword raised…', '#ffc9c9'],
    ]);
    return { hover: null };
  }
  if (shot === 'victory') {
    state.round = 7;
    place(state, 'Pip', 9, 4, 11);
    place(state, 'Wren', 8, 2, 15);
    place(state, 'Old Tam', 7, 5, 13);
    place(state, 'Ser Branna', 10, 3, 18);
    place(state, 'Sister Lio', 8, 4, 20);
    for (const u of state.units) {
      if (u.side === 'enemy') { u.alive = false; u.hp = 0; }
      u.done = false; u.ap = 0;
    }
    state.kills = 6;
    state.phase = 'won';
    state.order = buildTurnOrder(state);
    state.activeIndex = 0;
    state.banner = {
      text: 'VICTORY — THE BANK IS OURS',
      sub: 'The Ashen Company is routed in round 7. Press R to play again.',
      t: 999,
    };
    setLog(state, [
      ['Ser Branna strikes Captain Voss for 11 (critical!).', '#ffd166'],
      ['Captain Voss has fallen.', '#ffd166'],
      ['The far bank is ours. The banner stands.', '#7be495'],
    ]);
    for (const [x, y, c] of [[8, 2, '#ffd166'], [9, 4, '#7be495'], [10, 3, '#7ab5ff'], [7, 5, '#ff9f43']]) {
      burst(state, x, y, c, 18);
    }
    return { hover: null };
  }
  return { hover: null };
}
