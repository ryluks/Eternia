/**
 * Pactos (sec. 6).
 *
 * Todo pacto declara beneficio, custo, condicao de manutencao e - quando faz
 * sentido - para o que ele evolui. Um pacto que so da bonus nao e um pacto, e
 * um item passivo com outro nome.
 */

import type { PactDef } from '../model/types.ts';
import { TAGS } from './tags.ts';

export const PACTS: PactDef[] = [
  {
    id: 'pacto_do_relojoeiro',
    name: 'Acordo do Relojoeiro',
    entity: 'O Relojoeiro',
    description: 'Ele conserta o que quebrou no seu tempo, e cobra em minutos que voce nao vai ter.',
    tags: [TAGS.TEMPO, TAGS.MENTE],
    benefit: [{ attribute: 'MIND', value: 12, note: 'o tempo rende mais' }],
    cost: [{ kind: 'attrBase', attribute: 'INSTABILITY', delta: 1 }],
    // O Relojoeiro so continua atendendo quem carrega alguma coisa com tempo.
    condition: [{ kind: 'tag', tag: TAGS.TEMPO }],
    evolvesTo: 'pacto_da_hora_parada',
    evolutionConditions: [
      { kind: 'attr', attribute: 'INSTABILITY', op: '>', value: 60 },
      { kind: 'item', tag: TAGS.TEMPO, state: 'parado' },
    ],
  },
  {
    id: 'pacto_da_hora_parada',
    name: 'A Hora Parada',
    entity: 'O Relojoeiro',
    description: 'Ele parou uma hora sua e guardou. Voce vive nas outras.',
    tags: [TAGS.TEMPO, TAGS.SILENCIO],
    benefit: [
      { attribute: 'MIND', value: 18, note: 'sobrou tempo de pensar' },
      { attribute: 'ESSENCE', value: 8, note: 'uma hora sua esta em outro lugar' },
    ],
    cost: [{ kind: 'attrBase', attribute: 'BODY', delta: -1 }],
    condition: [{ kind: 'attr', attribute: 'INSTABILITY', op: '>', value: 30 }],
  },
  {
    id: 'pacto_do_mercado_cinzento',
    name: 'Conta no Mercado Cinzento',
    entity: 'O Mercado Cinzento',
    description: 'Voce leva antes de pagar. O Mercado escolhe quando cobrar.',
    tags: [TAGS.URBANO, TAGS.MOEDA],
    benefit: [{ attribute: 'LUCK', value: 10, note: 'as coisas aparecem quando voce precisa' }],
    cost: [{ kind: 'counter', id: 'fragments', delta: -1 }],
    // Enquanto a conta nao ficar impagavel, o Mercado atende.
    condition: [{ kind: 'counter', id: 'fragments', op: '>', value: -8 }],
  },
  {
    id: 'pacto_da_coisa_sob_a_estacao',
    name: 'O que Mora sob a Estacao',
    entity: 'A Coisa sob a Estacao',
    description: 'Ela cuida do que voce carrega vivo, desde que voce continue carregando.',
    tags: [TAGS.SUBTERRANEO, TAGS.VIVO],
    benefit: [{ attribute: 'ESSENCE', value: 15, note: 'ela te reconhece de longe' }],
    cost: [{ kind: 'attrBase', attribute: 'INSTABILITY', delta: 1 }],
    condition: [{ kind: 'tag', tag: TAGS.VIVO }],
  },
  {
    id: 'pacto_da_segunda_voz',
    name: 'A Segunda Voz',
    entity: 'A Segunda Voz',
    description: 'Ela fala por voce quando voce nao consegue. Depois cobra o silencio.',
    tags: [TAGS.SOM, TAGS.MEMORIA],
    benefit: [
      { attribute: 'ESSENCE', value: 10, note: 'alguem responde no seu lugar' },
      { attribute: 'MIND', value: 5, note: 'duas cabecas' },
    ],
    cost: [{ kind: 'ledger', valence: 'BANE', inDays: 4, weight: 0.5, reason: 'a Segunda Voz cobra depois' }],
    condition: [{ kind: 'mark', id: 'escutou_a_segunda_voz' }],
  },
  {
    id: 'pacto_do_poco',
    name: 'Fundo do Poco Branco',
    entity: 'O Poco Branco',
    description: 'Ele nao pede nada agora. Guarda o pedido para o dia em que voce precisar dele.',
    tags: [TAGS.LUZ, TAGS.SUBTERRANEO],
    benefit: [{ attribute: 'BODY', value: 8, note: 'a luz do fundo sustenta' }],
    cost: [{ kind: 'ledger', valence: 'BANE', inDays: 7, weight: 0.8, reason: 'o Poco lembra' }],
    condition: [{ kind: 'mark', id: 'sobreviveu_ao_poco_branco' }],
  },
];
