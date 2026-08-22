/**
 * Reacoes (sec. 9).
 *
 *   CONDICOES + ELEMENTOS PRESENTES + ATRIBUTOS + CONTEXTO = REACAO
 *
 * Nenhuma reacao aqui cita um item especifico quando pode citar uma tag: e a
 * generalidade que faz conteudo futuro reagir com conteudo antigo sem que
 * ninguem escreva a combinacao a mao.
 *
 * A 'clue' e o que o jogador ve. Os efeitos ele deduz.
 */

import type { ReactionDef } from '../model/types.ts';
import { TAGS } from './tags.ts';

export const REACTIONS: ReactionDef[] = [
  {
    id: 'contaminacao_lenta',
    name: 'Contaminação Lenta',
    on: ['TICK'],
    cooldownDays: 4,
    // Fase 2 da progressao (sec. 23): quem carrega coisa anomala vira, aos
    // poucos, uma coisa anomala. Nao ha escolha de classe - ha exposicao.
    conditions: [
      { kind: 'any', of: [
        { kind: 'tag', tag: TAGS.DESCONHECIDO },
        { kind: 'tag', tag: TAGS.REFLEXO },
        { kind: 'tag', tag: TAGS.VIVO },
        { kind: 'tag', tag: TAGS.TEMPO },
        { kind: 'tag', tag: TAGS.ECLIPSE },
        { kind: 'tag', tag: TAGS.TRANSMISSAO },
      ] },
      { kind: 'dayCount', op: '>', value: 2 },
    ],
    clue: [
      'O que você carrega está mudando o que você sente antes de mudar você.',
      'Você acordou sabendo de onde vinha um som que ainda não tinha acontecido.',
      'Alguma coisa sua respondeu antes de você decidir responder.',
      'A cidade ficou um pouco mais legível hoje, e isso não é boa notícia.',
    ],
    effects: [
      { kind: 'attrBase', attribute: 'ESSENCE', delta: 6 },
      { kind: 'attrBase', attribute: 'INSTABILITY', delta: 3 },
    ],
  },
  {
    id: 'costume_da_cidade',
    name: 'Costume da Cidade',
    on: ['TICK'],
    cooldownDays: 3,
    conditions: [{ kind: 'counter', id: 'explorations', op: '>=', value: 4 }],
    clue: [
      'Você começou a ler a Cidade Cinzenta antes de entrar nela.',
      'Você sabia qual rua estaria fechada hoje, e estava.',
      'Os prédios começaram a se repetir de um jeito que faz sentido.',
    ],
    effects: [{ kind: 'attrBase', attribute: 'MIND', delta: 3 }],
  },
  {
    id: 'treino_involuntario',
    name: 'Treino Involuntario',
    on: ['TICK'],
    cooldownDays: 4,
    conditions: [{ kind: 'counter', id: 'explorations', op: '>=', value: 6 }],
    clue: [
      'Subir escada quebrada todo dia fez alguma coisa com as suas pernas.',
      'Você carregou tudo de uma vez e nem percebeu o peso.',
      'A distância que cansava na semana passada não cansa mais.',
    ],
    effects: [
      { kind: 'attrModifier', attribute: 'BODY', value: 4, source: 'TRAINING', sourceId: 'treino_involuntario', note: 'de tanto andar pela cidade' },
    ],
  },
  {
    id: 'carne_de_vidro',
    name: 'Carne de Vidro',
    on: ['DAMAGE', 'EXPLORE'],
    priority: 10,
    once: true,
    conditions: [
      { kind: 'tag', tag: TAGS.REFLEXO },
      { kind: 'tag', tag: TAGS.INTERNO },
      { kind: 'attr', attribute: 'INSTABILITY', op: '>', value: 60 },
      { kind: 'damageType', value: TAGS.CALOR },
      // Caminhos que se excluem: quem virou pedra nao vira vidro.
      { kind: 'mutation', id: 'corpo_mineral', absent: true },
    ],
    clue: 'A queimadura não ficou vermelha. Ficou transparente.',
    effects: [{ kind: 'addMutation', id: 'carne_de_vidro' }],
    revealsKnowledge: 'reflexo_e_interno',
  },
  {
    id: 'eco_do_reflexo',
    name: 'Eco do Reflexo',
    on: ['TICK'],
    cooldownDays: 5,
    conditions: [
      { kind: 'tag', tag: TAGS.REFLEXO, min: 2 },
      { kind: 'attr', attribute: 'INSTABILITY', op: '>', value: 40 },
    ],
    clue: 'Duas coisas suas refletiram a mesma imagem, e nenhuma delas era você.',
    effects: [
      { kind: 'attrBase', attribute: 'INSTABILITY', delta: 3 },
      { kind: 'ledger', valence: 'STRANGE', inDays: 3, weight: 0.4, reason: 'eco do reflexo' },
    ],
  },
  {
    id: 'corpo_que_endurece',
    name: 'Corpo que Endurece',
    on: ['ATTRIBUTE_CHANGED', 'TICK'],
    once: true,
    // Pilar 2: nao importa o valor do Corpo, importa de onde ele veio.
    conditions: [
      { kind: 'attrOrigin', attribute: 'BODY', source: 'MUTATION', op: '>', value: 0.3 },
      { kind: 'attr', attribute: 'BODY', op: '>', value: 55 },
      { kind: 'mutation', id: 'carne_de_vidro', absent: true },
    ],
    clue: 'A pele endureceu nos lugares que já tinham mudado antes.',
    effects: [{ kind: 'addMutation', id: 'corpo_mineral' }],
  },
  {
    id: 'corpo_emprestado',
    name: 'Corpo Emprestado',
    on: ['ATTRIBUTE_CHANGED', 'TICK'],
    once: true,
    conditions: [
      { kind: 'attrOrigin', attribute: 'BODY', source: 'RELIC', op: '>', value: 0.35 },
      { kind: 'tag', tag: TAGS.INTERNO },
    ],
    clue: 'Você percebeu que a força que vem usando não é sua. Está emprestada de alguma coisa.',
    effects: [
      { kind: 'addKnowledge', id: 'peso_da_pedra' },
      { kind: 'attrBase', attribute: 'INSTABILITY', delta: 4 },
    ],
  },
  {
    id: 'atencao_indesejada',
    name: 'Atenção Indesejada',
    on: ['EXPLORE', 'TICK'],
    cooldownDays: 6,
    conditions: [
      { kind: 'attr', attribute: 'ESSENCE', op: '>', value: 70 },
      { kind: 'tag', tag: TAGS.VIVO },
    ],
    clue: 'O que você carrega vivo ficou quieto de um jeito diferente. Alguma coisa notou você.',
    effects: [{ kind: 'addMark', id: 'foi_observado' }],
  },
  {
    id: 'sombra_que_sobra',
    name: 'Sombra que Sobra',
    on: ['TICK', 'EXPLORE'],
    once: true,
    conditions: [
      { kind: 'mark', id: 'perdeu_uma_sombra' },
      { kind: 'timeOfDay', value: 'NIGHT' },
    ],
    clue: 'A sombra que voltou não é a mesma que foi.',
    effects: [{ kind: 'addMutation', id: 'segunda_sombra' }],
  },
  {
    id: 'germina_por_dentro',
    name: 'Germina por Dentro',
    on: ['TICK'],
    once: true,
    conditions: [
      { kind: 'item', typeId: 'semente_silenciosa', state: 'germinando' },
      { kind: 'attr', attribute: 'ESSENCE', op: '>', value: 50 },
    ],
    clue: 'A semente aberta está mais leve. Alguma coisa saiu dela e não caiu no chão.',
    effects: [{ kind: 'addMutation', id: 'semente_interna' }],
  },
  {
    id: 'olho_reconhece_olho',
    name: 'Olho Reconhece Olho',
    on: ['TICK', 'ITEM_USED'],
    once: true,
    conditions: [
      { kind: 'tag', tag: TAGS.OLHO, min: 2 },
      { kind: 'attr', attribute: 'MIND', op: '>', value: 60 },
    ],
    clue: 'Os olhos que você carrega olharam todos para o mesmo canto do quarto.',
    effects: [{ kind: 'addMutation', id: 'olhos_espelhados' }],
    revealsKnowledge: 'reflexo_e_interno',
  },
  {
    id: 'sorte_espelhada_nasce',
    name: 'Sorte Espelhada',
    on: ['ATTRIBUTE_CHANGED', 'TICK'],
    once: true,
    conditions: [
      { kind: 'mutation', id: 'olhos_espelhados' },
      { kind: 'attr', attribute: 'INSTABILITY', op: '>', value: 50 },
      { kind: 'luckPattern', id: 'EMPTY', absent: true },
    ],
    clue: 'O que aconteceu ontem aconteceu de novo hoje, parecido demais para ser coincidência.',
    effects: [{ kind: 'addLuckPattern', id: 'MIRRORED', sourceId: 'sorte_espelhada_nasce' }],
  },
  {
    id: 'divida_de_destino',
    name: 'Dívida de Destino',
    on: ['TICK'],
    once: true,
    conditions: [
      { kind: 'attr', attribute: 'LUCK', op: '>', value: 35 },
      { kind: 'any', of: [{ kind: 'pact', id: 'pacto_do_relojoeiro' }, { kind: 'pact', id: 'pacto_do_mercado_cinzento' }] },
    ],
    clue: 'Tudo tem dado certo. Alguém está anotando.',
    effects: [{ kind: 'addLuckPattern', id: 'FATE_DEBT', sourceId: 'divida_de_destino' }],
  },
  {
    id: 'sorte_vazia_se_instala',
    name: 'Sorte Vazia',
    on: ['TICK'],
    once: true,
    conditions: [
      { kind: 'tag', tag: TAGS.SILENCIO, min: 2 },
      { kind: 'attr', attribute: 'INSTABILITY', op: '>', value: 55 },
      { kind: 'luckPattern', id: 'CHAOTIC', absent: true },
    ],
    clue: 'Faz dias que nada acontece com você. Nem o ruim.',
    effects: [{ kind: 'addLuckPattern', id: 'EMPTY', sourceId: 'sorte_vazia_se_instala' }],
  },
  {
    id: 'sorte_ascendente_nasce',
    name: 'Sorte Ascendente',
    on: ['DEATH', 'ATTRIBUTE_CHANGED'],
    once: true,
    conditions: [
      { kind: 'counter', id: 'deaths', op: '>=', value: 1 },
      { kind: 'attr', attribute: 'BODY', op: '<', value: 30 },
    ],
    clue: 'Quanto pior fica, mais as coisas parecem se ajeitar no último instante.',
    effects: [{ kind: 'addLuckPattern', id: 'ASCENDING', sourceId: 'sorte_ascendente_nasce' }],
  },
  {
    id: 'sorte_caotica_nasce',
    name: 'Sorte Caótica',
    on: ['TICK', 'ATTRIBUTE_CHANGED'],
    once: true,
    conditions: [
      { kind: 'attr', attribute: 'INSTABILITY', op: '>', value: 75 },
      { kind: 'attr', attribute: 'LUCK', op: '!=', value: 0 },
      { kind: 'luckPattern', id: 'EMPTY', absent: true },
    ],
    clue: 'Nada acontece pela metade com você ultimamente.',
    effects: [{ kind: 'addLuckPattern', id: 'CHAOTIC', sourceId: 'sorte_caotica_nasce' }],
  },
  {
    id: 'mercurio_no_frio',
    name: 'Mercúrio no Frio',
    on: ['TICK'],
    cooldownDays: 4,
    conditions: [
      { kind: 'mutation', id: 'sangue_de_mercurio' },
      { kind: 'any', of: [{ kind: 'weather', value: 'ASH' }, { kind: 'weather', value: 'LONG_NIGHT' }] },
    ],
    clue: [
      'O sangue endureceu nas mãos e demorou a voltar a andar.',
      'Você viu o próprio reflexo dentro de um corte, e ele estava parado.',
      'O frio fez o que corre por dentro andar mais devagar que você.',
    ],
    effects: [
      { kind: 'attrModifier', attribute: 'BODY', value: -4, source: 'MUTATION', sourceId: 'sangue_de_mercurio', note: 'o frio endurece o que corre dentro', durationDays: 3 },
    ],
  },
  {
    id: 'vidro_canta',
    name: 'Vidro Canta',
    on: ['TICK', 'ITEM_USED'],
    once: true,
    conditions: [
      { kind: 'tag', tag: TAGS.VIDRO, min: 2 },
      { kind: 'tag', tag: TAGS.SOM },
    ],
    clue: 'Tudo que você carrega de vidro tocou junto, uma nota só.',
    effects: [
      { kind: 'addKnowledge', id: 'sala_19_ninguem' },
      { kind: 'attrBase', attribute: 'ESSENCE', delta: 5 },
    ],
  },
  {
    id: 'peso_reconhece_peso',
    name: 'Peso Reconhece Peso',
    on: ['TICK'],
    cooldownDays: 7,
    conditions: [
      { kind: 'tag', tag: TAGS.PESADO, min: 2 },
      { kind: 'attr', attribute: 'BODY', op: '>', value: 50 },
    ],
    clue: 'As coisas pesadas que você carrega ficaram mais fáceis de carregar juntas do que separadas.',
    effects: [
      { kind: 'attrModifier', attribute: 'BODY', value: 5, source: 'TRAINING', sourceId: 'peso_reconhece_peso', note: 'aprendeu a distribuir o peso' },
    ],
  },
  {
    id: 'transmissao_reconhecida',
    name: 'Transmissão Reconhecida',
    on: ['TICK', 'ITEM_USED'],
    cooldownDays: 8,
    conditions: [
      { kind: 'tag', tag: TAGS.TRANSMISSAO },
      { kind: 'timeOfDay', value: 'NIGHT' },
      { kind: 'attr', attribute: 'MIND', op: '>', value: 45 },
    ],
    clue: 'A voz no chiado repetiu uma frase que você disse ontem, sozinho.',
    effects: [{ kind: 'addKnowledge', id: 'radio_transmite' }],
  },
  {
    id: 'morte_deixa_marca',
    name: 'Morte Deixa Marca',
    on: ['DEATH'],
    conditions: [{ kind: 'counter', id: 'deaths', op: '>=', value: 1 }],
    cooldownDays: 1,
    clue: [
      'Você voltou. Alguma coisa ficou anotada como pendente.',
      'Você voltou, e a conta continua aberta em algum lugar.',
      'Voltar não apagou o que aconteceu. Só adiou.',
    ],
    effects: [{ kind: 'addMark', id: 'morreu_antes_da_hora' }],
  },
  {
    id: 'protegido_pela_chave',
    name: 'Protegido pela Chave',
    on: ['DEATH'],
    conditions: [{ kind: 'rule', id: 'nao_pode_morrer' }],
    priority: 20,
    cooldownDays: 1,
    clue: [
      'A chave esquentou no bolso e o que ia acontecer aconteceu com outra coisa.',
      'A chave escolheu o que perder no seu lugar.',
    ],
    effects: [
      { kind: 'loseRandomItem' },
      { kind: 'attrBase', attribute: 'INSTABILITY', delta: 6 },
    ],
  },
  {
    id: 'nao_dorme_mais',
    name: 'Não Dorme Mais',
    on: ['TICK'],
    once: true,
    conditions: [
      { kind: 'attr', attribute: 'MIND', op: '>', value: 70 },
      { kind: 'attr', attribute: 'INSTABILITY', op: '>', value: 35 },
      { kind: 'dayCount', op: '>', value: 4 },
    ],
    clue: 'Faz noites que você não fecha os olhos, e não está cansado. Isso deveria assustar mais.',
    effects: [{ kind: 'addMark', id: 'nunca_dormiu' }],
  },
  {
    id: 'esquecido_muda',
    name: 'O que foi Esquecido Muda',
    on: ['TICK'],
    cooldownDays: 6,
    conditions: [{ kind: 'item', tag: TAGS.ABANDONADO }],
    clue: 'Uma coisa que você tinha largado voltou para o bolso com outra cara.',
    effects: [{ kind: 'addKnowledge', id: 'itens_esquecidos' }],
  },
  {
    id: 'incompleto_atravessa',
    name: 'Incompleto Atravessa',
    on: ['ATTRIBUTE_CHANGED', 'EXPLORE'],
    once: true,
    conditions: [
      { kind: 'mutation', id: 'corpo_incompleto' },
      { kind: 'attr', attribute: 'INSTABILITY', op: '>', value: 70 },
    ],
    clue: 'Você passou por um lugar onde não cabia. E coube.',
    effects: [
      { kind: 'addRule', id: 'partially_present', sourceId: 'incompleto_atravessa' },
      { kind: 'addKnowledge', id: 'porta_que_nao_existia' },
    ],
  },
];
