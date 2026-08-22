/**
 * Desfechos de morte (sec. 22).
 *
 * Morrer nao pode apagar meses de progresso, mas tambem nao pode ser de graca.
 * Note as janelas de Sorte: quem esta muito bem de Sorte tem acesso a desfechos
 * que os outros nao tem - e quem esta com Sorte muito baixa tambem, so que
 * outros. Nao existe valor ideal.
 */

import type { EventOutcome } from '../model/types.ts';

export const DEATH_OUTCOMES: EventOutcome[] = [
  {
    id: 'death_common',
    valence: 'NEUTRAL',
    weight: 3,
    commonplace: true,
    text: 'Você acordou três ruas adiante, sem uma das coisas que carregava.',
    effects: [
      { kind: 'loseRandomItem' },
      { kind: 'attrBase', attribute: 'BODY', delta: -5 },
      { kind: 'addMark', id: 'morreu_antes_da_hora' },
    ],
  },
  {
    id: 'death_marked',
    valence: 'BANE',
    weight: 2,
    text: 'Você voltou, e alguma coisa voltou junto.',
    effects: [
      { kind: 'attrBase', attribute: 'INSTABILITY', delta: 12 },
      { kind: 'addMark', id: 'foi_observado' },
    ],
  },
  {
    id: 'death_incomplete',
    valence: 'STRANGE',
    weight: 2,
    luckWindow: { max: -10 },
    text: 'Voltou quase tudo.',
    effects: [
      { kind: 'addMutation', id: 'corpo_incompleto' },
      { kind: 'addRule', id: 'partially_present', sourceId: 'death_incomplete' },
    ],
  },
  {
    id: 'death_refused',
    valence: 'BOON',
    weight: 1.5,
    luckWindow: { min: 25 },
    text: 'A morte foi avaliada e recusada. Você continuou de pé.',
    effects: [
      { kind: 'addKnowledge', id: 'porta_que_nao_existia' },
      { kind: 'attrBase', attribute: 'LUCK', delta: -10 },
      { kind: 'ledger', valence: 'BANE', inDays: 5, weight: 1, reason: 'a morte foi adiada, não cancelada' },
    ],
  },
  {
    id: 'death_early',
    valence: 'STRANGE',
    weight: 1.2,
    luckWindow: { min: -40, max: 40 },
    text: 'Você voltou antes de ter morrido, e as duas coisas ficaram registradas.',
    effects: [
      { kind: 'addMark', id: 'morreu_antes_da_hora' },
      { kind: 'addLuckPattern', id: 'ASCENDING', sourceId: 'death_early' },
    ],
  },
];
