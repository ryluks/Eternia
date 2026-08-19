/**
 * Demonstracao: dois personagens identicos, sete dias, dois perfis diferentes.
 *
 *   node src/tools/profile-demo.ts
 */

import { createRng } from '../core/rng.ts';
import { createCharacter } from '../model/character.ts';
import { createMvpRegistry } from '../content/index.ts';
import { createWorld, runDays, type WorldItemPool } from '../engine/simulation.ts';
import { renderProfile, renderTimeline } from './profile.ts';

const registry = createMvpRegistry();

for (const [name, seed] of [
  ['O Que Voltou', 'seed-a'],
  ['A Que Ficou', 'seed-b'],
] as const) {
  const character = createCharacter(`player_${seed}`, name);
  const world = createWorld('cidade_cinzenta');
  const pool: WorldItemPool = { abandoned: [] };
  runDays({ character, world, registry, rng: createRng(seed), days: 14, pool });

  console.log('='.repeat(48));
  console.log(renderProfile(character, registry));
  console.log('');
  console.log('LINHA DE EXISTENCIA');
  console.log('-'.repeat(48));
  console.log(renderTimeline(character, 14));
}
