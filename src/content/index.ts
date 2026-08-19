/**
 * Pacote de conteudo do MVP: Cidade Cinzenta.
 *
 * Este e o unico ponto onde o conteudo vira um registro. Um segundo pacote
 * (outra regiao, um evento sazonal, um conjunto de itens novos) entra aqui sem
 * tocar em nada de src/core ou src/engine.
 */

import { createRegistry, validateRegistry, type ContentPack, type ContentRegistry } from '../engine/registry.ts';
import { ITEMS } from './items.ts';
import { MARKS } from './marks.ts';
import { MUTATIONS } from './mutations.ts';
import { PACTS } from './pacts.ts';
import { REACTIONS } from './reactions.ts';
import { EVENTS } from './events.ts';
import { KNOWLEDGE } from './knowledge.ts';
import { REGIONS } from './regions.ts';
import { RESONANCES } from './resonances.ts';
import { DEATH_OUTCOMES } from './death.ts';

export const CIDADE_CINZENTA_PACK: ContentPack = {
  items: ITEMS,
  marks: MARKS,
  mutations: MUTATIONS,
  pacts: PACTS,
  reactions: REACTIONS,
  events: EVENTS,
  knowledge: KNOWLEDGE,
  regions: REGIONS,
  resonances: RESONANCES,
  deathOutcomes: DEATH_OUTCOMES,
};

export function createMvpRegistry(): ContentRegistry {
  const registry = createRegistry(CIDADE_CINZENTA_PACK);
  const problems = validateRegistry(registry);
  if (problems.length > 0) {
    throw new Error(`Conteudo invalido:\n- ${problems.join('\n- ')}`);
  }
  return registry;
}

export { ITEMS, MARKS, MUTATIONS, PACTS, REACTIONS, EVENTS, KNOWLEDGE, REGIONS, RESONANCES, DEATH_OUTCOMES };
