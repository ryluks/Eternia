/**
 * Personagem: agregado de identidade.
 *
 * A pergunta que o modelo precisa responder nao e "quao forte ele e", e sim
 * "o que aconteceu com ele" (sec. 24). Por isso marcas, mutacoes, pactos,
 * reliquias, conhecimentos e a linha de existencia sao cidadaos de primeira
 * classe, e nao apendices do sistema de atributos.
 */

import type {
  AttributeId,
  AttributeModifier,
  CharacterState,
  ComputedAttributes,
  ItemInstance,
  TagIndex,
  TagSource,
  TimelineEntry,
  WorldState,
} from './types.ts';
import { computeAttributes, createAttributeSheet } from '../core/attributes.ts';
import { createLuckState } from '../core/luck.ts';
import { createTagIndex } from '../core/tags.ts';
import { itemDisplayName, itemTags } from './item.ts';
import type { ContentRegistry } from '../engine/registry.ts';

/**
 * Todo mundo comeca praticamente comum (sec. 2). A divergencia precisa vir do
 * que acontece depois, nao de uma escolha de classe na criacao.
 */
export const STARTING_ATTRIBUTES: Record<AttributeId, number> = {
  BODY: 40,
  MIND: 40,
  ESSENCE: 10,
  INSTABILITY: 5,
  LUCK: 0,
};

export function createCharacter(id: string, name: string): CharacterState {
  return {
    id,
    name,
    day: 1,
    attributes: createAttributeSheet(STARTING_ATTRIBUTES),
    marks: [],
    mutations: [],
    pacts: [],
    pendingOffers: [],
    knowledge: [],
    rules: [],
    inventory: [],
    timeline: [{ day: 1, text: 'Chegou a Cidade Cinzenta.', kind: 'EVENT' }],
    luck: createLuckState(),
    counters: {
      explorations: 0,
      deaths: 0,
      returns: 0,
      itemsFound: 0,
      encounters: 0,
      transformations: 0,
      // Economia enxuta (sec. 20): recursos comuns e fragmentos, nada alem disso.
      resources: 3,
      fragments: 0,
    },
    discoveredReactions: [],
    seenClues: [],
    reactionLog: [],
    alive: true,
  };
}

/**
 * Modificadores dinamicos: tudo que o personagem carrega ou virou.
 * Recalculado a cada avaliacao (ver core/attributes.ts).
 */
export function dynamicModifiers(
  character: CharacterState,
  registry: ContentRegistry,
): { attribute: AttributeId; modifier: AttributeModifier }[] {
  const result: { attribute: AttributeId; modifier: AttributeModifier }[] = [];

  for (const item of character.inventory) {
    const state = registry.itemState(item.typeId, item.state);
    for (const grant of state?.grants ?? []) {
      result.push({
        attribute: grant.attribute,
        modifier: {
          value: grant.value,
          source: 'RELIC',
          sourceId: item.instanceId,
          note: grant.note ?? itemDisplayName(item, registry),
        },
      });
    }
  }

  for (const record of character.mutations) {
    const def = registry.mutations.get(record.id);
    for (const grant of def?.grants ?? []) {
      result.push({
        attribute: grant.attribute,
        modifier: { value: grant.value, source: 'MUTATION', sourceId: record.id, note: grant.note ?? def?.name },
      });
    }
  }

  for (const record of character.marks) {
    const def = registry.marks.get(record.id);
    for (const grant of def?.grants ?? []) {
      result.push({
        attribute: grant.attribute,
        modifier: { value: grant.value, source: 'MARK', sourceId: record.id, note: grant.note ?? def?.name },
      });
    }
  }

  for (const record of character.pacts) {
    if (record.status === 'BROKEN') continue;
    const def = registry.pacts.get(record.id);
    for (const grant of def?.benefit ?? []) {
      result.push({
        attribute: grant.attribute,
        modifier: { value: grant.value, source: 'PACT', sourceId: record.id, note: grant.note ?? def?.name },
      });
    }
  }

  return result;
}

export function computeCharacterAttributes(
  character: CharacterState,
  registry: ContentRegistry,
): ComputedAttributes {
  return computeAttributes(character.attributes, dynamicModifiers(character, registry), character.day);
}

/** Todas as tags ativas agora: personagem + itens carregados + mundo. */
export function buildTagIndex(
  character: CharacterState,
  world: WorldState,
  registry: ContentRegistry,
): TagIndex {
  const entries: { tags: string[]; source: TagSource }[] = [];

  for (const item of character.inventory) {
    entries.push({
      tags: itemTags(item, registry),
      source: { kind: 'ITEM', id: item.instanceId, label: itemDisplayName(item, registry) },
    });
  }

  for (const record of character.mutations) {
    const def = registry.mutations.get(record.id);
    if (def) entries.push({ tags: def.tags, source: { kind: 'MUTATION', id: def.id, label: def.name } });
  }

  for (const record of character.marks) {
    const def = registry.marks.get(record.id);
    if (def) entries.push({ tags: def.tags, source: { kind: 'MARK', id: def.id, label: def.name } });
  }

  for (const record of character.pacts) {
    if (record.status === 'BROKEN') continue;
    const def = registry.pacts.get(record.id);
    if (def) entries.push({ tags: def.tags, source: { kind: 'PACT', id: def.id, label: def.name } });
  }

  const region = registry.regions.get(world.regionId);
  if (region) entries.push({ tags: region.tags, source: { kind: 'REGION', id: region.id, label: region.name } });

  entries.push({
    tags: [`WEATHER_${world.weather}`, `TIME_${world.timeOfDay}`],
    source: { kind: 'WORLD', id: 'world', label: 'Mundo' },
  });

  return createTagIndex(entries);
}

export function hasRule(character: CharacterState, ruleId: string): boolean {
  return character.rules.some((rule) => rule.id === ruleId);
}

export function pushTimeline(character: CharacterState, entry: TimelineEntry): void {
  character.timeline.push(entry);
}

export function findItem(character: CharacterState, instanceId: string): ItemInstance | undefined {
  return character.inventory.find((item) => item.instanceId === instanceId);
}

/**
 * Condicao exibida no perfil. Deriva do que aconteceu com o personagem, nunca
 * de uma escolha do jogador - e a resposta curta para "quem e esse?".
 */
export function characterCondition(character: CharacterState, attributes: ComputedAttributes): string {
  if (!character.alive) return 'AUSENTE';
  if (hasRule(character, 'partially_present')) return 'PARCIALMENTE PRESENTE';
  if (attributes.INSTABILITY.value >= 80) return 'FORA DE REGRA';
  if (attributes.ESSENCE.value >= 80) return 'PERCEBIDO';
  if (attributes.LUCK.value <= -40) return 'DESALINHADO';
  if ((character.counters.returns ?? 0) > 0) return 'RETORNADO';
  if (character.mutations.length >= 3) return 'ALTERADO';
  return 'PRESENTE';
}

/**
 * Assinatura de identidade: usada pela metrica de divergencia (sec. 33) e pela
 * comparacao social. Duas assinaturas iguais significam dois personagens que o
 * jogo falhou em tornar diferentes.
 */
export function identitySignature(character: CharacterState): string {
  const parts = [
    ...character.marks.map((mark) => `mark:${mark.id}`),
    ...character.mutations.map((mutation) => `mut:${mutation.id}`),
    ...character.pacts.filter((pact) => pact.status !== 'BROKEN').map((pact) => `pact:${pact.id}`),
    ...character.inventory.map((item) => `item:${item.typeId}/${item.state}`),
    ...character.rules.map((rule) => `rule:${rule.id}`),
    ...character.luck.patterns.map((pattern) => `luck:${pattern.id}`),
    ...character.knowledge.map((entry) => `know:${entry.id}`),
  ];
  return parts.sort().join('|');
}
