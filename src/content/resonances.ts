/**
 * Ressonancias (sec. 18).
 *
 * O jogo compara as caracteristicas dos dois jogadores presentes. O exemplo do
 * briefing - Cicatriz Solar encontrando Sangue Espelhado - esta implementado
 * aqui como dado, e nao como caso especial no motor.
 */

import type { ResonanceDef } from '../model/types.ts';
import { TAGS } from './tags.ts';

export const RESONANCES: ResonanceDef[] = [
  {
    id: 'fenomeno_de_eclipse',
    name: 'Fenomeno de Ressonancia: Eclipse',
    self: [{ kind: 'mark', id: 'cicatriz_solar' }],
    partner: [{ kind: 'partnerTag', tag: TAGS.REFLEXO }, { kind: 'partnerTag', tag: TAGS.SANGUE }],
    clue: 'A cicatriz esquentou e o reflexo do outro escureceu ao mesmo tempo.',
    effectsSelf: [{ kind: 'grantItem', typeId: 'fragmento_de_eclipse' }],
    effectsPartner: [
      { kind: 'addMark', id: 'cicatriz_solar' },
      { kind: 'timeline', text: 'O reflexo queimou.', entryKind: 'ENCOUNTER' },
    ],
    permanent: true,
  },
  {
    id: 'dois_espelhos',
    name: 'Dois Espelhos',
    self: [{ kind: 'mutation', id: 'olhos_espelhados' }],
    partner: [{ kind: 'partnerTag', tag: TAGS.REFLEXO }],
    clue: 'Voces se olharam e cada um viu o outro devolvendo a mesma imagem.',
    effectsSelf: [{ kind: 'addLuckPattern', id: 'MIRRORED', sourceId: 'dois_espelhos' }],
    effectsPartner: [{ kind: 'addKnowledge', id: 'reflexo_e_interno' }],
  },
  {
    id: 'peso_partilhado',
    name: 'Peso Partilhado',
    self: [{ kind: 'tag', tag: TAGS.PESADO }],
    partner: [{ kind: 'partnerTag', tag: TAGS.PESADO }],
    clue: 'As duas coisas pesadas ficaram mais leves enquanto voces estavam perto.',
    effectsSelf: [
      { kind: 'attrModifier', attribute: 'BODY', value: 6, source: 'ENCOUNTER', sourceId: 'peso_partilhado', note: 'alguem carregou junto', durationDays: 5 },
    ],
    effectsPartner: [
      { kind: 'attrModifier', attribute: 'BODY', value: 6, source: 'ENCOUNTER', sourceId: 'peso_partilhado', note: 'alguem carregou junto', durationDays: 5 },
    ],
  },
  {
    id: 'transmissao_cruzada',
    name: 'Transmissao Cruzada',
    self: [{ kind: 'tag', tag: TAGS.TRANSMISSAO }],
    partner: [{ kind: 'partnerTag', tag: TAGS.SOM }],
    clue: 'O radio pegou a voz da outra pessoa antes dela falar.',
    effectsSelf: [{ kind: 'addKnowledge', id: 'radio_transmite' }],
    effectsPartner: [{ kind: 'addMark', id: 'escutou_a_segunda_voz' }],
    permanent: true,
  },
];
