/** A Cidade Cinzenta: uma regiao pequena e densa (sec. 13). */

import type { RegionDef } from '../model/types.ts';
import { TAGS } from './tags.ts';

export const REGIONS: RegionDef[] = [
  {
    id: 'cidade_cinzenta',
    name: 'Cidade Cinzenta',
    description:
      'Um bairro que continua funcionando sem ninguem para fazer funcionar. As ruas sao as mesmas todo dia; o que muda e quem entra nelas.',
    tags: [TAGS.URBANO, TAGS.ABANDONADO],
    locations: [
      { id: 'ruas', name: 'Ruas', tags: [TAGS.URBANO] },
      { id: 'predios', name: 'Predios Abandonados', tags: [TAGS.URBANO, TAGS.ABANDONADO] },
      { id: 'estacao', name: 'Estacao', tags: [TAGS.URBANO, TAGS.SUBTERRANEO] },
      { id: 'becos', name: 'Becos', tags: [TAGS.URBANO, TAGS.SOMBRA] },
      { id: 'mercado', name: 'Mercado Cinzento', tags: [TAGS.URBANO, TAGS.MOEDA] },
      { id: 'tuneis', name: 'Tuneis', tags: [TAGS.SUBTERRANEO, TAGS.SILENCIO] },
      { id: 'portas', name: 'Portas Especiais', tags: [TAGS.PORTA, TAGS.DESCONHECIDO] },
    ],
  },
];
