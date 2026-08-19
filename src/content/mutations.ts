/** Mutacoes: alteracoes fisicas ou existenciais (sec. 6). */

import type { MutationDef } from '../model/types.ts';
import { TAGS } from './tags.ts';

export const MUTATIONS: MutationDef[] = [
  {
    id: 'olhos_espelhados',
    name: 'Olhos Espelhados',
    description: 'Os olhos devolvem a imagem de quem olha, e nao a de quem ve.',
    tags: [TAGS.REFLEXO, TAGS.OLHO, TAGS.CORPO],
    grants: [
      { attribute: 'MIND', value: 8, note: 'enxerga o que devolve' },
      { attribute: 'INSTABILITY', value: 5, note: 'nao se reconhece direito' },
    ],
    visual: 'Os olhos dele refletem voce em vez de olharem para voce.',
  },
  {
    id: 'sangue_de_mercurio',
    name: 'Sangue de Mercurio',
    description: 'O sangue escorre devagar e reflete o teto.',
    tags: [TAGS.SANGUE, TAGS.MINERAL, TAGS.REFLEXO, TAGS.INTERNO, TAGS.CONTAGIOSO],
    grants: [
      { attribute: 'BODY', value: 10, note: 'nao coagula, mas tambem nao para' },
      { attribute: 'INSTABILITY', value: 8, note: 'nada dentro esta no lugar' },
    ],
    visual: 'Um corte antigo brilha como um espelho fino.',
  },
  {
    id: 'carne_de_vidro',
    name: 'Carne de Vidro',
    description: 'Parte do corpo virou algo transparente que ainda doi.',
    tags: [TAGS.VIDRO, TAGS.REFLEXO, TAGS.CORPO, TAGS.INTERNO],
    grants: [
      { attribute: 'BODY', value: -8, note: 'quebra com facilidade' },
      { attribute: 'ESSENCE', value: 12, note: 'a luz atravessa e fica' },
    ],
    visual: 'Da para ver o que ha dentro do braco dele, e ha luz.',
  },
  {
    id: 'segunda_sombra',
    name: 'Segunda Sombra',
    description: 'Duas sombras, e apenas uma obedece a luz.',
    tags: [TAGS.SOMBRA, TAGS.DESCONHECIDO],
    grants: [
      { attribute: 'ESSENCE', value: 10, note: 'alguem sempre acompanha' },
      { attribute: 'INSTABILITY', value: 6, note: 'a outra tem vontade propria' },
    ],
    visual: 'Ele tem uma sombra a mais, e ela chega antes.',
  },
  {
    id: 'braco_desconhecido',
    name: 'Braco Desconhecido',
    description: 'O braco funciona, responde e nao pertence a ele.',
    tags: [TAGS.CORPO, TAGS.DESCONHECIDO, TAGS.ORGANICO],
    grants: [
      { attribute: 'BODY', value: 14, note: 'nao e o braco dele' },
      { attribute: 'MIND', value: -5, note: 'e dificil pensar perto disso' },
    ],
    visual: 'Um dos bracos e claramente de outra pessoa.',
  },
  {
    id: 'corpo_mineral',
    name: 'Corpo Mineral',
    description: 'A pele endureceu em placas que crescem devagar.',
    tags: [TAGS.MINERAL, TAGS.CORPO, TAGS.PESADO],
    grants: [
      { attribute: 'BODY', value: 18, note: 'endureceu' },
      { attribute: 'LUCK', value: -4, note: 'coisas leves nao acontecem com ele' },
    ],
    visual: 'A pele tem veios de pedra.',
  },
  {
    id: 'memoria_fragmentada',
    name: 'Memoria Fragmentada',
    description: 'Lembra de coisas que aconteceram, mas nao na ordem em que aconteceram.',
    tags: [TAGS.MENTE, TAGS.MEMORIA],
    grants: [
      { attribute: 'MIND', value: -6, note: 'faltam pedacos' },
      { attribute: 'ESSENCE', value: 8, note: 'os pedacos que faltam foram para algum lugar' },
    ],
    visual: 'Ele repete uma frase que ja disse ha dois dias.',
  },
  {
    id: 'corpo_incompleto',
    name: 'Corpo Incompleto',
    description: 'Parte dele existe em outro estado e nao voltou.',
    tags: [TAGS.CORPO, TAGS.VAZIO, TAGS.DESCONHECIDO],
    grants: [
      { attribute: 'BODY', value: -12, note: 'falta materia' },
      { attribute: 'INSTABILITY', value: 14, note: 'nao esta inteiro aqui' },
    ],
    visual: 'Em certos angulos, falta um pedaco dele.',
  },
  {
    id: 'pele_que_escuta',
    name: 'Pele que Escuta',
    description: 'A pele reage a sons antes dos ouvidos.',
    tags: [TAGS.SOM, TAGS.CORPO, TAGS.ORGANICO],
    grants: [{ attribute: 'MIND', value: 12, note: 'escuta com o corpo inteiro' }],
    visual: 'A pele dos bracos se arrepia sozinha quando alguem fala baixo.',
  },
  {
    id: 'semente_interna',
    name: 'Semente Interna',
    description: 'Alguma coisa foi plantada por dentro e esta pegando.',
    tags: [TAGS.ORGANICO, TAGS.INTERNO, TAGS.VIVO, TAGS.CONTAGIOSO],
    grants: [
      { attribute: 'ESSENCE', value: 14, note: 'nao esta sozinho ali dentro' },
      { attribute: 'BODY', value: -4, note: 'divide o que come' },
    ],
    visual: 'Ha um movimento sob a pele que nao acompanha a respiracao.',
  },
];
