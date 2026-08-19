/**
 * Avaliador de condicoes.
 *
 * A gramatica esta em model/types.ts (tipo Condition). Adicionar conteudo novo
 * nunca deve exigir um novo 'kind' aqui - se exigir com frequencia, e sinal de
 * que falta uma condicao generica, e nao de que o conteudo e especial.
 */

import type { Comparison, Condition, ItemInstance } from '../model/types.ts';
import { originShareOf } from '../core/attributes.ts';
import { hasPattern } from '../core/luck.ts';
import { itemTags } from '../model/item.ts';
import { hasRule } from '../model/character.ts';
import type { EvalContext } from './context.ts';

export function compare(left: number, op: Comparison, right: number): boolean {
  switch (op) {
    case '>':
      return left > right;
    case '>=':
      return left >= right;
    case '<':
      return left < right;
    case '<=':
      return left <= right;
    case '==':
      return left === right;
    case '!=':
      return left !== right;
    default:
      return false;
  }
}

function matchesItem(
  item: ItemInstance,
  spec: { typeId?: string; tag?: string; state?: string },
  context: EvalContext,
): boolean {
  if (spec.typeId && item.typeId !== spec.typeId) return false;
  if (spec.state && item.state !== spec.state) return false;
  if (spec.tag && !itemTags(item, context.registry).includes(spec.tag)) return false;
  return true;
}

export function evaluateCondition(condition: Condition, context: EvalContext): boolean {
  switch (condition.kind) {
    case 'attr':
      return compare(context.attributes[condition.attribute].value, condition.op, condition.value);

    case 'attrOrigin':
      return compare(
        originShareOf(context.attributes[condition.attribute], condition.source),
        condition.op,
        condition.value,
      );

    case 'tag': {
      const count = context.tags.count(condition.tag);
      if (condition.absent) return count === 0;
      return count >= (condition.min ?? 1);
    }

    case 'item': {
      const found = context.character.inventory.some((item) => matchesItem(item, condition, context));
      return condition.absent ? !found : found;
    }

    case 'mark': {
      const found = context.character.marks.some((mark) => mark.id === condition.id);
      return condition.absent ? !found : found;
    }

    case 'mutation': {
      const found = context.character.mutations.some((mutation) => mutation.id === condition.id);
      return condition.absent ? !found : found;
    }

    case 'pact': {
      const found = context.character.pacts.some(
        (pact) => pact.id === condition.id && (!condition.status || pact.status === condition.status),
      );
      return condition.absent ? !found : found;
    }

    case 'knowledge': {
      const found = context.character.knowledge.some((entry) => entry.id === condition.id);
      return condition.absent ? !found : found;
    }

    case 'rule': {
      const found = hasRule(context.character, condition.id);
      return condition.absent ? !found : found;
    }

    case 'luckPattern': {
      const found = hasPattern(context.character.luck, condition.id);
      return condition.absent ? !found : found;
    }

    case 'region':
      return context.world.regionId === condition.id;

    case 'location': {
      if (condition.id) return context.locationId === condition.id;
      if (!condition.tag) return true;
      const region = context.registry.regions.get(context.world.regionId);
      const location = region?.locations.find((entry) => entry.id === context.locationId);
      return location?.tags.includes(condition.tag) ?? false;
    }

    case 'weather':
      return context.world.weather === condition.value;

    case 'timeOfDay':
      return context.world.timeOfDay === condition.value;

    case 'dayCount':
      return compare(context.character.day, condition.op, condition.value);

    case 'counter':
      return compare(context.character.counters[condition.id] ?? 0, condition.op, condition.value);

    case 'trigger':
      return context.trigger.kind === condition.trigger;

    case 'damageType':
      return context.trigger.damageType === condition.value;

    case 'itemCounter':
      if (!context.item) return false;
      return compare(context.item.counters[condition.counter], condition.op, condition.value);

    case 'itemState':
      return context.item?.state === condition.state;

    case 'itemTag': {
      if (!context.item) return false;
      const found = itemTags(context.item, context.registry).includes(condition.tag);
      return condition.absent ? !found : found;
    }

    case 'partnerTag': {
      const tags = context.partner?.tags;
      if (!tags) return false;
      const found = tags.has(condition.tag);
      return condition.absent ? !found : found;
    }

    case 'chance':
      return context.rng.chance(condition.value);

    case 'all':
      return condition.of.every((entry) => evaluateCondition(entry, context));

    case 'any':
      return condition.of.some((entry) => evaluateCondition(entry, context));

    case 'not':
      return !evaluateCondition(condition.of, context);

    default:
      return false;
  }
}

export function evaluateConditions(conditions: readonly Condition[] | undefined, context: EvalContext): boolean {
  if (!conditions || conditions.length === 0) return true;
  return conditions.every((condition) => evaluateCondition(condition, context));
}
