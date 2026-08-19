/**
 * Exploracao e eventos (sec. 13/14).
 *
 * A mesma regiao responde de forma diferente ao mesmo jogador em dias
 * diferentes - nao por sorteio puro, mas porque o jogador mudou. O filtro de
 * eventos usa condicoes; a escolha do desfecho usa o espaco de possibilidades
 * da Sorte.
 */

import type { EventDef, EventOutcome } from '../model/types.ts';
import { commitLuckResolution, resolveLuck, type Possibility, type Situation } from '../core/luck.ts';
import { weightedPick } from '../core/rng.ts';
import { evaluateConditions } from './conditions.ts';
import { applyEffects } from './effects.ts';
import { log, refreshContext, type EvalContext } from './context.ts';

export interface ExploreResult {
  eventId: string | null;
  outcomeId: string | null;
  text: string;
  /** Resultados que nem chegaram a ser possiveis, e por que. */
  excluded: { id: string; reason: string }[];
}

/**
 * Pressao situacional (0..1): alimenta a Sorte Ascendente. Corpo baixo,
 * Instabilidade alta e mortes anteriores tornam a situacao "pior".
 */
export function situationPressure(context: EvalContext): number {
  const body = context.attributes.BODY.value;
  const instability = context.attributes.INSTABILITY.value;
  const deaths = context.character.counters.deaths ?? 0;
  const raw = Math.max(0, (40 - body) / 40) * 0.5 + Math.min(1, instability / 100) * 0.35 + Math.min(deaths, 2) * 0.075;
  return Math.max(0, Math.min(1, raw));
}

export function eligibleEvents(context: EvalContext): EventDef[] {
  return context.registry
    .eventsForRegion(context.world.regionId)
    .filter((event) => evaluateConditions(event.conditions, context));
}

export function outcomePossibilities(event: EventDef, context: EvalContext): Possibility<EventOutcome>[] {
  return event.outcomes
    .filter((outcome) => evaluateConditions(outcome.conditions, context))
    .map((outcome) => ({
      id: outcome.id,
      value: outcome,
      weight: outcome.weight,
      valence: outcome.valence,
      luckWindow: outcome.luckWindow,
      commonplace: outcome.commonplace,
    }));
}

export function explore(context: EvalContext): ExploreResult {
  const candidates = eligibleEvents(context);
  const event = weightedPick(
    context.rng,
    candidates.map((entry) => ({ value: entry, weight: entry.weight ?? 1 })),
  );

  if (!event) {
    log(context, 'A regiao nao ofereceu nada hoje.');
    return { eventId: null, outcomeId: null, text: 'Nada aconteceu.', excluded: [] };
  }

  context.character.counters.explorations = (context.character.counters.explorations ?? 0) + 1;
  log(context, event.intro);

  const situation: Situation = { pressure: situationPressure(context), day: context.world.day };
  const resolution = resolveLuck(
    context.rng,
    outcomePossibilities(event, context),
    context.attributes.LUCK.value,
    context.character.luck,
    situation,
  );
  commitLuckResolution(context.character.luck, resolution);

  if (!resolution.chosen) {
    // Sorte Vazia ou janelas estreitas podem esvaziar o evento: a ausencia de
    // acontecimento tambem e um acontecimento (sec. 4).
    log(context, 'Alguma coisa deveria ter acontecido aqui. Nao aconteceu.');
    return { eventId: event.id, outcomeId: null, text: 'Nada aconteceu.', excluded: resolution.excluded };
  }

  const outcome = resolution.chosen.value;
  log(context, outcome.text);
  applyEffects(outcome.effects, context, event.id);
  refreshContext(context);

  return { eventId: event.id, outcomeId: outcome.id, text: outcome.text, excluded: resolution.excluded };
}
