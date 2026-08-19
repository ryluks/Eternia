/**
 * Vocabulario de tags do MVP.
 *
 * Tags nao sao um enum do motor - sao conteudo. Este arquivo existe para que
 * quem escreve conteudo novo reutilize as tags certas em vez de inventar
 * sinonimos (REFLEXO x ESPELHO x ESPELHADO), que e o que quebra o sistema de
 * reacoes na pratica.
 */

export const TAGS = {
  // materia
  METAL: 'METAL',
  MINERAL: 'MINERAL',
  ORGANICO: 'ORGANICO',
  VIDRO: 'VIDRO',
  TECIDO: 'TECIDO',
  OSSO: 'OSSO',
  AGUA: 'AGUA',
  PAPEL: 'PAPEL',

  // estado / natureza
  VIVO: 'VIVO',
  INTERNO: 'INTERNO',
  VAZIO: 'VAZIO',
  PESADO: 'PESADO',
  PARASITA: 'PARASITA',
  CONTAGIOSO: 'CONTAGIOSO',
  DESCONHECIDO: 'DESCONHECIDO',

  // fenomeno
  REFLEXO: 'REFLEXO',
  LUZ: 'LUZ',
  CALOR: 'CALOR',
  FRIO: 'FRIO',
  SOM: 'SOM',
  SILENCIO: 'SILENCIO',
  TEMPO: 'TEMPO',
  SOMBRA: 'SOMBRA',
  MEMORIA: 'MEMORIA',
  ECLIPSE: 'ECLIPSE',
  TRANSMISSAO: 'TRANSMISSAO',

  // funcao
  CHAVE: 'CHAVE',
  PORTA: 'PORTA',
  ABERTURA: 'ABERTURA',
  OLHO: 'OLHO',
  TEXTO: 'TEXTO',
  MOEDA: 'MOEDA',

  // corpo e marca
  CORPO: 'CORPO',
  MENTE: 'MENTE',
  SANGUE: 'SANGUE',
  MARCA: 'MARCA',

  // social
  VIAJANTE: 'VIAJANTE',
  TROCADO: 'TROCADO',

  // lugar
  URBANO: 'URBANO',
  SUBTERRANEO: 'SUBTERRANEO',
  ABANDONADO: 'ABANDONADO',
} as const;

export type KnownTag = (typeof TAGS)[keyof typeof TAGS];
