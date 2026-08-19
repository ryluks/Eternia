/**
 * Eventos da Cidade Cinzenta (sec. 13/14).
 *
 * O que muda de um jogador para outro nao e o sorteio: e quais desfechos
 * chegam a ser possiveis. As janelas de Sorte ('luckWindow') sao o coracao
 * disso - ha desfechos que so existem para quem esta com Sorte negativa, e
 * desfechos comuns que somem para quem carrega Sorte Vazia.
 */

import type { EventDef } from '../model/types.ts';
import { TAGS } from './tags.ts';

const REGION = 'cidade_cinzenta';

export const EVENTS: EventDef[] = [
  {
    id: 'ruas_vazias',
    name: 'Ruas Vazias',
    regionId: REGION,
    weight: 4,
    intro: 'As ruas estao como sempre: abertas, cinzentas, sem ninguem.',
    outcomes: [
      {
        id: 'nada',
        valence: 'NEUTRAL',
        weight: 4,
        commonplace: true,
        text: 'Voce andou o dia inteiro e nao aconteceu nada.',
        effects: [{ kind: 'counter', id: 'resources', delta: 1 }],
      },
      {
        id: 'moeda_no_chao',
        valence: 'BOON',
        weight: 2,
        text: 'Uma moeda no meio-fio, virada para cima.',
        effects: [{ kind: 'grantItem', typeId: 'moeda_de_dois_destinos' }],
      },
      {
        id: 'rua_repetida',
        valence: 'STRANGE',
        weight: 1.5,
        luckWindow: { max: 15 },
        text: 'Voce passou pela mesma esquina tres vezes andando reto.',
        effects: [
          { kind: 'attrBase', attribute: 'INSTABILITY', delta: 4 },
          { kind: 'timeline', text: 'A mesma esquina, tres vezes.' },
        ],
      },
    ],
  },

  {
    id: 'predio_abandonado',
    name: 'Predio Abandonado',
    regionId: REGION,
    weight: 3,
    intro: 'A porta do predio esta aberta, e a escada continua depois do ultimo andar.',
    outcomes: [
      {
        id: 'apartamento_vazio',
        valence: 'NEUTRAL',
        weight: 3,
        commonplace: true,
        text: 'Um apartamento vazio, com moveis no lugar e nenhuma poeira.',
        effects: [{ kind: 'counter', id: 'resources', delta: 2 }],
      },
      {
        id: 'lanterna',
        valence: 'BOON',
        weight: 2,
        text: 'Uma lanterna sobre a pia, sem pilha, apontada para a porta.',
        effects: [{ kind: 'grantItem', typeId: 'lanterna_vazia' }],
      },
      {
        id: 'andar_a_mais',
        valence: 'STRANGE',
        weight: 1.2,
        luckWindow: { min: -100, max: 0 },
        text: 'Voce subiu um andar que nao existe visto de fora.',
        effects: [
          { kind: 'grantItem', typeId: 'chave_sem_porta' },
          { kind: 'attrBase', attribute: 'INSTABILITY', delta: 6 },
        ],
      },
      {
        id: 'escada_cede',
        valence: 'BANE',
        weight: 1,
        text: 'O degrau cedeu e voce caiu meio andar.',
        effects: [{ kind: 'damage', damageType: TAGS.PESADO, amount: 8 }],
      },
    ],
  },

  {
    id: 'estacao_silenciosa',
    name: 'Estacao Silenciosa',
    regionId: REGION,
    weight: 3,
    intro: 'A estacao anuncia trens que nao chegam. O painel esta certo sobre os horarios.',
    outcomes: [
      {
        id: 'espera',
        valence: 'NEUTRAL',
        weight: 3,
        commonplace: true,
        text: 'Voce esperou o trem junto com mais ninguem.',
        effects: [{ kind: 'attrBase', attribute: 'MIND', delta: 1 }],
      },
      {
        id: 'relogio',
        valence: 'BOON',
        weight: 2,
        text: 'Debaixo do banco, um relogio sem ponteiros, ainda funcionando.',
        effects: [{ kind: 'grantItem', typeId: 'relogio_sem_ponteiros' }],
      },
      {
        id: 'algo_embaixo',
        valence: 'STRANGE',
        weight: 1.5,
        conditions: [{ kind: 'attr', attribute: 'ESSENCE', op: '>', value: 25 }],
        text: 'Alguma coisa se mexeu sob a plataforma e ficou parada quando voce olhou.',
        effects: [{ kind: 'offerPact', id: 'pacto_da_coisa_sob_a_estacao' }],
      },
    ],
  },

  {
    id: 'becos',
    name: 'Becos',
    regionId: REGION,
    weight: 3,
    intro: 'Os becos mudam de comprimento dependendo da hora.',
    outcomes: [
      {
        id: 'atalho',
        valence: 'BOON',
        weight: 2,
        commonplace: true,
        text: 'O beco cortou caminho e te deixou perto de onde voce queria estar.',
        effects: [{ kind: 'counter', id: 'resources', delta: 1 }],
      },
      {
        id: 'fio',
        valence: 'BOON',
        weight: 1.5,
        text: 'Um fio vermelho atravessa o beco na altura do peito.',
        effects: [{ kind: 'grantItem', typeId: 'fio_vermelho' }],
      },
      {
        id: 'perdeu_sombra',
        valence: 'STRANGE',
        weight: 1,
        luckWindow: { max: 10 },
        conditions: [{ kind: 'timeOfDay', value: 'DUSK' }],
        text: 'Voce saiu do beco e a sua sombra ficou.',
        effects: [{ kind: 'addMark', id: 'perdeu_uma_sombra' }],
      },
      {
        id: 'alguem_atras',
        valence: 'BANE',
        weight: 1.2,
        text: 'Alguem andou atras de voce ate o fim do beco e nao saiu do outro lado.',
        effects: [{ kind: 'attrBase', attribute: 'INSTABILITY', delta: 5 }],
      },
    ],
  },

  {
    id: 'mercado_cinzento',
    name: 'Mercado Cinzento',
    regionId: REGION,
    weight: 2.5,
    intro: 'O Mercado abre em uma garagem diferente a cada semana. Hoje ele abriu.',
    outcomes: [
      {
        id: 'troca_justa',
        valence: 'NEUTRAL',
        weight: 3,
        commonplace: true,
        text: 'Voce trocou o que tinha por fragmentos.',
        effects: [{ kind: 'counter', id: 'fragments', delta: 2 }],
      },
      {
        id: 'conta_aberta',
        valence: 'BOON',
        weight: 1.5,
        text: 'O vendedor ofereceu levar agora e acertar depois.',
        effects: [{ kind: 'offerPact', id: 'pacto_do_mercado_cinzento' }],
      },
      {
        id: 'mercado_fecha',
        valence: 'BANE',
        weight: 1.2,
        luckWindow: { max: -5 },
        text: 'O Mercado fechou a porta quando viu voce chegando.',
        effects: [
          { kind: 'addMark', id: 'recusado_pelo_mercado' },
          { kind: 'addKnowledge', id: 'mercado_fecha' },
        ],
      },
      {
        id: 'caixa',
        valence: 'STRANGE',
        weight: 1,
        text: 'Alguem deixou uma caixa no balcao dizendo que era sua.',
        effects: [{ kind: 'grantItem', typeId: 'caixa_dentro_de_outra_caixa' }],
      },
    ],
  },

  {
    id: 'tuneis',
    name: 'Tuneis',
    regionId: REGION,
    weight: 2.5,
    intro: 'Os tuneis embaixo da estacao continuam por mais tempo do que a cidade tem.',
    outcomes: [
      {
        id: 'silencio',
        valence: 'NEUTRAL',
        weight: 2.5,
        commonplace: true,
        text: 'La embaixo, nenhum som seu chega de volta.',
        effects: [{ kind: 'attrBase', attribute: 'MIND', delta: 2 }],
      },
      {
        id: 'osso',
        valence: 'BOON',
        weight: 2,
        text: 'Um osso limpo, apoiado na parede como se tivesse sido colocado ali.',
        effects: [{ kind: 'grantItem', typeId: 'osso_que_nao_pertence' }],
      },
      {
        id: 'sino',
        valence: 'BOON',
        weight: 1.5,
        text: 'Um sino de vidro pendurado no meio do tunel, tocando sem badalo.',
        effects: [{ kind: 'grantItem', typeId: 'sino_de_vidro' }],
      },
      {
        id: 'desaba',
        valence: 'BANE',
        weight: 1.2,
        text: 'Parte do teto desceu junto com voce.',
        effects: [{ kind: 'damage', damageType: TAGS.PESADO, amount: 12 }],
      },
    ],
  },

  {
    id: 'porta_sem_predio',
    name: 'Porta sem Predio',
    regionId: REGION,
    weight: 1.5,
    // Nao e o improvavel positivo: e o improvavel que so existe para quem esta
    // com a Sorte muito baixa (sec. 4).
    conditions: [
      { kind: 'any', of: [
        { kind: 'attr', attribute: 'LUCK', op: '<', value: -20 },
        { kind: 'attr', attribute: 'INSTABILITY', op: '>', value: 65 },
      ] },
    ],
    intro: 'No meio do terreno vazio ha uma porta em pe, fechada, sem parede nenhuma.',
    outcomes: [
      {
        id: 'nao_abre',
        valence: 'NEUTRAL',
        weight: 2,
        text: 'A porta esta trancada, e do outro lado tambem e o terreno.',
        effects: [{ kind: 'addKnowledge', id: 'porta_que_nao_existia' }],
      },
      {
        id: 'atravessa',
        valence: 'STRANGE',
        weight: 2,
        luckWindow: { max: -25 },
        text: 'Voce atravessou e saiu em uma rua parecida, com a numeracao invertida.',
        effects: [
          { kind: 'addMark', id: 'atravessou_a_porta_errada' },
          { kind: 'attrBase', attribute: 'INSTABILITY', delta: 10 },
        ],
      },
      {
        id: 'chave',
        valence: 'BOON',
        weight: 1.5,
        luckWindow: { min: -60 },
        text: 'Havia uma chave na fechadura, do lado de fora.',
        effects: [{ kind: 'grantItem', typeId: 'chave_que_nao_deve_ser_usada' }],
      },
    ],
  },

  {
    id: 'neblina_com_forma',
    name: 'Neblina com Forma',
    regionId: REGION,
    weight: 2,
    conditions: [{ kind: 'weather', value: 'FOG' }],
    intro: 'A neblina hoje tem cantos.',
    outcomes: [
      {
        id: 'passagem',
        valence: 'BOON',
        weight: 2,
        conditions: [{ kind: 'attr', attribute: 'MIND', op: '>', value: 50 }],
        text: 'Entre dois muros havia uma passagem que so aparece com a neblina cheia.',
        effects: [
          { kind: 'grantItem', typeId: 'espelho_que_nao_reflete' },
          { kind: 'attrBase', attribute: 'MIND', delta: 2 },
        ],
      },
      {
        id: 'perdido',
        valence: 'BANE',
        weight: 2,
        commonplace: true,
        text: 'Voce andou em circulos ate a neblina abrir.',
        effects: [{ kind: 'attrBase', attribute: 'BODY', delta: -3 }],
      },
      {
        id: 'alguem_na_neblina',
        valence: 'STRANGE',
        weight: 1.5,
        text: 'Uma silhueta parou na sua frente e imitou a sua respiracao.',
        effects: [{ kind: 'addMark', id: 'foi_observado' }],
      },
    ],
  },

  {
    id: 'poco_branco',
    name: 'Poco Branco',
    regionId: REGION,
    weight: 1.2,
    conditions: [{ kind: 'attr', attribute: 'ESSENCE', op: '>', value: 20 }],
    intro: 'No patio interno ha um poco que devolve luz em vez de escuro.',
    outcomes: [
      {
        id: 'olha',
        valence: 'NEUTRAL',
        weight: 2,
        commonplace: true,
        text: 'Voce olhou o suficiente para nao querer olhar mais.',
        effects: [{ kind: 'addKnowledge', id: 'poco_branco_desce' }],
      },
      {
        id: 'desce',
        valence: 'BOON',
        weight: 1.5,
        conditions: [{ kind: 'attr', attribute: 'BODY', op: '>', value: 45 }],
        text: 'Voce desceu ate onde a luz vinha e voltou.',
        effects: [
          { kind: 'addMark', id: 'sobreviveu_ao_poco_branco' },
          { kind: 'offerPact', id: 'pacto_do_poco' },
        ],
      },
      {
        id: 'queima',
        valence: 'BANE',
        weight: 1.5,
        text: 'A luz do poco marcou a sua pele em circulo.',
        effects: [
          { kind: 'addMark', id: 'cicatriz_solar' },
          { kind: 'damage', damageType: TAGS.CALOR, amount: 6 },
        ],
      },
      {
        id: 'fragmento',
        valence: 'STRANGE',
        weight: 1,
        luckWindow: { min: 20 },
        text: 'Uma sombra desprendeu da borda do poco e ficou na sua mao.',
        effects: [{ kind: 'grantItem', typeId: 'fragmento_de_eclipse' }],
      },
    ],
  },

  {
    id: 'sala_19',
    name: 'Sala 19',
    regionId: REGION,
    weight: 1.5,
    intro: 'No terceiro andar ha uma porta com o numero 19. O predio tem dois andares.',
    outcomes: [
      {
        id: 'silencio_responde',
        valence: 'STRANGE',
        weight: 2,
        conditions: [{ kind: 'tag', tag: TAGS.SILENCIO }],
        text: 'Voce ficou em silencio e a sala respondeu com outro silencio, mais fundo.',
        effects: [{ kind: 'addKnowledge', id: 'sala_19_silencio' }],
      },
      {
        id: 'medo_responde',
        valence: 'BANE',
        weight: 2,
        text: 'Voce sentiu medo antes de entrar, e a sala abriu.',
        effects: [
          { kind: 'addKnowledge', id: 'sala_19_medo' },
          { kind: 'attrBase', attribute: 'INSTABILITY', delta: 6 },
        ],
      },
      {
        id: 'livro',
        valence: 'BOON',
        weight: 1.5,
        text: 'Dentro havia um livro de paginas em branco, com a lombada gasta.',
        effects: [{ kind: 'grantItem', typeId: 'livro_sem_texto' }],
      },
    ],
  },

  {
    id: 'vitrine_quebrada',
    name: 'Vitrine Quebrada',
    regionId: REGION,
    weight: 2,
    intro: 'A vitrine da loja de ferragens amanheceu quebrada de dentro para fora.',
    outcomes: [
      {
        id: 'caco',
        valence: 'NEUTRAL',
        weight: 3,
        commonplace: true,
        text: 'Voce juntou cacos uteis.',
        effects: [{ kind: 'counter', id: 'resources', delta: 2 }],
      },
      {
        id: 'pedra',
        valence: 'BOON',
        weight: 2,
        text: 'Entre os cacos, uma pedra lisa que parecia deslocada.',
        effects: [{ kind: 'grantItem', typeId: 'pedra_que_fica_mais_pesada' }],
      },
      {
        id: 'reflexo_errado',
        valence: 'STRANGE',
        weight: 1.5,
        conditions: [{ kind: 'tag', tag: TAGS.REFLEXO }],
        text: 'Em um dos cacos, o seu reflexo demorou a acompanhar.',
        effects: [
          { kind: 'attrBase', attribute: 'INSTABILITY', delta: 5 },
          { kind: 'addKnowledge', id: 'reflexo_e_interno' },
        ],
      },
    ],
  },

  {
    id: 'transmissao_noturna',
    name: 'Transmissao Noturna',
    regionId: REGION,
    weight: 1.8,
    conditions: [{ kind: 'timeOfDay', value: 'NIGHT' }],
    intro: 'A noite, os postes chiam.',
    outcomes: [
      {
        id: 'radio',
        valence: 'BOON',
        weight: 2,
        conditions: [{ kind: 'item', typeId: 'radio_perdido', absent: true }],
        text: 'O chiado vinha de um radio deixado em cima de um carro.',
        effects: [{ kind: 'grantItem', typeId: 'radio_perdido' }],
      },
      {
        id: 'voz',
        valence: 'STRANGE',
        weight: 2,
        conditions: [{ kind: 'tag', tag: TAGS.TRANSMISSAO }],
        text: 'A voz no radio parou de chiar e chamou voce pelo nome.',
        effects: [{ kind: 'addMark', id: 'escutou_a_segunda_voz' }],
      },
      {
        id: 'nada_na_noite',
        valence: 'NEUTRAL',
        weight: 2,
        commonplace: true,
        text: 'Os postes chiaram a noite toda e nao disseram nada.',
        effects: [],
      },
    ],
  },

  {
    id: 'o_que_ficou_para_tras',
    name: 'O que Ficou para Tras',
    regionId: REGION,
    weight: 1.8,
    intro: 'Alguem deixou coisas empilhadas em um canto, arrumadas demais para terem sido esquecidas.',
    outcomes: [
      {
        id: 'mascara',
        valence: 'BOON',
        weight: 2,
        text: 'Uma mascara pela metade, ainda com a marca dos dedos de quem parou de fazer.',
        effects: [{ kind: 'grantItem', typeId: 'mascara_inacabada' }],
      },
      {
        id: 'frasco',
        valence: 'BOON',
        weight: 2,
        text: 'Um frasco lacrado com agua velha dentro.',
        effects: [{ kind: 'grantItem', typeId: 'frasco_de_chuva_antiga' }],
      },
      {
        id: 'olho',
        valence: 'STRANGE',
        weight: 1.2,
        conditions: [{ kind: 'attr', attribute: 'ESSENCE', op: '>', value: 30 }],
        text: 'Embrulhado em pano, um olho fechado, morno.',
        effects: [{ kind: 'grantItem', typeId: 'olho_fechado' }],
      },
      {
        id: 'pilha_desfaz',
        valence: 'BANE',
        weight: 1.5,
        commonplace: true,
        text: 'A pilha desmoronou e voce nao achou nada inteiro.',
        effects: [{ kind: 'counter', id: 'resources', delta: -1 }],
      },
    ],
  },

  {
    id: 'noite_longa',
    name: 'Noite Longa',
    regionId: REGION,
    weight: 2,
    conditions: [{ kind: 'weather', value: 'LONG_NIGHT' }],
    intro: 'A noite passou do horario e continuou.',
    outcomes: [
      {
        id: 'aguenta',
        valence: 'BOON',
        weight: 2,
        conditions: [{ kind: 'attr', attribute: 'BODY', op: '>', value: 35 }],
        text: 'Voce ficou acordado ate a luz voltar.',
        effects: [{ kind: 'addMark', id: 'sobreviveu_a_noite_longa' }],
      },
      {
        id: 'muda',
        valence: 'STRANGE',
        weight: 2,
        text: 'Alguma coisa sua mudou de estado durante a noite e nao voltou.',
        effects: [
          { kind: 'attrBase', attribute: 'INSTABILITY', delta: 8 },
          { kind: 'addKnowledge', id: 'noite_longa_dura' },
        ],
      },
      {
        id: 'nao_aguenta',
        valence: 'BANE',
        weight: 1.5,
        luckWindow: { max: 30 },
        text: 'O frio da Noite Longa entrou e ficou.',
        effects: [{ kind: 'damage', damageType: TAGS.FRIO, amount: 14 }],
      },
    ],
  },

  {
    id: 'alguem_passou',
    name: 'Alguem Passou por Aqui',
    regionId: REGION,
    weight: 1.5,
    intro: 'Ha marcas recentes de outra pessoa: pegadas, um bilhete, um objeto deixado de proposito.',
    outcomes: [
      {
        id: 'bilhete',
        valence: 'NEUTRAL',
        weight: 2,
        commonplace: true,
        text: 'Um bilhete com uma frase que so faz sentido para quem escreveu.',
        effects: [{ kind: 'addKnowledge', id: 'eclipse_partilhado', certainty: 'RUMOR' }],
      },
      {
        id: 'coracao',
        valence: 'BOON',
        weight: 1.5,
        text: 'Deixaram um coracao de pedra em cima de um muro, ainda quente.',
        effects: [{ kind: 'grantItem', typeId: 'coracao_de_pedra' }],
      },
      {
        id: 'parasita',
        valence: 'STRANGE',
        weight: 1.2,
        conditions: [{ kind: 'attr', attribute: 'INSTABILITY', op: '>', value: 30 }],
        text: 'Uma coisa fina e espelhada desgrudou da parede e grudou em voce.',
        effects: [
          { kind: 'grantItem', typeId: 'parasita_espelhado' },
          { kind: 'addMark', id: 'carregou_algo_vivo' },
        ],
      },
      {
        id: 'semente',
        valence: 'BOON',
        weight: 1.5,
        text: 'Uma semente escura, embrulhada em papel, sem barulho nenhum.',
        effects: [{ kind: 'grantItem', typeId: 'semente_silenciosa' }],
      },
    ],
  },
];
