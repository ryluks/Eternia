/** Mutacoes: alteracoes fisicas ou existenciais (sec. 6). */

import type { MutationDef } from '../model/types.ts';
import { TAGS } from './tags.ts';

export const MUTATIONS: MutationDef[] = [
  {
    id: 'olhos_espelhados',
    name: 'Olhos Espelhados',
    description: 'Os olhos devolvem a imagem de quem olha, e não a de quem vê.',
    tags: [TAGS.REFLEXO, TAGS.OLHO, TAGS.CORPO],
    grants: [
      { attribute: 'MIND', value: 8, note: 'enxerga o que devolve' },
      { attribute: 'INSTABILITY', value: 5, note: 'não se reconhece direito' },
    ],
    visual: 'Os olhos dele refletem você em vez de olharem para você.',
  },
  {
    id: 'sangue_de_mercurio',
    name: 'Sangue de Mercúrio',
    description: 'O sangue escorre devagar e reflete o teto.',
    tags: [TAGS.SANGUE, TAGS.MINERAL, TAGS.REFLEXO, TAGS.INTERNO, TAGS.CONTAGIOSO],
    grants: [
      { attribute: 'BODY', value: 10, note: 'não coagula, mas também não para' },
      { attribute: 'INSTABILITY', value: 8, note: 'nada dentro está no lugar' },
    ],
    visual: 'Um corte antigo brilha como um espelho fino.',
  },
  {
    id: 'carne_de_vidro',
    name: 'Carne de Vidro',
    description: 'Parte do corpo virou algo transparente que ainda dói.',
    tags: [TAGS.VIDRO, TAGS.REFLEXO, TAGS.CORPO, TAGS.INTERNO],
    grants: [
      { attribute: 'BODY', value: -8, note: 'quebra com facilidade' },
      { attribute: 'ESSENCE', value: 12, note: 'a luz atravessa e fica' },
    ],
    visual: 'Dá para ver o que há dentro do braço dele, e há luz.',
  },
  {
    id: 'segunda_sombra',
    name: 'Segunda Sombra',
    description: 'Duas sombras, e apenas uma obedece à luz.',
    tags: [TAGS.SOMBRA, TAGS.DESCONHECIDO],
    grants: [
      { attribute: 'ESSENCE', value: 10, note: 'alguém sempre acompanha' },
      { attribute: 'INSTABILITY', value: 6, note: 'a outra tem vontade própria' },
    ],
    visual: 'Ele tem uma sombra a mais, e ela chega antes.',
  },
  {
    id: 'braco_desconhecido',
    name: 'Braço Desconhecido',
    description: 'O braço funciona, responde e não pertence a ele.',
    tags: [TAGS.CORPO, TAGS.DESCONHECIDO, TAGS.ORGANICO],
    grants: [
      { attribute: 'BODY', value: 14, note: 'não é o braço dele' },
      { attribute: 'MIND', value: -5, note: 'é difícil pensar perto disso' },
    ],
    visual: 'Um dos braços é claramente de outra pessoa.',
  },
  {
    id: 'corpo_mineral',
    name: 'Corpo Mineral',
    description: 'A pele endureceu em placas que crescem devagar.',
    tags: [TAGS.MINERAL, TAGS.CORPO, TAGS.PESADO],
    grants: [
      { attribute: 'BODY', value: 18, note: 'endureceu' },
      { attribute: 'LUCK', value: -4, note: 'coisas leves não acontecem com ele' },
    ],
    visual: 'A pele tem veios de pedra.',
  },
  {
    id: 'memoria_fragmentada',
    name: 'Memória Fragmentada',
    description: 'Lembra de coisas que aconteceram, mas não na ordem em que aconteceram.',
    tags: [TAGS.MENTE, TAGS.MEMORIA],
    grants: [
      { attribute: 'MIND', value: -6, note: 'faltam pedaços' },
      { attribute: 'ESSENCE', value: 8, note: 'os pedaços que faltam foram para algum lugar' },
    ],
    visual: 'Ele repete uma frase que já disse há dois dias.',
  },
  {
    id: 'corpo_incompleto',
    name: 'Corpo Incompleto',
    description: 'Parte dele existe em outro estado e não voltou.',
    tags: [TAGS.CORPO, TAGS.VAZIO, TAGS.DESCONHECIDO],
    grants: [
      { attribute: 'BODY', value: -12, note: 'falta matéria' },
      { attribute: 'INSTABILITY', value: 14, note: 'não está inteiro aqui' },
    ],
    visual: 'Em certos ângulos, falta um pedaço dele.',
  },
  {
    id: 'pele_que_escuta',
    name: 'Pele que Escuta',
    description: 'A pele reage a sons antes dos ouvidos.',
    tags: [TAGS.SOM, TAGS.CORPO, TAGS.ORGANICO],
    grants: [{ attribute: 'MIND', value: 12, note: 'escuta com o corpo inteiro' }],
    visual: 'A pele dos braços se arrepia sozinha quando alguém fala baixo.',
  },
  {
    id: 'semente_interna',
    name: 'Semente Interna',
    description: 'Alguma coisa foi plantada por dentro e está pegando.',
    tags: [TAGS.ORGANICO, TAGS.INTERNO, TAGS.VIVO, TAGS.CONTAGIOSO],
    grants: [
      { attribute: 'ESSENCE', value: 14, note: 'não está sozinho ali dentro' },
      { attribute: 'BODY', value: -4, note: 'divide o que come' },
    ],
    visual: 'Há um movimento sob a pele que não acompanha a respiração.',
  },
];
