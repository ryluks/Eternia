/**
 * Registro de conteudo.
 *
 * Todo conteudo entra por aqui como dado. O nucleo nunca importa arquivos de
 * conteudo diretamente: recebe um ContentRegistry. Isso permite carregar
 * pacotes de conteudo do servidor sem tocar no motor (sec. 28).
 */

import type {
  EventDef,
  EventOutcome,
  ResonanceDef,
  ItemStateDef,
  ItemType,
  KnowledgeDef,
  MarkDef,
  MutationDef,
  PactDef,
  ReactionDef,
  RegionDef,
} from '../model/types.ts';

export interface ContentPack {
  items?: ItemType[];
  marks?: MarkDef[];
  mutations?: MutationDef[];
  pacts?: PactDef[];
  reactions?: ReactionDef[];
  events?: EventDef[];
  knowledge?: KnowledgeDef[];
  regions?: RegionDef[];
  resonances?: ResonanceDef[];
  /** Como a morte se resolve. Tambem e dado (sec. 22). */
  deathOutcomes?: EventOutcome[];
}

export interface ContentRegistry {
  items: Map<string, ItemType>;
  marks: Map<string, MarkDef>;
  mutations: Map<string, MutationDef>;
  pacts: Map<string, PactDef>;
  reactions: Map<string, ReactionDef>;
  events: Map<string, EventDef>;
  knowledge: Map<string, KnowledgeDef>;
  regions: Map<string, RegionDef>;
  resonances: Map<string, ResonanceDef>;
  deathOutcomes: EventOutcome[];
  itemState(typeId: string, stateId: string): ItemStateDef | undefined;
  eventsForRegion(regionId: string): EventDef[];
}

function index<T extends { id: string }>(entries: readonly T[] | undefined, label: string): Map<string, T> {
  const map = new Map<string, T>();
  for (const entry of entries ?? []) {
    if (map.has(entry.id)) throw new Error(`${label} duplicado: ${entry.id}`);
    map.set(entry.id, entry);
  }
  return map;
}

export function createRegistry(pack: ContentPack): ContentRegistry {
  const items = index(pack.items, 'item');
  const events = index(pack.events, 'evento');

  const registry: ContentRegistry = {
    items,
    marks: index(pack.marks, 'marca'),
    mutations: index(pack.mutations, 'mutacao'),
    pacts: index(pack.pacts, 'pacto'),
    reactions: index(pack.reactions, 'reacao'),
    events,
    knowledge: index(pack.knowledge, 'conhecimento'),
    regions: index(pack.regions, 'regiao'),
    resonances: index(pack.resonances, 'ressonancia'),
    deathOutcomes: pack.deathOutcomes ?? [],
    itemState(typeId, stateId) {
      return items.get(typeId)?.states.find((state) => state.id === stateId);
    },
    eventsForRegion(regionId) {
      return [...events.values()].filter((event) => event.regionId === regionId);
    },
  };

  return registry;
}

/**
 * Validacao de integridade referencial do conteudo.
 *
 * Conteudo e dado escrito a mao aos montes; um id errado precisa falhar cedo e
 * de forma legivel, nao virar um efeito silenciosamente ignorado em producao.
 */
export function validateRegistry(registry: ContentRegistry): string[] {
  const problems: string[] = [];

  const checkEffectRefs = (where: string, effects: readonly { kind: string; [key: string]: unknown }[]): void => {
    for (const effect of effects) {
      if (effect.kind === 'addMark' && !registry.marks.has(String(effect.id))) {
        problems.push(`${where}: marca inexistente ${String(effect.id)}`);
      }
      if (effect.kind === 'addMutation' && !registry.mutations.has(String(effect.id))) {
        problems.push(`${where}: mutacao inexistente ${String(effect.id)}`);
      }
      if (effect.kind === 'addKnowledge' && !registry.knowledge.has(String(effect.id))) {
        problems.push(`${where}: conhecimento inexistente ${String(effect.id)}`);
      }
      if ((effect.kind === 'offerPact' || effect.kind === 'breakPact') && !registry.pacts.has(String(effect.id))) {
        problems.push(`${where}: pacto inexistente ${String(effect.id)}`);
      }
      if (effect.kind === 'grantItem' && !registry.items.has(String(effect.typeId))) {
        problems.push(`${where}: item inexistente ${String(effect.typeId)}`);
      }
    }
  };

  for (const item of registry.items.values()) {
    const stateIds = new Set(item.states.map((state) => state.id));
    if (!stateIds.has(item.initialState)) {
      problems.push(`item ${item.id}: estado inicial ${item.initialState} nao existe`);
    }
    for (const state of item.states) {
      for (const transition of state.transitions ?? []) {
        if (!stateIds.has(transition.to)) {
          problems.push(`item ${item.id}/${state.id}: transicao para estado inexistente ${transition.to}`);
        }
        checkEffectRefs(`item ${item.id}/${state.id}`, transition.effects ?? []);
      }
    }
  }

  for (const reaction of registry.reactions.values()) {
    checkEffectRefs(`reacao ${reaction.id}`, reaction.effects);
    if (reaction.revealsKnowledge && !registry.knowledge.has(reaction.revealsKnowledge)) {
      problems.push(`reacao ${reaction.id}: conhecimento inexistente ${reaction.revealsKnowledge}`);
    }
  }

  for (const event of registry.events.values()) {
    if (!registry.regions.has(event.regionId)) {
      problems.push(`evento ${event.id}: regiao inexistente ${event.regionId}`);
    }
    if (event.outcomes.length === 0) problems.push(`evento ${event.id}: sem resultados`);
    for (const outcome of event.outcomes) checkEffectRefs(`evento ${event.id}/${outcome.id}`, outcome.effects);
  }

  for (const resonance of registry.resonances.values()) {
    checkEffectRefs(`ressonancia ${resonance.id}`, [...resonance.effectsSelf, ...resonance.effectsPartner]);
  }

  for (const outcome of registry.deathOutcomes) {
    checkEffectRefs(`morte ${outcome.id}`, outcome.effects);
  }

  for (const pact of registry.pacts.values()) {
    checkEffectRefs(`pacto ${pact.id}`, pact.cost);
    if (pact.evolvesTo && !registry.pacts.has(pact.evolvesTo)) {
      problems.push(`pacto ${pact.id}: evolucao inexistente ${pact.evolvesTo}`);
    }
  }

  return problems;
}
