/**
 * Contexto de avaliacao.
 *
 * Tudo que uma condicao pode perguntar precisa estar aqui: atributos ja
 * calculados, tags ativas, mundo, gatilho, item envolvido e, em encontros, o
 * outro jogador. Condicoes e efeitos sao funcoes puras sobre este contexto.
 */

import type { CharacterState, ItemInstance, TagIndex, TriggerInfo, WorldState, ComputedAttributes } from '../model/types.ts';
import { buildTagIndex, computeCharacterAttributes } from '../model/character.ts';
import type { ContentRegistry } from './registry.ts';
import type { Rng } from '../core/rng.ts';

export interface JournalEntry {
  day: number;
  text: string;
  /** Entradas tecnicas ficam fora da narrativa mostrada ao jogador. */
  debug?: boolean;
}

export interface EvalContext {
  character: CharacterState;
  attributes: ComputedAttributes;
  tags: TagIndex;
  world: WorldState;
  trigger: TriggerInfo;
  registry: ContentRegistry;
  rng: Rng;
  /** Item envolvido no gatilho, quando houver. */
  item?: ItemInstance;
  locationId?: string;
  /** Outro jogador, em Encontros. */
  partner?: { character: CharacterState; tags: TagIndex };
  journal: JournalEntry[];
}

export function createContext(options: {
  character: CharacterState;
  world: WorldState;
  registry: ContentRegistry;
  rng: Rng;
  trigger: TriggerInfo;
  item?: ItemInstance;
  locationId?: string;
  partner?: CharacterState;
  journal?: JournalEntry[];
}): EvalContext {
  const { character, world, registry, rng, trigger } = options;
  return {
    character,
    attributes: computeCharacterAttributes(character, registry),
    tags: buildTagIndex(character, world, registry),
    world,
    trigger,
    registry,
    rng,
    item: options.item,
    locationId: options.locationId,
    partner: options.partner
      ? { character: options.partner, tags: buildTagIndex(options.partner, world, registry) }
      : undefined,
    journal: options.journal ?? [],
  };
}

/**
 * Reconstroi atributos e tags apos um efeito. Necessario porque uma reacao pode
 * mudar o personagem no meio de uma cascata, e a proxima condicao precisa ver o
 * personagem novo, nao o antigo.
 */
export function refreshContext(context: EvalContext): void {
  context.attributes = computeCharacterAttributes(context.character, context.registry);
  context.tags = buildTagIndex(context.character, context.world, context.registry);
}

export function log(context: EvalContext, text: string, debug = false): void {
  context.journal.push({ day: context.world.day, text, debug });
}

export function partnerTags(context: EvalContext): TagIndex | undefined {
  return context.partner?.tags;
}
