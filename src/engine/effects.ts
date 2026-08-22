/**
 * Aplicador de efeitos.
 *
 * Efeitos sao dados. Quem os dispara (reacao, evento, transicao de item,
 * pacto, encontro) nao muda a forma como sao aplicados - o que mantem o
 * conteudo intercambiavel entre sistemas.
 */

import type { Effect, EffectTarget, ItemInstance, TimelineEntry } from '../model/types.ts';
import { adjustBase, addPersistentModifier } from '../core/attributes.ts';
import { pushTimeline } from '../model/character.ts';
import { createItemInstance, itemDisplayName, itemTags, recordHistory, recordMemory, setItemState } from '../model/item.ts';
import { log, refreshContext, type EvalContext } from './context.ts';

/** O jogador sente o dano; nao le o tipo do dano. */
const DAMAGE_TEXT: Record<string, string> = {
  CALOR: 'A pele queimou e demorou a esfriar.',
  FRIO: 'O frio entrou e nao saiu junto com voce.',
  PESADO: 'O corpo aguentou o baque, mas cobrou por ele.',
  VIDRO: 'Alguma coisa cortou fundo e limpo.',
  LUZ: 'A luz marcou onde bateu.',
};

function itemTagsOf(item: ItemInstance, context: EvalContext): string[] {
  return itemTags(item, context.registry);
}

function resolveTargetItem(
  context: EvalContext,
  target: EffectTarget | undefined,
  typeId: string | undefined,
): ItemInstance | undefined {
  if (typeId) return context.character.inventory.find((item) => item.typeId === typeId);
  if (target === 'PARTNER') return context.partner?.character.inventory[0];
  return context.item;
}

function timelineKindFor(effect: Effect): TimelineEntry['kind'] {
  switch (effect.kind) {
    case 'addMark':
      return 'MARK';
    case 'addMutation':
      return 'MUTATION';
    case 'offerPact':
    case 'breakPact':
      return 'PACT';
    case 'grantItem':
    case 'transformItem':
    case 'destroyItem':
      return 'ITEM';
    case 'addKnowledge':
      return 'KNOWLEDGE';
    case 'kill':
      return 'DEATH';
    default:
      return 'EVENT';
  }
}

export function applyEffect(effect: Effect, context: EvalContext, sourceId = 'unknown'): void {
  const { character, registry, world } = context;

  switch (effect.kind) {
    case 'attrBase': {
      adjustBase(character.attributes, effect.attribute, effect.delta);
      log(context, `${effect.attribute} base ${effect.delta >= 0 ? '+' : ''}${effect.delta}`, true);
      break;
    }

    case 'attrModifier': {
      addPersistentModifier(character.attributes, effect.attribute, {
        value: effect.value,
        source: effect.source,
        sourceId: effect.sourceId,
        note: effect.note,
        expiresOnDay: effect.durationDays === undefined ? undefined : world.day + effect.durationDays,
      });
      log(context, `${effect.attribute} ${effect.value >= 0 ? '+' : ''}${effect.value} (${effect.source})`, true);
      break;
    }

    case 'addMark': {
      if (character.marks.some((mark) => mark.id === effect.id)) break;
      character.marks.push({ id: effect.id, acquiredOnDay: world.day, sourceId });
      const def = registry.marks.get(effect.id);
      pushTimeline(character, { day: world.day, text: def ? `Marca: ${def.name}.` : `Marca: ${effect.id}.`, kind: 'MARK' });
      log(context, def ? `Ficou marcado: ${def.name}` : `Marca ${effect.id}`);
      break;
    }

    case 'addMutation': {
      if (character.mutations.some((mutation) => mutation.id === effect.id)) break;
      character.mutations.push({ id: effect.id, acquiredOnDay: world.day, sourceId });
      const def = registry.mutations.get(effect.id);
      pushTimeline(character, {
        day: world.day,
        text: def ? `Mutacao: ${def.name}.` : `Mutacao: ${effect.id}.`,
        kind: 'MUTATION',
      });
      log(context, def?.visual ?? `Algo mudou: ${effect.id}`);
      break;
    }

    case 'addRule': {
      if (character.rules.some((rule) => rule.id === effect.id)) break;
      character.rules.push({ id: effect.id, sourceKind: 'CHARACTER', sourceId: effect.sourceId });
      log(context, `Uma regra mudou (${effect.id}).`, true);
      break;
    }

    case 'removeRule': {
      character.rules = character.rules.filter((rule) => rule.id !== effect.id);
      break;
    }

    case 'addKnowledge': {
      if (character.knowledge.some((entry) => entry.id === effect.id)) break;
      character.knowledge.push({
        id: effect.id,
        learnedOnDay: world.day,
        certainty: effect.certainty ?? 'OBSERVED',
        origin: 'SELF',
      });
      const def = registry.knowledge.get(effect.id);
      if (def) {
        pushTimeline(character, { day: world.day, text: `Descobriu: ${def.text}`, kind: 'KNOWLEDGE' });
        log(context, def.text);
      }
      break;
    }

    case 'addLuckPattern': {
      if (character.luck.patterns.some((pattern) => pattern.id === effect.id)) break;
      character.luck.patterns.push({ id: effect.id, acquiredOnDay: world.day, sourceId: effect.sourceId });
      log(context, `A Sorte passou a se comportar de outro jeito (${effect.id}).`);
      break;
    }

    case 'grantItem': {
      const type = registry.items.get(effect.typeId);
      if (!type) break;
      const instance = createItemInstance(context.rng, type, {
        ownerId: character.id,
        day: world.day,
        state: effect.state,
      });
      character.inventory.push(instance);
      character.counters.itemsFound = (character.counters.itemsFound ?? 0) + 1;
      pushTimeline(character, {
        day: world.day,
        text: `Encontrou ${itemDisplayName(instance, registry)}.`,
        kind: 'ITEM',
      });
      log(context, `Agora carrega ${itemDisplayName(instance, registry)}.`);
      break;
    }

    case 'transformItem': {
      const item = resolveTargetItem(context, effect.target, effect.typeId);
      if (!item) break;
      const before = itemDisplayName(item, registry);
      setItemState(item, effect.to, world.day, `Deixou de ser ${before}.`);
      character.counters.transformations = (character.counters.transformations ?? 0) + 1;
      pushTimeline(character, {
        day: world.day,
        text: `${before} virou ${itemDisplayName(item, registry)}.`,
        kind: 'ITEM',
      });
      log(context, `${before} virou ${itemDisplayName(item, registry)}.`);
      break;
    }

    case 'destroyItem': {
      const item = resolveTargetItem(context, effect.target, effect.typeId);
      if (!item) break;
      character.inventory = character.inventory.filter((entry) => entry.instanceId !== item.instanceId);
      pushTimeline(character, { day: world.day, text: `Perdeu ${itemDisplayName(item, registry)}.`, kind: 'ITEM' });
      log(context, `Perdeu ${itemDisplayName(item, registry)}.`);
      break;
    }

    case 'loseRandomItem': {
      const pool = effect.tag
        ? character.inventory.filter((item) => itemTagsOf(item, context).includes(effect.tag as string))
        : character.inventory;
      if (pool.length === 0) break;
      const lost = pool[context.rng.int(0, pool.length - 1)]!;
      character.inventory = character.inventory.filter((item) => item.instanceId !== lost.instanceId);
      pushTimeline(character, {
        day: world.day,
        text: `${itemDisplayName(lost, registry)} nao voltou junto.`,
        kind: 'ITEM',
      });
      log(context, `${itemDisplayName(lost, registry)} ficou para tras.`);
      break;
    }

    case 'itemMemory': {
      const item = resolveTargetItem(context, effect.target, undefined);
      if (!item) break;
      recordMemory(item, world.day, effect.text, effect.hidden ?? true);
      break;
    }

    case 'offerPact': {
      if (character.pacts.some((pact) => pact.id === effect.id)) break;
      if (character.pendingOffers.some((offer) => offer.pactId === effect.id)) break;
      character.pendingOffers.push({ pactId: effect.id, offeredOnDay: world.day });
      const def = registry.pacts.get(effect.id);
      log(context, def ? `${def.entity} ofereceu alguma coisa.` : `Uma oferta foi feita (${effect.id}).`);
      break;
    }

    case 'breakPact': {
      const record = character.pacts.find((pact) => pact.id === effect.id);
      if (!record || record.status === 'BROKEN') break;
      record.status = 'BROKEN';
      const def = registry.pacts.get(effect.id);
      pushTimeline(character, {
        day: world.day,
        text: def ? `O pacto com ${def.entity} se rompeu.` : `Um pacto se rompeu.`,
        kind: 'PACT',
      });
      log(context, def ? `O pacto com ${def.entity} se rompeu.` : 'Um pacto se rompeu.');
      break;
    }

    case 'counter': {
      character.counters[effect.id] = (character.counters[effect.id] ?? 0) + effect.delta;
      break;
    }

    case 'timeline': {
      pushTimeline(character, { day: world.day, text: effect.text, kind: effect.entryKind ?? 'EVENT' });
      break;
    }

    case 'clue': {
      if (!character.seenClues.includes(effect.text)) character.seenClues.push(effect.text);
      log(context, effect.text);
      break;
    }

    case 'ledger': {
      character.luck.ledger.push({
        valence: effect.valence,
        createdOnDay: world.day,
        dueOnDay: world.day + effect.inDays,
        weight: effect.weight,
        reason: effect.reason,
      });
      break;
    }

    case 'damage': {
      // O tipo do dano fica no gatilho: e ele que reacoes como CARNE DE VIDRO
      // consultam depois ('damageType').
      context.trigger.damageType = effect.damageType;
      adjustBase(character.attributes, 'BODY', -effect.amount);
      log(context, DAMAGE_TEXT[effect.damageType] ?? 'Doeu, e vai continuar doendo amanha.');
      if (character.attributes.BODY.base <= 0) {
        character.alive = false;
        log(context, 'O corpo nao aguentou.');
      }
      break;
    }

    case 'kill': {
      character.alive = false;
      pushTimeline(character, { day: world.day, text: `Morreu: ${effect.reason}.`, kind: 'DEATH' });
      log(context, `Morreu: ${effect.reason}.`);
      break;
    }

    default:
      break;
  }

  // O item envolvido tambem guarda o que aconteceu com ele por perto (sec. 12).
  if (context.item && effect.kind !== 'itemMemory' && effect.kind !== 'destroyItem') {
    const notable = effect.kind === 'addMutation' || effect.kind === 'addMark' || effect.kind === 'kill';
    if (notable) recordHistory(context.item, { day: world.day, text: `Estava presente: ${timelineKindFor(effect)}.`, ownerId: character.id });
  }

  refreshContext(context);
}

export function applyEffects(effects: readonly Effect[], context: EvalContext, sourceId = 'unknown'): void {
  for (const effect of effects) applyEffect(effect, context, sourceId);
}

/** Aceitar um pacto e uma acao explicita do jogador, nunca automatica. */
export function acceptPact(context: EvalContext, pactId: string): boolean {
  const offerIndex = context.character.pendingOffers.findIndex((offer) => offer.pactId === pactId);
  if (offerIndex < 0) return false;
  context.character.pendingOffers.splice(offerIndex, 1);
  if (context.character.pacts.some((pact) => pact.id === pactId)) return false;
  context.character.pacts.push({ id: pactId, status: 'ACTIVE', madeOnDay: context.world.day });
  const def = context.registry.pacts.get(pactId);
  pushTimeline(context.character, {
    day: context.world.day,
    text: def ? `Fez um pacto com ${def.entity}.` : 'Fez um pacto.',
    kind: 'PACT',
  });
  log(context, def ? `Fez um pacto com ${def.entity}.` : 'Fez um pacto.');
  refreshContext(context);
  return true;
}

export function declinePact(character: EvalContext['character'], pactId: string): void {
  character.pendingOffers = character.pendingOffers.filter((offer) => offer.pactId !== pactId);
}
