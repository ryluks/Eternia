/**
 * Exploracao em duas etapas (sec. 13/14).
 *
 *   1. o lugar oferece um gancho  -> pickEvent()
 *   2. o jogador decide o que faz -> resolveChoice()
 *
 * A decisao no meio e o que separa "assistir a uma historia" de "jogar": a
 * escolha muda quais desfechos conseguem existir, e a Sorte decide dentro do
 * que sobrou. O jogador ve o espaco de possibilidades antes de resolver
 * (previewPossibilities) - sem numeros, so o que pode acontecer ali.
 */

import type { EventChoice, EventDef, EventOutcome, Valence } from '../model/types.ts';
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

/** Eventos que este personagem consegue encontrar agora, neste lugar. */
export function eligibleEvents(context: EvalContext, locationId?: string): EventDef[] {
  return context.registry
    .eventsForRegion(context.world.regionId)
    .filter((event) => !event.locationId || !locationId || event.locationId === locationId)
    .filter((event) => evaluateConditions(event.conditions, context));
}

export function pickEvent(context: EvalContext, locationId?: string): EventDef | null {
  const candidates = eligibleEvents(context, locationId);
  return weightedPick(
    context.rng,
    candidates.map((entry) => ({ value: entry, weight: entry.weight ?? 1 })),
  );
}

/** Escolhas disponiveis: uma escolha com condicao nao aparece se voce nao pode. */
export function availableChoices(context: EvalContext, event: EventDef): EventChoice[] {
  const declared = event.choices ?? [];
  return declared.filter((choice) => evaluateConditions(choice.conditions, context));
}

function outcomesFor(event: EventDef, choiceId: string | null, context: EvalContext): EventOutcome[] {
  return event.outcomes
    .filter((outcome) => !outcome.choice || outcome.choice === choiceId)
    .filter((outcome) => evaluateConditions(outcome.conditions, context));
}

function toPossibilities(outcomes: readonly EventOutcome[]): Possibility<EventOutcome>[] {
  return outcomes.map((outcome) => ({
    id: outcome.id,
    value: outcome,
    weight: outcome.weight,
    valence: outcome.valence,
    luckWindow: outcome.luckWindow,
    commonplace: outcome.commonplace,
  }));
}

function situationFor(context: EvalContext, choice: EventChoice | null): Situation {
  const risk = choice?.risk ?? 0;
  return {
    pressure: Math.min(1, situationPressure(context) + risk * 0.5),
    day: context.world.day,
    // Arriscar empurra os extremos: o improvavel bom e o improvavel ruim.
    bias: {
      BOON: 1 + risk * 0.5,
      BANE: 1 + risk * 1.2,
      STRANGE: 1 + risk * 1.5,
      NEUTRAL: Math.max(0.2, 1 - risk),
    },
  };
}

export type PossibilityHint = { valence: Valence; text: string };

const HINT_TEXT: Record<Valence, string> = {
  BOON: 'alguma coisa pode dar certo',
  NEUTRAL: 'pode ser que não aconteça nada',
  BANE: 'isso pode custar caro',
  STRANGE: 'há uma possibilidade que não deveria existir',
};

/**
 * O que o jogador consegue perceber sobre o espaco de possibilidades antes de
 * agir. Nunca diz a probabilidade: diz o que cabe ali, dada a sua Sorte.
 *
 * Uma dica por desfecho possivel, e nao por tipo: e assim que o jogador percebe
 * o espaco encolher ou crescer quando a Sorte dele muda.
 */
export function previewPossibilities(
  context: EvalContext,
  event: EventDef,
  choice: EventChoice | null,
): PossibilityHint[] {
  const luck = context.attributes.LUCK.value;
  const hints: PossibilityHint[] = [];

  for (const possibility of toPossibilities(outcomesFor(event, choice?.id ?? null, context))) {
    const window = possibility.luckWindow;
    if (window?.min !== undefined && luck < window.min) continue;
    if (window?.max !== undefined && luck > window.max) continue;
    hints.push({ valence: possibility.valence, text: HINT_TEXT[possibility.valence] });
  }

  // O estranho primeiro: e a informacao que muda decisao.
  const order: Record<Valence, number> = { STRANGE: 0, BOON: 1, BANE: 2, NEUTRAL: 3 };
  return hints.sort((a, b) => order[a.valence] - order[b.valence]).slice(0, 6);
}

/** Resolve o evento a partir da escolha do jogador. */
export function resolveChoice(context: EvalContext, event: EventDef, choice: EventChoice | null): ExploreResult {
  context.character.counters.explorations = (context.character.counters.explorations ?? 0) + 1;

  if (choice?.effects) applyEffects(choice.effects, context, event.id);

  const resolution = resolveLuck(
    context.rng,
    toPossibilities(outcomesFor(event, choice?.id ?? null, context)),
    context.attributes.LUCK.value,
    context.character.luck,
    situationFor(context, choice),
  );
  commitLuckResolution(context.character.luck, resolution);

  if (!resolution.chosen) {
    // Sorte Vazia ou janelas estreitas podem esvaziar o evento: a ausencia de
    // acontecimento tambem e um acontecimento (sec. 4).
    const text = 'Alguma coisa deveria ter acontecido aqui. Não aconteceu.';
    log(context, text);
    return { eventId: event.id, outcomeId: null, text, excluded: resolution.excluded };
  }

  const outcome = resolution.chosen.value;
  log(context, outcome.text);
  applyEffects(outcome.effects, context, event.id);
  refreshContext(context);

  return { eventId: event.id, outcomeId: outcome.id, text: outcome.text, excluded: resolution.excluded };
}

/**
 * Exploracao automatica: usada pelo simulador e pelos testes, onde nao ha
 * ninguem para decidir. Sorteia a escolha entre as disponiveis.
 */
export function explore(context: EvalContext, locationId?: string): ExploreResult {
  const event = pickEvent(context, locationId);
  if (!event) {
    log(context, 'A região não ofereceu nada hoje.');
    return { eventId: null, outcomeId: null, text: 'Nada aconteceu.', excluded: [] };
  }

  log(context, event.intro);
  const choices = availableChoices(context, event);
  const choice = choices.length > 0 ? context.rng.pick(choices) : null;
  if (choice) log(context, `Você ${choice.label.toLowerCase()}.`);
  return resolveChoice(context, event, choice);
}
