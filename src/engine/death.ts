/**
 * Morte (sec. 22).
 *
 * Morrer precisa importar sem destruir meses de progresso. Os desfechos sao
 * dados (registry.deathOutcomes) e passam pelo mesmo espaco de possibilidades
 * da Sorte: personagens com Sorte ou Instabilidade extremas literalmente
 * morrem de outro jeito - alguns nem morrem.
 */

import type { EventOutcome } from '../model/types.ts';
import { commitLuckResolution, resolveLuck, type Possibility } from '../core/luck.ts';
import { evaluateConditions } from './conditions.ts';
import { applyEffects } from './effects.ts';
import { pushTimeline } from '../model/character.ts';
import { log, refreshContext, type EvalContext } from './context.ts';

export interface DeathResult {
  outcomeId: string | null;
  returned: boolean;
}

export function resolveDeath(context: EvalContext, reason: string): DeathResult {
  const character = context.character;
  character.counters.deaths = (character.counters.deaths ?? 0) + 1;

  const possibilities: Possibility<EventOutcome>[] = context.registry.deathOutcomes
    .filter((outcome) => evaluateConditions(outcome.conditions, context))
    .map((outcome) => ({
      id: outcome.id,
      value: outcome,
      weight: outcome.weight,
      valence: outcome.valence,
      luckWindow: outcome.luckWindow,
      commonplace: outcome.commonplace,
    }));

  const resolution = resolveLuck(
    context.rng,
    possibilities,
    context.attributes.LUCK.value,
    character.luck,
    { pressure: 1, day: context.world.day },
  );
  commitLuckResolution(character.luck, resolution);

  pushTimeline(character, { day: context.world.day, text: `Morreu. ${reason}`, kind: 'DEATH' });

  if (!resolution.chosen) {
    character.alive = true;
    character.counters.returns = (character.counters.returns ?? 0) + 1;
    pushTimeline(character, { day: context.world.day + 1, text: 'Retornou.', kind: 'DEATH' });
    log(context, 'Retornou, sem explicacao.');
    refreshContext(context);
    return { outcomeId: null, returned: true };
  }

  const outcome = resolution.chosen.value;
  log(context, outcome.text);
  applyEffects(outcome.effects, context, 'death');

  // Salvo se o desfecho matar de vez, morrer aqui significa voltar.
  const returned = character.alive || outcome.id !== 'death_final';
  if (returned) {
    character.alive = true;
    character.counters.returns = (character.counters.returns ?? 0) + 1;
    pushTimeline(character, { day: context.world.day + 1, text: 'Retornou.', kind: 'DEATH' });
  }

  // Itens que sobreviveram a uma morte guardam isso (sec. 12).
  for (const item of character.inventory) {
    item.counters.deathsSurvived += 1;
    item.history.push({ day: context.world.day, text: 'Sobreviveu a uma morte.', ownerId: character.id });
  }

  refreshContext(context);
  return { outcomeId: outcome.id, returned };
}
