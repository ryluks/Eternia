/** Marcas: o que ficou de uma consequencia importante (sec. 6). */

import type { MarkDef } from '../model/types.ts';
import { TAGS } from './tags.ts';

export const MARKS: MarkDef[] = [
  {
    id: 'sobreviveu_ao_poco_branco',
    name: 'Sobreviveu ao Poco Branco',
    description: 'Desceu ate onde a luz nao tem direcao e voltou com ela grudada.',
    tags: [TAGS.MARCA, TAGS.LUZ],
    grants: [{ attribute: 'ESSENCE', value: 8, note: 'a luz do Poco continua ali' }],
  },
  {
    id: 'foi_observado',
    name: 'Foi Observado',
    description: 'Alguma coisa registrou o rosto dele e nao esqueceu.',
    tags: [TAGS.MARCA, TAGS.OLHO],
    grants: [{ attribute: 'INSTABILITY', value: 6, note: 'algo continua olhando' }],
  },
  {
    id: 'morreu_antes_da_hora',
    name: 'Morreu Antes da Hora',
    description: 'Morreu em um momento que ainda nao era o dele.',
    tags: [TAGS.MARCA, TAGS.TEMPO],
    grants: [{ attribute: 'INSTABILITY', value: 10, note: 'a data nao fecha' }],
  },
  {
    id: 'nunca_dormiu',
    name: 'Nunca Dormiu',
    description: 'Desde a Cidade Cinzenta, o sono virou uma coisa que acontece com os outros.',
    tags: [TAGS.MARCA, TAGS.MENTE],
    grants: [
      { attribute: 'MIND', value: 10, note: 'atencao que nao desliga' },
      { attribute: 'BODY', value: -6, note: 'o corpo cobra' },
    ],
  },
  {
    id: 'perdeu_uma_sombra',
    name: 'Perdeu uma Sombra',
    description: 'A sombra ficou em algum lugar e nao acompanhou a volta.',
    tags: [TAGS.MARCA, TAGS.SOMBRA],
    grants: [{ attribute: 'ESSENCE', value: 6, note: 'falta um pedaco projetado' }],
  },
  {
    id: 'escutou_a_segunda_voz',
    name: 'Escutou a Segunda Voz',
    description: 'Ouviu a propria voz dizer uma frase que ele nao disse.',
    tags: [TAGS.MARCA, TAGS.SOM],
    grants: [{ attribute: 'MIND', value: 6, note: 'aprendeu a escutar duas vezes' }],
  },
  {
    id: 'atravessou_a_porta_errada',
    name: 'Atravessou a Porta Errada',
    description: 'Entrou por uma porta que nao estava ali no dia anterior.',
    tags: [TAGS.MARCA, TAGS.PORTA],
    grants: [{ attribute: 'INSTABILITY', value: 8, note: 'voltou por outro lugar' }],
  },
  {
    id: 'recusado_pelo_mercado',
    name: 'Recusado pelo Mercado',
    description: 'O Mercado Cinzento fechou quando ele chegou. Continua fechando.',
    tags: [TAGS.MARCA, TAGS.URBANO],
    grants: [{ attribute: 'LUCK', value: -8, note: 'portas se fecham antes' }],
  },
  {
    id: 'carregou_algo_vivo',
    name: 'Carregou Algo Vivo',
    description: 'Levou junto, por tempo demais, uma coisa que respirava.',
    tags: [TAGS.MARCA, TAGS.VIVO],
    grants: [{ attribute: 'ESSENCE', value: 5, note: 'aprendeu a carregar' }],
  },
  {
    id: 'sobreviveu_a_noite_longa',
    name: 'Sobreviveu a Noite Longa',
    description: 'Ficou acordado durante a noite que durou tempo demais.',
    tags: [TAGS.MARCA, TAGS.FRIO],
    grants: [{ attribute: 'BODY', value: 6, note: 'aguentou o frio inteiro' }],
  },
  {
    id: 'cicatriz_solar',
    name: 'Cicatriz Solar',
    description: 'Uma queimadura em forma de circulo que nunca terminou de fechar.',
    tags: [TAGS.MARCA, TAGS.CALOR, TAGS.LUZ, TAGS.CORPO],
    grants: [{ attribute: 'BODY', value: 4, note: 'a pele endureceu ao redor' }],
  },
];
