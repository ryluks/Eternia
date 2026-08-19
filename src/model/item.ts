/**
 * Instancias de item.
 *
 * Sec. 30: ItemType != ItemInstance. Duas Lanternas Vazias comecam iguais e
 * podem terminar como coisas diferentes - o que as separa e o historico, o
 * estado e a memoria de cada instancia.
 */

import type { ItemHistoryEntry, ItemInstance, ItemType, Tag } from './types.ts';
import type { ContentRegistry } from '../engine/registry.ts';
import { makeId } from '../core/ids.ts';
import type { Rng } from '../core/rng.ts';

export function createItemInstance(
  rng: Rng,
  type: ItemType,
  options: { ownerId?: string | null; day: number; state?: string; location?: string | null },
): ItemInstance {
  return {
    instanceId: makeId(rng, 'item'),
    typeId: type.id,
    state: options.state ?? type.initialState,
    ownerId: options.ownerId ?? null,
    location: options.location ?? null,
    acquiredTags: [],
    properties: {},
    history: [{ day: options.day, text: `Encontrado como ${type.name}.`, ownerId: options.ownerId ?? null }],
    memory: [],
    counters: { uses: 0, daysInState: 0, daysUnused: 0, daysAbandoned: 0, transfers: 0, deathsSurvived: 0 },
    previousOwners: [],
    createdAtDay: options.day,
    modifiedAtDay: options.day,
  };
}

/** Tags efetivas = tipo + estado atual + tags adquiridas pela instancia. */
export function itemTags(instance: ItemInstance, registry: ContentRegistry): Tag[] {
  const type = registry.items.get(instance.typeId);
  const state = registry.itemState(instance.typeId, instance.state);
  const tags = new Set<Tag>([...(type?.tags ?? []), ...(state?.tags ?? []), ...instance.acquiredTags]);
  return [...tags];
}

export function itemDisplayName(instance: ItemInstance, registry: ContentRegistry): string {
  const state = registry.itemState(instance.typeId, instance.state);
  if (state) return state.name;
  return registry.items.get(instance.typeId)?.name ?? instance.typeId;
}

export function recordHistory(instance: ItemInstance, entry: ItemHistoryEntry): void {
  instance.history.push(entry);
  instance.modifiedAtDay = entry.day;
}

export function recordMemory(instance: ItemInstance, day: number, text: string, hidden = true): void {
  instance.memory.push({ day, text, hidden });
  instance.modifiedAtDay = day;
}

/**
 * Muda o estado do item. Os contadores de permanencia zeram, porque um item que
 * acabou de virar outra coisa comeca a propria historia de novo - mas o
 * historico nunca e apagado.
 */
export function setItemState(
  instance: ItemInstance,
  nextState: string,
  day: number,
  narrative: string,
): void {
  instance.state = nextState;
  instance.counters.daysInState = 0;
  instance.counters.daysUnused = 0;
  recordHistory(instance, { day, text: narrative, ownerId: instance.ownerId });
}

/** Transferencia: quem carregou o item antes faz parte do que ele e. */
export function transferItem(instance: ItemInstance, toOwnerId: string | null, day: number): void {
  if (instance.ownerId && instance.ownerId !== toOwnerId) {
    instance.previousOwners.push(instance.ownerId);
  }
  instance.ownerId = toOwnerId;
  instance.location = null;
  instance.counters.transfers += 1;
  instance.counters.daysAbandoned = 0;
  recordHistory(instance, {
    day,
    text: toOwnerId ? 'Trocou de maos durante um Encontro.' : 'Foi deixado para tras.',
    ownerId: toOwnerId,
  });
}

/** Historico visivel ao jogador: memorias ocultas ficam de fora (sec. 12). */
export function visibleHistory(instance: ItemInstance): ItemHistoryEntry[] {
  return [...instance.history, ...instance.memory.filter((entry) => !entry.hidden).map((entry) => ({ day: entry.day, text: entry.text }))]
    .sort((a, b) => a.day - b.day);
}
