/**
 * Itens do MVP (sec. 32).
 *
 * Regra de ouro (sec. 34): item que so da numero nao entra. Cada item aqui tem
 * pelo menos dois destinos possiveis, e o destino depende do que o jogador faz
 * com ele - usar, esquecer, abandonar, carregar durante um fenomeno, entregar
 * a outra pessoa.
 *
 * Convencao das transicoes:
 *   USE        - uso repetido
 *   IDLE       - carregado, mas nunca usado
 *   ABANDONED  - deixado no chao, sem dono
 *   PHENOMENON - estava junto quando algo aconteceu
 *   ENCOUNTER  - mudou de maos entre dois jogadores
 *   TICK       - passagem de tempo
 */

import type { ItemType } from '../model/types.ts';
import { TAGS } from './tags.ts';

export const ITEMS: ItemType[] = [
  {
    id: 'chave_sem_porta',
    name: 'Chave sem Porta',
    description: 'Uma chave que não abre nada que você já tenha visto.',
    tags: [TAGS.CHAVE, TAGS.METAL],
    initialState: 'inteira',
    states: [
      {
        id: 'inteira',
        name: 'Chave sem Porta',
        description: 'Pesa mais do que uma chave deveria pesar.',
        tags: [TAGS.CHAVE],
        grants: [{ attribute: 'MIND', value: 3, note: 'você procura fechaduras o tempo todo' }],
        transitions: [
          {
            to: 'com_porta',
            on: ['PHENOMENON', 'USE'],
            conditions: [{ kind: 'attr', attribute: 'INSTABILITY', op: '>', value: 45 }],
            narrative: 'A chave encontrou o que abria.',
            effects: [{ kind: 'addKnowledge', id: 'porta_que_nao_existia' }],
          },
          {
            to: 'gasta',
            on: ['USE'],
            conditions: [{ kind: 'itemCounter', counter: 'uses', op: '>=', value: 6 }],
            narrative: 'Os dentes da chave se arredondaram de tanto tentar.',
          },
        ],
      },
      {
        id: 'com_porta',
        name: 'Chave com Porta',
        description: 'Agora ela sabe onde fica a porta. Você ainda não.',
        tags: [TAGS.CHAVE, TAGS.PORTA, TAGS.ABERTURA],
        grants: [
          { attribute: 'ESSENCE', value: 8, note: 'ela puxa para algum lugar' },
          { attribute: 'INSTABILITY', value: 4, note: 'a porta é mais perto do que parece' },
        ],
      },
      {
        id: 'gasta',
        name: 'Chave Gasta',
        description: 'Uma chave que desistiu.',
        tags: [TAGS.METAL],
        grants: [{ attribute: 'LUCK', value: -3, note: 'ela não tenta mais' }],
      },
    ],
  },

  {
    id: 'lanterna_vazia',
    name: 'Lanterna Vazia',
    description: 'Sem pilha, sem lâmpada, e ainda assim você a carrega.',
    tags: [TAGS.LUZ, TAGS.METAL, TAGS.VAZIO],
    initialState: 'vazia',
    states: [
      {
        id: 'vazia',
        name: 'Lanterna Vazia',
        description: 'Não acende. Você aponta mesmo assim.',
        tags: [TAGS.VAZIO],
        transitions: [
          {
            to: 'gasta',
            on: ['USE'],
            conditions: [{ kind: 'itemCounter', counter: 'uses', op: '>=', value: 4 }],
            narrative: 'De tanto apontar para o escuro, a lanterna ficou gasta.',
          },
          {
            to: 'silenciosa',
            on: ['IDLE', 'TICK'],
            conditions: [{ kind: 'itemCounter', counter: 'daysUnused', op: '>=', value: 6 }],
            narrative: 'A lanterna parou de esperar ser usada.',
          },
          {
            to: 'perdida',
            on: ['ABANDONED'],
            conditions: [{ kind: 'itemCounter', counter: 'daysAbandoned', op: '>=', value: 4 }],
            narrative: 'Ficou no chão tempo suficiente para pertencer ao lugar.',
          },
        ],
      },
      {
        id: 'gasta',
        name: 'Lanterna Gasta',
        description: 'O metal esquentou de um jeito que metal não esquenta.',
        tags: [TAGS.CALOR, TAGS.METAL],
        grants: [{ attribute: 'BODY', value: -2, note: 'queima devagar a mão' }],
        transitions: [
          {
            to: 'desperta',
            on: ['PHENOMENON'],
            conditions: [{ kind: 'attr', attribute: 'ESSENCE', op: '>', value: 35 }],
            narrative: 'A lanterna acendeu sem ter com o que acender.',
            effects: [{ kind: 'addKnowledge', id: 'lanterna_acorda' }],
          },
        ],
      },
      {
        id: 'silenciosa',
        name: 'Lanterna Silenciosa',
        description: 'Perto dela, os sons chegam com atraso.',
        tags: [TAGS.SILENCIO, TAGS.VAZIO],
        grants: [
          { attribute: 'MIND', value: 6, note: 'menos ruído para pensar' },
          { attribute: 'LUCK', value: -5, note: 'certas coisas deixam de acontecer' },
        ],
      },
      {
        id: 'desperta',
        name: 'Lanterna Desperta',
        description: 'Ela ilumina antes de você decidir para onde olhar.',
        tags: [TAGS.LUZ, TAGS.VIVO],
        grants: [
          { attribute: 'ESSENCE', value: 10, note: 'ela quer mostrar coisas' },
          { attribute: 'INSTABILITY', value: 5, note: 'nem sempre concorda com você' },
        ],
      },
      {
        id: 'perdida',
        name: 'Lanterna Perdida',
        description: 'Voltou diferente. Você não lembra de tê-la largado com essa marca.',
        tags: [TAGS.ABANDONADO, TAGS.DESCONHECIDO],
        grants: [{ attribute: 'INSTABILITY', value: 7, note: 'ela esteve em outro lugar' }],
      },
    ],
  },

  {
    id: 'coracao_de_pedra',
    name: 'Coração de Pedra',
    description: 'Do tamanho de um punho, quente, e bate uma vez por dia.',
    tags: [TAGS.INTERNO, TAGS.MINERAL, TAGS.VIVO, TAGS.PESADO],
    initialState: 'frio',
    states: [
      {
        id: 'frio',
        name: 'Coração de Pedra',
        description: 'Bate devagar quando ninguém está olhando.',
        tags: [TAGS.MINERAL, TAGS.VIVO, TAGS.INTERNO],
        grants: [{ attribute: 'BODY', value: 6, note: 'algo firme no bolso' }],
        transitions: [
          {
            to: 'batendo',
            on: ['TICK', 'PHENOMENON'],
            conditions: [{ kind: 'attr', attribute: 'ESSENCE', op: '>', value: 40 }],
            narrative: 'O coração passou a bater junto com o seu.',
          },
          {
            to: 'rachado',
            on: ['USE', 'PHENOMENON'],
            conditions: [{ kind: 'attr', attribute: 'INSTABILITY', op: '>', value: 65 }],
            narrative: 'Uma rachadura atravessou a pedra de lado a lado.',
          },
        ],
      },
      {
        id: 'batendo',
        name: 'Coração Batendo',
        description: 'Não dá mais para fingir que é só uma pedra.',
        tags: [TAGS.MINERAL, TAGS.VIVO, TAGS.INTERNO, TAGS.ORGANICO],
        grants: [
          { attribute: 'BODY', value: 12, note: 'bate por você quando o seu falha' },
          { attribute: 'ESSENCE', value: 6, note: 'alguma coisa escuta esse ritmo' },
        ],
      },
      {
        id: 'rachado',
        name: 'Coração Rachado',
        description: 'Dentro da rachadura há espaço demais.',
        tags: [TAGS.MINERAL, TAGS.VAZIO, TAGS.INTERNO],
        grants: [
          { attribute: 'BODY', value: 3, note: 'ainda serve de peso' },
          { attribute: 'INSTABILITY', value: 8, note: 'a rachadura não fecha' },
        ],
      },
    ],
  },

  {
    id: 'parasita_espelhado',
    name: 'Parasita Espelhado',
    description: 'Gruda na pele e mostra a sua imagem com meio segundo de atraso.',
    tags: [TAGS.ORGANICO, TAGS.PARASITA, TAGS.REFLEXO, TAGS.VIVO],
    initialState: 'dormente',
    states: [
      {
        id: 'dormente',
        name: 'Parasita Espelhado',
        description: 'Dorme quase o tempo todo.',
        tags: [TAGS.PARASITA, TAGS.REFLEXO, TAGS.VIVO],
        grants: [{ attribute: 'ESSENCE', value: 5, note: 'respira junto' }],
        transitions: [
          {
            to: 'acordado',
            on: ['TICK'],
            conditions: [{ kind: 'attr', attribute: 'INSTABILITY', op: '>', value: 50 }],
            narrative: 'O parasita acordou e mudou de lado do corpo.',
          },
          {
            to: 'desprendido',
            on: ['ABANDONED', 'ENCOUNTER'],
            narrative: 'O parasita soltou e ficou olhando de longe.',
          },
        ],
      },
      {
        id: 'acordado',
        name: 'Parasita Acordado',
        description: 'Ele reflete o que você vai fazer antes de você fazer.',
        tags: [TAGS.PARASITA, TAGS.REFLEXO, TAGS.VIVO, TAGS.INTERNO],
        grants: [
          { attribute: 'MIND', value: 10, note: 'ele mostra antes' },
          { attribute: 'BODY', value: -5, note: 'ele come do que é seu' },
        ],
      },
      {
        id: 'desprendido',
        name: 'Parasita Desprendido',
        description: 'Solto, ele parece menor. E parece esperar.',
        tags: [TAGS.PARASITA, TAGS.REFLEXO, TAGS.VIVO, TAGS.VIAJANTE],
        grants: [{ attribute: 'INSTABILITY', value: 4, note: 'ele ainda conhece você' }],
      },
    ],
  },

  {
    id: 'moeda_de_dois_destinos',
    name: 'Moeda de Dois Destinos',
    description: 'Uma face gasta, uma face nova. Nenhuma das duas é a que você lembra.',
    tags: [TAGS.MOEDA, TAGS.METAL],
    initialState: 'nova',
    states: [
      {
        id: 'nova',
        name: 'Moeda de Dois Destinos',
        description: 'Recusa ser gasta. Volta para o bolso.',
        tags: [TAGS.MOEDA],
        grants: [{ attribute: 'LUCK', value: 6, note: 'ela escolhe por você' }],
        transitions: [
          {
            to: 'virada',
            on: ['USE'],
            conditions: [{ kind: 'itemCounter', counter: 'uses', op: '>=', value: 3 }],
            narrative: 'A moeda parou virada na face que você não queria.',
            effects: [{ kind: 'addKnowledge', id: 'moeda_recusa' }],
          },
          {
            to: 'gasta_no_mercado',
            on: ['ENCOUNTER'],
            narrative: 'Passou de mão em mão e aceitou ser uma moeda comum.',
          },
        ],
      },
      {
        id: 'virada',
        name: 'Moeda Virada',
        description: 'Ela decidiu alguma coisa sobre você.',
        tags: [TAGS.MOEDA, TAGS.DESCONHECIDO],
        grants: [
          { attribute: 'LUCK', value: -10, note: 'a outra face ficou para baixo' },
          { attribute: 'ESSENCE', value: 6, note: 'alguma coisa aceitou o pagamento' },
        ],
      },
      {
        id: 'gasta_no_mercado',
        name: 'Moeda Comum',
        description: 'Agora é só uma moeda. E isso é uma perda.',
        tags: [TAGS.MOEDA, TAGS.METAL, TAGS.TROCADO],
        grants: [{ attribute: 'LUCK', value: 2, note: 'ainda dá sorte, mas pouca' }],
      },
    ],
  },

  {
    id: 'relogio_sem_ponteiros',
    name: 'Relógio sem Ponteiros',
    description: 'Funciona. Dá para ouvir. Não dá para ler.',
    tags: [TAGS.TEMPO, TAGS.METAL],
    initialState: 'andando',
    states: [
      {
        id: 'andando',
        name: 'Relógio sem Ponteiros',
        description: 'O tique continua, e adianta um pouco a cada dia.',
        tags: [TAGS.TEMPO],
        grants: [{ attribute: 'MIND', value: 5, note: 'você sabe a hora sem saber como' }],
        transitions: [
          {
            to: 'parado',
            on: ['TICK', 'PHENOMENON'],
            conditions: [{ kind: 'weather', value: 'LONG_NIGHT' }],
            narrative: 'O relógio parou durante a Noite Longa.',
            effects: [{ kind: 'addKnowledge', id: 'noite_longa_dura' }],
          },
          {
            to: 'adiantado',
            on: ['USE', 'TICK'],
            conditions: [{ kind: 'attr', attribute: 'INSTABILITY', op: '>', value: 55 }],
            narrative: 'O relógio passou a bater antes do segundo acontecer.',
          },
        ],
      },
      {
        id: 'parado',
        name: 'Relógio Parado',
        description: 'Parou em uma hora que não existe.',
        tags: [TAGS.TEMPO, TAGS.SILENCIO],
        grants: [
          { attribute: 'INSTABILITY', value: -6, note: 'perto dele as coisas se comportam' },
          { attribute: 'ESSENCE', value: 4, note: 'guardou a hora em que parou' },
        ],
      },
      {
        id: 'adiantado',
        name: 'Relógio Adiantado',
        description: 'Ele bate antes. Você começou a reagir antes também.',
        tags: [TAGS.TEMPO, TAGS.DESCONHECIDO],
        grants: [
          { attribute: 'MIND', value: 10, note: 'meio segundo de vantagem' },
          { attribute: 'INSTABILITY', value: 8, note: 'meio segundo fora do lugar' },
        ],
      },
    ],
  },

  {
    id: 'mascara_inacabada',
    name: 'Máscara Inacabada',
    description: 'Falta a metade de baixo do rosto.',
    tags: [TAGS.DESCONHECIDO, TAGS.MEMORIA],
    initialState: 'inacabada',
    states: [
      {
        id: 'inacabada',
        name: 'Máscara Inacabada',
        description: 'Quem começou a fazer parou no meio, e parou por um motivo.',
        tags: [TAGS.DESCONHECIDO],
        transitions: [
          {
            to: 'de_alguem',
            on: ['ENCOUNTER'],
            narrative: 'A máscara terminou de se formar com o rosto de outra pessoa.',
            effects: [{ kind: 'addMark', id: 'foi_observado' }],
          },
          {
            to: 'sua',
            on: ['TICK', 'USE'],
            conditions: [{ kind: 'itemCounter', counter: 'daysInState', op: '>=', value: 8 }],
            narrative: 'A máscara terminou de se formar com o seu rosto.',
          },
        ],
      },
      {
        id: 'de_alguem',
        name: 'Máscara de Alguém',
        description: 'É o rosto de uma pessoa que você encontrou uma vez.',
        tags: [TAGS.MEMORIA, TAGS.VIAJANTE],
        grants: [
          { attribute: 'ESSENCE', value: 8, note: 'não é o seu rosto' },
          { attribute: 'MIND', value: 4, note: 'você lembra dela bem demais' },
        ],
      },
      {
        id: 'sua',
        name: 'Máscara Sua',
        description: 'É o seu rosto, com uma diferença que você não consegue apontar.',
        tags: [TAGS.MEMORIA, TAGS.REFLEXO],
        grants: [
          { attribute: 'INSTABILITY', value: 10, note: 'há dois de você agora' },
          { attribute: 'ESSENCE', value: 6, note: 'a cópia serve de escudo' },
        ],
      },
    ],
  },

  {
    id: 'semente_silenciosa',
    name: 'Semente Silenciosa',
    description: 'Não faz barulho nenhum, nem quando cai.',
    tags: [TAGS.ORGANICO, TAGS.SILENCIO, TAGS.VIVO],
    initialState: 'fechada',
    states: [
      {
        id: 'fechada',
        name: 'Semente Silenciosa',
        description: 'Está esperando alguma coisa que não é água.',
        tags: [TAGS.ORGANICO, TAGS.SILENCIO],
        transitions: [
          {
            to: 'germinando',
            on: ['TICK', 'PHENOMENON'],
            conditions: [
              { kind: 'attr', attribute: 'ESSENCE', op: '>', value: 45 },
              { kind: 'itemCounter', counter: 'daysInState', op: '>=', value: 3 },
            ],
            narrative: 'A semente abriu sem barulho.',
          },
          {
            to: 'seca',
            on: ['ABANDONED', 'IDLE'],
            conditions: [{ kind: 'itemCounter', counter: 'daysUnused', op: '>=', value: 10 }],
            narrative: 'A semente secou de tanto esperar.',
          },
        ],
      },
      {
        id: 'germinando',
        name: 'Semente Aberta',
        description: 'Há algo verde saindo dela, e o verde não é verde.',
        tags: [TAGS.ORGANICO, TAGS.VIVO, TAGS.INTERNO],
        grants: [{ attribute: 'ESSENCE', value: 10, note: 'está crescendo' }],
      },
      {
        id: 'seca',
        name: 'Semente Seca',
        description: 'Serve para triturar e nada mais.',
        tags: [TAGS.ORGANICO, TAGS.VAZIO],
        grants: [{ attribute: 'MIND', value: 3, note: 'o pó acalma' }],
      },
    ],
  },

  {
    id: 'espelho_que_nao_reflete',
    name: 'Espelho Que Não Reflete',
    description: 'Mostra a sala. Não mostra você.',
    tags: [TAGS.REFLEXO, TAGS.VIDRO],
    initialState: 'vazio',
    states: [
      {
        id: 'vazio',
        name: 'Espelho Que Não Reflete',
        description: 'A sala está ali dentro, sem ninguém nela.',
        tags: [TAGS.REFLEXO, TAGS.VIDRO, TAGS.VAZIO],
        grants: [{ attribute: 'INSTABILITY', value: 5, note: 'você não está lá' }],
        transitions: [
          {
            to: 'ocupado',
            on: ['USE', 'PHENOMENON'],
            conditions: [{ kind: 'attr', attribute: 'ESSENCE', op: '>', value: 50 }],
            narrative: 'Alguém apareceu no espelho, e não era você.',
            effects: [{ kind: 'addMark', id: 'foi_observado' }],
          },
          {
            to: 'trincado',
            on: ['USE'],
            conditions: [{ kind: 'itemCounter', counter: 'uses', op: '>=', value: 5 }],
            narrative: 'Uma trinca cruzou o espelho de canto a canto.',
          },
        ],
      },
      {
        id: 'ocupado',
        name: 'Espelho Ocupado',
        description: 'Tem alguém lá dentro e ele repete os seus gestos com atraso.',
        tags: [TAGS.REFLEXO, TAGS.VIDRO, TAGS.VIVO],
        grants: [
          { attribute: 'ESSENCE', value: 12, note: 'ele acompanha' },
          { attribute: 'INSTABILITY', value: 10, note: 'ele nem sempre acompanha' },
        ],
      },
      {
        id: 'trincado',
        name: 'Espelho Trincado',
        description: 'Agora reflete você, mas em pedaços.',
        tags: [TAGS.REFLEXO, TAGS.VIDRO, TAGS.MEMORIA],
        grants: [{ attribute: 'MIND', value: -4, note: 'a imagem não fecha' }],
      },
    ],
  },

  {
    id: 'caixa_dentro_de_outra_caixa',
    name: 'Caixa Dentro de Outra Caixa',
    description: 'Você já abriu três vezes. Sempre há mais uma.',
    tags: [TAGS.ABERTURA, TAGS.DESCONHECIDO],
    initialState: 'fechada',
    states: [
      {
        id: 'fechada',
        name: 'Caixa Dentro de Outra Caixa',
        description: 'Cada camada é um pouco menor e um pouco mais antiga.',
        tags: [TAGS.ABERTURA],
        transitions: [
          {
            to: 'ultima',
            on: ['USE'],
            conditions: [
              { kind: 'itemCounter', counter: 'uses', op: '>=', value: 7 },
              { kind: 'attr', attribute: 'MIND', op: '>', value: 55 },
            ],
            narrative: 'Você chegou à última caixa. Ela abre para fora.',
            effects: [{ kind: 'addMutation', id: 'memoria_fragmentada' }],
          },
          {
            to: 'lacrada',
            on: ['TICK'],
            conditions: [{ kind: 'attr', attribute: 'INSTABILITY', op: '>', value: 60 }],
            narrative: 'As camadas se fecharam de novo, todas de uma vez.',
          },
        ],
      },
      {
        id: 'ultima',
        name: 'Última Caixa',
        description: 'Está vazia, e a sua mão cabe do outro lado.',
        tags: [TAGS.ABERTURA, TAGS.VAZIO, TAGS.PORTA],
        grants: [{ attribute: 'ESSENCE', value: 14, note: 'ela abre para fora' }],
      },
      {
        id: 'lacrada',
        name: 'Caixa Lacrada',
        description: 'Não abre mais. Continua pesando o mesmo.',
        tags: [TAGS.PESADO, TAGS.SILENCIO],
        grants: [{ attribute: 'INSTABILITY', value: -8, note: 'algo ficou guardado' }],
      },
    ],
  },

  {
    id: 'sino_de_vidro',
    name: 'Sino de Vidro',
    description: 'Toca sem badalo, baixinho, quando alguém se aproxima.',
    tags: [TAGS.VIDRO, TAGS.SOM],
    initialState: 'intacto',
    states: [
      {
        id: 'intacto',
        name: 'Sino de Vidro',
        description: 'O som avisa antes de você ver.',
        tags: [TAGS.VIDRO, TAGS.SOM],
        grants: [{ attribute: 'MIND', value: 6, note: 'ele avisa' }],
        transitions: [
          {
            to: 'quebrado',
            on: ['USE', 'PHENOMENON'],
            conditions: [{ kind: 'attr', attribute: 'BODY', op: '>', value: 70 }],
            narrative: 'O sino quebrou na sua mão e o som ficou.',
          },
          {
            to: 'mudo',
            on: ['TICK'],
            conditions: [{ kind: 'tag', tag: TAGS.SILENCIO }],
            narrative: 'O sino parou de tocar perto do que não faz barulho.',
          },
        ],
      },
      {
        id: 'quebrado',
        name: 'Sino Quebrado',
        description: 'Os cacos continuam tocando, um de cada vez.',
        tags: [TAGS.VIDRO, TAGS.SOM, TAGS.MEMORIA],
        grants: [
          { attribute: 'MIND', value: 10, note: 'agora são vários avisos' },
          { attribute: 'INSTABILITY', value: 6, note: 'nem todo aviso é de agora' },
        ],
      },
      {
        id: 'mudo',
        name: 'Sino Mudo',
        description: 'Vidro pesado, sem função aparente.',
        tags: [TAGS.VIDRO, TAGS.SILENCIO],
        grants: [{ attribute: 'LUCK', value: -4, note: 'você deixou de ser avisado' }],
      },
    ],
  },

  {
    id: 'osso_que_nao_pertence',
    name: 'Osso que Não Pertence',
    description: 'É humano, e não encaixa em nenhum lugar de um humano.',
    tags: [TAGS.OSSO, TAGS.DESCONHECIDO, TAGS.INTERNO],
    initialState: 'limpo',
    states: [
      {
        id: 'limpo',
        name: 'Osso que Não Pertence',
        description: 'Leve demais para o tamanho.',
        tags: [TAGS.OSSO, TAGS.DESCONHECIDO],
        grants: [{ attribute: 'BODY', value: 4, note: 'serve de apoio' }],
        transitions: [
          {
            to: 'encaixado',
            on: ['PHENOMENON', 'USE'],
            conditions: [
              { kind: 'attr', attribute: 'BODY', op: '>', value: 60 },
              { kind: 'attr', attribute: 'INSTABILITY', op: '>', value: 40 },
            ],
            narrative: 'O osso encontrou onde encaixar. Em você.',
            effects: [{ kind: 'addMutation', id: 'braco_desconhecido' }],
          },
          {
            to: 'marcado',
            on: ['ABANDONED', 'TICK'],
            conditions: [{ kind: 'itemCounter', counter: 'daysAbandoned', op: '>=', value: 5 }],
            narrative: 'Apareceram marcas de dentes no osso. Não são de animal.',
          },
        ],
      },
      {
        id: 'encaixado',
        name: 'Osso Encaixado',
        description: 'Não dá mais para separar do que é seu.',
        tags: [TAGS.OSSO, TAGS.INTERNO, TAGS.CORPO],
        grants: [{ attribute: 'BODY', value: 12, note: 'faz parte agora' }],
      },
      {
        id: 'marcado',
        name: 'Osso Marcado',
        description: 'Alguma coisa passou por ele enquanto estava no chão.',
        tags: [TAGS.OSSO, TAGS.MEMORIA, TAGS.ABANDONADO],
        grants: [{ attribute: 'ESSENCE', value: 7, note: 'ele foi visitado' }],
      },
    ],
  },

  {
    id: 'frasco_de_chuva_antiga',
    name: 'Frasco de Chuva Antiga',
    description: 'A água dentro caiu há muito tempo, em outro lugar.',
    tags: [TAGS.AGUA, TAGS.VIDRO, TAGS.MEMORIA],
    initialState: 'lacrado',
    states: [
      {
        id: 'lacrado',
        name: 'Frasco de Chuva Antiga',
        description: 'A água se move quando está parada.',
        tags: [TAGS.AGUA, TAGS.VIDRO],
        transitions: [
          {
            to: 'aberto',
            on: ['USE', 'PHENOMENON'],
            conditions: [{ kind: 'weather', value: 'RAIN' }],
            narrative: 'Você abriu o frasco na chuva e as duas águas se reconheceram.',
            effects: [{ kind: 'addKnowledge', id: 'itens_esquecidos' }],
          },
          {
            to: 'vazio',
            on: ['TICK'],
            conditions: [{ kind: 'itemCounter', counter: 'daysInState', op: '>=', value: 12 }],
            narrative: 'A água evaporou sem que o frasco fosse aberto.',
          },
        ],
      },
      {
        id: 'aberto',
        name: 'Frasco Aberto',
        description: 'Cheira a um dia que você não viveu.',
        tags: [TAGS.AGUA, TAGS.MEMORIA, TAGS.VAZIO],
        grants: [
          { attribute: 'MIND', value: 8, note: 'lembra de um lugar que não é seu' },
          { attribute: 'INSTABILITY', value: 5, note: 'a lembrança não é sua' },
        ],
      },
      {
        id: 'vazio',
        name: 'Frasco Vazio',
        description: 'Ainda guarda o cheiro.',
        tags: [TAGS.VIDRO, TAGS.VAZIO],
        grants: [{ attribute: 'MIND', value: 2, note: 'quase nada' }],
      },
    ],
  },

  {
    id: 'fio_vermelho',
    name: 'Fio Vermelho',
    description: 'Um fio comprido, com as duas pontas amarradas em algum lugar.',
    tags: [TAGS.TECIDO, TAGS.DESCONHECIDO],
    initialState: 'solto',
    states: [
      {
        id: 'solto',
        name: 'Fio Vermelho',
        description: 'Uma das pontas some quando você olha para a outra.',
        tags: [TAGS.TECIDO],
        transitions: [
          {
            to: 'amarrado',
            on: ['ENCOUNTER'],
            narrative: 'O fio se amarrou a outra pessoa durante o Encontro.',
            effects: [{ kind: 'addKnowledge', id: 'eclipse_partilhado' }],
          },
          {
            to: 'cortado',
            on: ['DEATH', 'PHENOMENON'],
            conditions: [{ kind: 'counter', id: 'deaths', op: '>=', value: 1 }],
            narrative: 'O fio arrebentou no meio.',
          },
        ],
      },
      {
        id: 'amarrado',
        name: 'Fio Amarrado',
        description: 'Puxa de leve na direção de alguém.',
        tags: [TAGS.TECIDO, TAGS.VIAJANTE, TAGS.MEMORIA],
        grants: [
          { attribute: 'LUCK', value: 8, note: 'alguém está do outro lado' },
          { attribute: 'ESSENCE', value: 4, note: 'a ligação existe mesmo longe' },
        ],
      },
      {
        id: 'cortado',
        name: 'Fio Cortado',
        description: 'As duas pontas ficaram com você. Isso é pior.',
        tags: [TAGS.TECIDO, TAGS.VAZIO],
        grants: [{ attribute: 'LUCK', value: -12, note: 'não há mais ninguém do outro lado' }],
      },
    ],
  },

  {
    id: 'pedra_que_fica_mais_pesada',
    name: 'Pedra que Fica Mais Pesada',
    description: 'Todo dia pesa um pouco mais. Você continua carregando.',
    tags: [TAGS.MINERAL, TAGS.PESADO],
    initialState: 'leve',
    states: [
      {
        id: 'leve',
        name: 'Pedra que Fica Mais Pesada',
        description: 'Por enquanto cabe na mão.',
        tags: [TAGS.MINERAL, TAGS.PESADO],
        grants: [{ attribute: 'BODY', value: 5, note: 'carregar treina' }],
        transitions: [
          {
            to: 'pesada',
            on: ['TICK'],
            conditions: [{ kind: 'itemCounter', counter: 'daysInState', op: '>=', value: 5 }],
            narrative: 'A pedra passou a exigir as duas mãos.',
            effects: [
              {
                kind: 'attrModifier',
                attribute: 'BODY',
                value: 6,
                source: 'TRAINING',
                sourceId: 'pedra_que_fica_mais_pesada',
                note: 'de tanto carregar a pedra',
              },
            ],
          },
          {
            to: 'largada',
            on: ['ABANDONED'],
            narrative: 'Você largou a pedra e ela afundou um pouco no chão.',
          },
        ],
      },
      {
        id: 'pesada',
        name: 'Pedra Pesada',
        description: 'Ela não te deixa correr, e você não consegue largar.',
        tags: [TAGS.MINERAL, TAGS.PESADO, TAGS.INTERNO],
        grants: [
          { attribute: 'BODY', value: 10, note: 'ombros de quem carrega' },
          { attribute: 'LUCK', value: -6, note: 'você chega sempre depois' },
        ],
        transitions: [
          {
            to: 'largada',
            on: ['ABANDONED'],
            narrative: 'Você finalmente largou a pedra.',
            effects: [{ kind: 'addKnowledge', id: 'peso_da_pedra' }],
          },
        ],
      },
      {
        id: 'largada',
        name: 'Pedra Largada',
        description: 'Ficou onde você deixou, mais funda a cada dia.',
        tags: [TAGS.MINERAL, TAGS.ABANDONADO],
      },
    ],
  },

  {
    id: 'olho_fechado',
    name: 'Olho Fechado',
    description: 'Do tamanho de uma moeda, quente, fechado.',
    tags: [TAGS.OLHO, TAGS.ORGANICO, TAGS.VIVO],
    initialState: 'fechado',
    states: [
      {
        id: 'fechado',
        name: 'Olho Fechado',
        description: 'Se mexe quando você dorme.',
        tags: [TAGS.OLHO, TAGS.VIVO],
        transitions: [
          {
            to: 'aberto',
            on: ['USE', 'PHENOMENON', 'TICK'],
            conditions: [{ kind: 'attr', attribute: 'MIND', op: '>', value: 60 }],
            narrative: 'O olho abriu e olhou para o mesmo lado que você.',
            effects: [{ kind: 'addMark', id: 'foi_observado' }],
          },
          {
            to: 'costurado',
            on: ['USE'],
            conditions: [{ kind: 'attr', attribute: 'INSTABILITY', op: '<', value: 20 }],
            narrative: 'Você costurou o olho. Ele agradeceu de algum jeito.',
          },
        ],
      },
      {
        id: 'aberto',
        name: 'Olho Aberto',
        description: 'Vê na direção em que você não está olhando.',
        tags: [TAGS.OLHO, TAGS.VIVO, TAGS.REFLEXO],
        grants: [
          { attribute: 'MIND', value: 14, note: 'dois campos de visão' },
          { attribute: 'ESSENCE', value: 5, note: 'ele também é visto' },
        ],
      },
      {
        id: 'costurado',
        name: 'Olho Costurado',
        description: 'Fechado para sempre, e mais calmo.',
        tags: [TAGS.OLHO, TAGS.SILENCIO],
        grants: [{ attribute: 'INSTABILITY', value: -10, note: 'menos coisas olham de volta' }],
      },
    ],
  },

  {
    id: 'chave_que_nao_deve_ser_usada',
    name: 'Chave Que Não Deve Ser Usada',
    description: 'Há um aviso gravado no cabo, em uma língua que você entende.',
    tags: [TAGS.CHAVE, TAGS.METAL, TAGS.DESCONHECIDO],
    initialState: 'guardada',
    states: [
      {
        id: 'guardada',
        name: 'Chave Que Não Deve Ser Usada',
        description: 'Enquanto estiver guardada, você está bem.',
        tags: [TAGS.CHAVE, TAGS.DESCONHECIDO],
        rules: ['nao_pode_morrer'],
        grants: [{ attribute: 'ESSENCE', value: 6, note: 'ela protege enquanto não é usada' }],
        transitions: [
          {
            to: 'usada',
            on: ['USE'],
            narrative: 'Você usou a chave. O aviso estava certo.',
            effects: [
              { kind: 'addMark', id: 'atravessou_a_porta_errada' },
              { kind: 'attrBase', attribute: 'INSTABILITY', delta: 20 },
              { kind: 'loseRandomItem' },
            ],
          },
          {
            to: 'selada',
            on: ['IDLE', 'TICK'],
            conditions: [{ kind: 'itemCounter', counter: 'daysUnused', op: '>=', value: 12 }],
            narrative: 'De tanto não ser usada, a chave selou a própria fechadura.',
          },
        ],
      },
      {
        id: 'selada',
        name: 'Chave Selada',
        description: 'O aviso sumiu do cabo. Não há mais o que avisar.',
        tags: [TAGS.CHAVE, TAGS.SILENCIO],
        rules: ['nao_pode_morrer'],
        grants: [
          { attribute: 'ESSENCE', value: 10, note: 'ela guarda o que não aconteceu' },
          { attribute: 'INSTABILITY', value: -4, note: 'nada passa por ela' },
        ],
      },
      {
        id: 'usada',
        name: 'Chave Usada',
        description: 'Fria, comum, e agora inútil.',
        tags: [TAGS.CHAVE, TAGS.METAL, TAGS.VAZIO],
        grants: [{ attribute: 'LUCK', value: -6, note: 'você sabia' }],
      },
    ],
  },

  {
    id: 'livro_sem_texto',
    name: 'Livro sem Texto',
    description: 'Todas as páginas em branco, e a lombada gasta de tanto ser lido.',
    tags: [TAGS.PAPEL, TAGS.TEXTO, TAGS.VAZIO],
    initialState: 'branco',
    states: [
      {
        id: 'branco',
        name: 'Livro sem Texto',
        description: 'Alguém leu isto muitas vezes.',
        tags: [TAGS.PAPEL, TAGS.VAZIO],
        transitions: [
          {
            to: 'escrito',
            on: ['USE', 'TICK'],
            conditions: [{ kind: 'attr', attribute: 'MIND', op: '>', value: 65 }],
            narrative: 'Apareceu uma linha de texto, com a sua letra.',
            effects: [{ kind: 'addKnowledge', id: 'sala_19_silencio' }],
          },
          {
            to: 'lido',
            on: ['ENCOUNTER'],
            narrative: 'Outra pessoa leu o livro e o texto apareceu para ela.',
            effects: [{ kind: 'addKnowledge', id: 'sala_19_medo' }],
          },
        ],
      },
      {
        id: 'escrito',
        name: 'Livro Escrito',
        description: 'O texto continua aparecendo, e nem sempre você concorda com ele.',
        tags: [TAGS.PAPEL, TAGS.TEXTO, TAGS.MEMORIA],
        grants: [{ attribute: 'MIND', value: 12, note: 'ele responde perguntas' }],
      },
      {
        id: 'lido',
        name: 'Livro Lido',
        description: 'O texto que apareceu não era para você.',
        tags: [TAGS.PAPEL, TAGS.TEXTO, TAGS.VIAJANTE],
        grants: [
          { attribute: 'MIND', value: 6, note: 'você leu por cima do ombro' },
          { attribute: 'ESSENCE', value: 5, note: 'sobrou alguma coisa da leitura' },
        ],
      },
    ],
  },

  {
    id: 'fragmento_de_eclipse',
    name: 'Fragmento de Eclipse',
    description: 'Um pedaço de sombra com borda quente.',
    tags: [TAGS.ECLIPSE, TAGS.SOMBRA, TAGS.CALOR],
    initialState: 'frio',
    states: [
      {
        id: 'frio',
        name: 'Fragmento de Eclipse',
        description: 'Escurece um pouco o que está ao redor.',
        tags: [TAGS.ECLIPSE, TAGS.SOMBRA],
        grants: [{ attribute: 'ESSENCE', value: 10, note: 'sombra que não depende de luz' }],
        transitions: [
          {
            to: 'aceso',
            on: ['PHENOMENON', 'ENCOUNTER'],
            conditions: [{ kind: 'tag', tag: TAGS.CALOR, min: 2 }],
            narrative: 'A borda do fragmento acendeu.',
          },
          {
            to: 'apagado',
            on: ['TICK'],
            conditions: [{ kind: 'itemCounter', counter: 'daysUnused', op: '>=', value: 9 }],
            narrative: 'O fragmento esfriou e virou só uma mancha.',
          },
        ],
      },
      {
        id: 'aceso',
        name: 'Fragmento Aceso',
        description: 'Queima e escurece ao mesmo tempo.',
        tags: [TAGS.ECLIPSE, TAGS.CALOR, TAGS.LUZ],
        grants: [
          { attribute: 'ESSENCE', value: 16, note: 'as duas coisas ao mesmo tempo' },
          { attribute: 'BODY', value: -6, note: 'queima quem carrega' },
        ],
      },
      {
        id: 'apagado',
        name: 'Fragmento Apagado',
        description: 'Uma mancha que suja a mão e não sai.',
        tags: [TAGS.SOMBRA, TAGS.MARCA],
        grants: [{ attribute: 'INSTABILITY', value: 4, note: 'a mancha continua ali' }],
      },
    ],
  },

  {
    id: 'radio_perdido',
    name: 'Rádio Perdido',
    description: 'Sem pilha. Chia baixinho quando ninguém fala.',
    tags: [TAGS.TRANSMISSAO, TAGS.SOM, TAGS.METAL, TAGS.VIAJANTE],
    traveler: true,
    initialState: 'mudo',
    states: [
      {
        id: 'mudo',
        name: 'Rádio Perdido',
        description: 'Só chiado, e o chiado tem ritmo.',
        tags: [TAGS.TRANSMISSAO, TAGS.SOM],
        transitions: [
          {
            to: 'das_vozes',
            on: ['USE', 'PHENOMENON'],
            conditions: [
              { kind: 'timeOfDay', value: 'NIGHT' },
              { kind: 'attr', attribute: 'ESSENCE', op: '>', value: 30 },
            ],
            narrative: 'O chiado virou vozes. Uma delas usou o seu nome.',
            effects: [{ kind: 'addKnowledge', id: 'radio_transmite' }],
          },
          {
            to: 'das_vozes',
            on: ['ENCOUNTER'],
            conditions: [{ kind: 'itemCounter', counter: 'transfers', op: '>=', value: 2 }],
            narrative: 'Depois de passar por mãos demais, o rádio começou a falar.',
          },
        ],
      },
      {
        id: 'das_vozes',
        name: 'Rádio das Vozes',
        description: 'Fala com as vozes de quem já carregou o rádio.',
        tags: [TAGS.TRANSMISSAO, TAGS.SOM, TAGS.MEMORIA, TAGS.VIAJANTE],
        grants: [
          { attribute: 'MIND', value: 10, note: 'são muitas opiniões' },
          { attribute: 'INSTABILITY', value: 6, note: 'nem todas são de vivos' },
        ],
        transitions: [
          {
            to: 'ultima_transmissao',
            on: ['ENCOUNTER', 'PHENOMENON'],
            conditions: [{ kind: 'itemCounter', counter: 'transfers', op: '>=', value: 4 }],
            narrative: 'O rádio disse uma frase final e voltou a chiar.',
            effects: [{ kind: 'addMark', id: 'escutou_a_segunda_voz' }],
          },
        ],
      },
      {
        id: 'ultima_transmissao',
        name: 'A Última Transmissão',
        description: 'Guardou uma frase e não vai dizer de novo.',
        tags: [TAGS.TRANSMISSAO, TAGS.MEMORIA, TAGS.SILENCIO, TAGS.VIAJANTE],
        grants: [
          { attribute: 'ESSENCE', value: 14, note: 'a frase continua ali dentro' },
          { attribute: 'MIND', value: 6, note: 'você lembra dela inteira' },
        ],
      },
    ],
  },
];
