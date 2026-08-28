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
      { id: 'ruas', name: 'Ruas', tags: [TAGS.URBANO], hint: 'longas, abertas, quase sempre iguais' },
      { id: 'predios', name: 'Prédios', tags: [TAGS.URBANO, TAGS.ABANDONADO], hint: 'escadas que continuam depois do último andar' },
      { id: 'estacao', name: 'Estação', tags: [TAGS.URBANO, TAGS.SUBTERRANEO], hint: 'anuncia trens que não chegam' },
      { id: 'becos', name: 'Becos', tags: [TAGS.URBANO, TAGS.SOMBRA], hint: 'mudam de comprimento dependendo da hora' },
      { id: 'mercado', name: 'Mercado', tags: [TAGS.URBANO, TAGS.MOEDA], hint: 'abre em uma garagem diferente a cada semana' },
      { id: 'tuneis', name: 'Túneis', tags: [TAGS.SUBTERRANEO, TAGS.SILENCIO], hint: 'mais longos do que a cidade inteira' },
      { id: 'portas', name: 'Terreno Vazio', tags: [TAGS.PORTA, TAGS.DESCONHECIDO], hint: 'às vezes há uma porta em pé no meio dele' },
    ],
  },
];
