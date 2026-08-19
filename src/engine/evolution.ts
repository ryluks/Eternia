/**
 * Evolucao de itens (sec. 11).
 *
 * O mesmo item precisa poder terminar em lugares diferentes: usado demais,
 * esquecido, abandonado em um lugar especifico, carregado por alguem instavel.
 * As transicoes sao declaradas no proprio tipo do item; o motor apenas escolhe
 * a primeira cujas condicoes o momento satisfaz.
 */

import type { ItemInstance, ItemTransitionTrigger } from '../model/types.ts';
import { evaluateConditions } from './conditions.ts';
import { applyEffects } from './effects.ts';
import { itemDisplayName, setItemState } from '../model/item.ts';
import { log, refreshContext, type EvalContext } from './context.ts';

export interface EvolutionResult {
  instanceId: string;
  from: string;
  to: string;
  narrative: string;
}

/** Avalia as transicoes de UM item para um gatilho especifico. */
export function evolveItem(
  item: ItemInstance,
  trigger: ItemTransitionTrigger,
  context: EvalContext,
): EvolutionResult | null {
  const state = context.registry.itemState(item.typeId, item.state);
  if (!state?.transitions) return null;

  const previousItem = context.item;
  context.item = item;

  try {
    for (const transition of state.transitions) {
      if (!transition.on.includes(trigger)) continue;
      if (!evaluateConditions(transition.conditions, context)) continue;

      const from = item.state;
      const before = itemDisplayName(item, context.registry);
      setItemState(item, transition.to, context.world.day, transition.narrative);
      context.character.counters.transformations = (context.character.counters.transformations ?? 0) + 1;
      log(context, `${before}: ${transition.narrative}`);
      if (transition.effects) applyEffects(transition.effects, context, item.typeId);
      refreshContext(context);
      return { instanceId: item.instanceId, from, to: transition.to, narrative: transition.narrative };
    }
    return null;
  } finally {
    context.item = previousItem;
  }
}

/** Avalia todos os itens carregados. Usado no tick diario e apos eventos. */
export function evolveInventory(context: EvalContext, trigger: ItemTransitionTrigger): EvolutionResult[] {
  const results: EvolutionResult[] = [];
  for (const item of [...context.character.inventory]) {
    const result = evolveItem(item, trigger, context);
    if (result) results.push(result);
  }
  return results;
}

/** Contadores de tempo do item; alimentam condicoes como "abandonado ha 12 dias". */
export function tickItemCounters(items: readonly ItemInstance[], usedInstanceIds: readonly string[]): void {
  for (const item of items) {
    item.counters.daysInState += 1;
    if (usedInstanceIds.includes(item.instanceId)) item.counters.daysUnused = 0;
    else item.counters.daysUnused += 1;
    if (item.ownerId === null) item.counters.daysAbandoned += 1;
  }
}
