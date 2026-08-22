/** A Cidade Cinzenta: uma regiao pequena e densa (sec. 13). */

import type { RegionDef } from '../model/types.ts';
import { TAGS } from './tags.ts';

export const REGIONS: RegionDef[] = [
  {
    id: 'cidade_cinzenta',
    name: 'Cidade Cinzenta',
    description:
      'Um bairro que continua funcionando sem ninguém para fazer funcionar. As ruas são as mesmas todo dia; o que muda é quem entra nelas.',
    tags: [TAGS.URBANO, TAGS.ABANDONADO],
    locations: [
      { id: 'ruas', name: 'Ruas', tags: [TAGS.URBANO] },
      { id: 'predios', name: 'Prédios Abandonados', tags: [TAGS.URBANO, TAGS.ABANDONADO] },
      { id: 'estacao', name: 'Estação', tags: [TAGS.URBANO, TAGS.SUBTERRANEO] },
      { id: 'becos', name: 'Becos', tags: [TAGS.URBANO, TAGS.SOMBRA] },
      { id: 'mercado', name: 'Mercado Cinzento', tags: [TAGS.URBANO, TAGS.MOEDA] },
      { id: 'tuneis', name: 'Túneis', tags: [TAGS.SUBTERRANEO, TAGS.SILENCIO] },
      { id: 'portas', name: 'Portas Especiais', tags: [TAGS.PORTA, TAGS.DESCONHECIDO] },
    ],
  },
];
