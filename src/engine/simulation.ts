/**
 * Laco de um dia.
 *
 * Ordem importa: primeiro o tempo passa (contadores, pactos, itens esquecidos),
 * depois o jogador age, e so entao as reacoes olham o resultado. Essa ordem e o
 * que faz "abandonar um item" ser uma jogada, e nao um esquecimento.
 */

import type {
  CharacterState,
  ItemInstance,
  TimeOfDay,
  Weather,
  WorldState,
} from '../model/types.ts';
import type { Rng } from '../core/rng.ts';
import { weightedPick } from '../core/rng.ts';
import type { ContentRegistry } from './registry.ts';
import { createContext, type EvalContext, type JournalEntry } from './context.ts';
import { runReactions, type FiredReaction } from './reactions.ts';
import { evolveInventory, evolveItem, tickItemCounters } from './evolution.ts';
import { explore, type ExploreResult } from './events.ts';
import { tickPacts } from './pacts.ts';
import { resolveDeath } from './death.ts';
import { acceptPact } from './effects.ts';

export interface PlayerPolicy {
  /** Quais itens o jogador usa hoje. */
  useItems(character: CharacterState, rng: Rng): string[];
  /** Aceitar um pacto e sempre uma escolha explicita. */
  acceptsPact(character: CharacterState, pactId: string, rng: Rng): boolean;
  /** Deixar um item para tras e uma jogada legitima: itens mudam sozinhos. */
  abandonsItem(character: CharacterState, rng: Rng): string | null;
}

export const DEFAULT_POLICY: PlayerPolicy = {
  useItems(character, rng) {
    if (character.inventory.length === 0) return [];
    const item = rng.pick(character.inventory);
    return rng.chance(0.7) ? [item.instanceId] : [];
  },
  acceptsPact(_character, _pactId, rng) {
    return rng.chance(0.6);
  },
  abandonsItem(character, rng) {
    if (character.inventory.length < 3) return null;
    return rng.chance(0.12) ? rng.pick(character.inventory).instanceId : null;
  },
};

const TIME_OF_DAY: { value: TimeOfDay; weight: number }[] = [
  { value: 'DAWN', weight: 1 },
  { value: 'DAY', weight: 3 },
  { value: 'DUSK', weight: 2 },
  { value: 'NIGHT', weight: 2 },
];

const WEATHER: { value: Weather; weight: number }[] = [
  { value: 'CLEAR', weight: 4 },
  { value: 'FOG', weight: 3 },
  { value: 'RAIN', weight: 2 },
  { value: 'ASH', weight: 1 },
  { value: 'LONG_NIGHT', weight: 0.4 },
];

export function createWorld(regionId: string): WorldState {
  return { day: 1, timeOfDay: 'DAY', weather: 'CLEAR', regionId };
}

/** Sorteia hora e clima do dia. Exportado porque o cliente joga o mesmo dia. */
export function rollWorld(world: WorldState, rng: Rng): void {
  world.timeOfDay = weightedPick(rng, TIME_OF_DAY) ?? 'DAY';
  world.weather = weightedPick(rng, WEATHER) ?? 'CLEAR';
}

export interface DayReport {
  day: number;
  weather: Weather;
  timeOfDay: TimeOfDay;
  explore: ExploreResult | null;
  reactions: FiredReaction[];
  transformations: { instanceId: string; from: string; to: string }[];
  journal: JournalEntry[];
  died: boolean;
}

/** Itens largados no chao continuam existindo e continuam mudando (sec. 11). */
export interface WorldItemPool {
  abandoned: ItemInstance[];
}

export function advanceDay(options: {
  character: CharacterState;
  world: WorldState;
  registry: ContentRegistry;
  rng: Rng;
  policy?: PlayerPolicy;
  pool?: WorldItemPool;
}): DayReport {
  const { character, world, registry, rng } = options;
  const policy = options.policy ?? DEFAULT_POLICY;

  world.day += 1;
  character.day = world.day;
  rollWorld(world, rng);

  const journal: JournalEntry[] = [];
  const reactions: FiredReaction[] = [];
  const transformations: { instanceId: string; from: string; to: string }[] = [];

  const usedIds = policy.useItems(character, rng);
  tickItemCounters(character.inventory, usedIds);
  if (options.pool) tickItemCounters(options.pool.abandoned, []);

  const tickContext = createContext({
    character,
    world,
    registry,
    rng,
    trigger: { kind: 'TICK' },
    journal,
  });

  tickPacts(tickContext);
  transformations.push(...evolveInventory(tickContext, 'TICK'));
  reactions.push(...runReactions(tickContext).fired);

  // Ofertas de pacto pendentes: o jogador decide, o motor nunca decide por ele.
  for (const offer of [...character.pendingOffers]) {
    if (policy.acceptsPact(character, offer.pactId, rng)) acceptPact(tickContext, offer.pactId);
    else character.pendingOffers = character.pendingOffers.filter((entry) => entry.pactId !== offer.pactId);
  }

  // Uso de itens
  for (const instanceId of usedIds) {
    const item = character.inventory.find((entry) => entry.instanceId === instanceId);
    if (!item) continue;
    item.counters.uses += 1;
    const useContext = createContext({
      character,
      world,
      registry,
      rng,
      trigger: { kind: 'ITEM_USED', itemInstanceId: item.instanceId },
      item,
      journal,
    });
    const evolution = evolveItem(item, 'USE', useContext);
    if (evolution) transformations.push(evolution);
    reactions.push(...runReactions(useContext).fired);
  }

  // Exploracao
  const exploreContext = createContext({
    character,
    world,
    registry,
    rng,
    trigger: { kind: 'EXPLORE' },
    journal,
  });
  const exploreResult = explore(exploreContext);
  reactions.push(...runReactions(exploreContext).fired);
  transformations.push(...evolveInventory(exploreContext, 'PHENOMENON'));

  // Abandono deliberado
  const abandonId = options.pool ? policy.abandonsItem(character, rng) : null;
  if (abandonId && options.pool) {
    const index = character.inventory.findIndex((entry) => entry.instanceId === abandonId);
    const item = index >= 0 ? character.inventory[index] : undefined;
    if (item) {
      character.inventory.splice(index, 1);
      item.previousOwners.push(character.id);
      item.ownerId = null;
      item.location = world.regionId;
      item.history.push({ day: world.day, text: 'Foi deixado para tras.', ownerId: null });
      options.pool.abandoned.push(item);
    }
  }

  // Itens abandonados evoluem sem dono - e isso e proposital.
  if (options.pool) {
    for (const item of options.pool.abandoned) {
      const abandonedContext = createContext({
        character,
        world,
        registry,
        rng,
        trigger: { kind: 'TICK' },
        item,
        journal,
      });
      evolveItem(item, 'ABANDONED', abandonedContext);
    }
  }

  let died = false;
  if (!character.alive) {
    const deathContext = createContext({
      character,
      world,
      registry,
      rng,
      trigger: { kind: 'DEATH' },
      journal,
    });
    resolveDeath(deathContext, 'A Cidade Cinzenta cobrou.');
    reactions.push(...runReactions(deathContext).fired);
    died = true;
  }

  return {
    day: world.day,
    weather: world.weather,
    timeOfDay: world.timeOfDay,
    explore: exploreResult,
    reactions,
    transformations,
    journal,
    died,
  };
}

/** Atalho para testes e ferramentas: roda N dias seguidos. */
export function runDays(options: {
  character: CharacterState;
  world: WorldState;
  registry: ContentRegistry;
  rng: Rng;
  days: number;
  policy?: PlayerPolicy;
  pool?: WorldItemPool;
}): DayReport[] {
  const reports: DayReport[] = [];
  for (let i = 0; i < options.days; i += 1) {
    reports.push(
      advanceDay({
        character: options.character,
        world: options.world,
        registry: options.registry,
        rng: options.rng,
        policy: options.policy,
        pool: options.pool,
      }),
    );
  }
  return reports;
}

export type { EvalContext };
