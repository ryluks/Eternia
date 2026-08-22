/**
 * Traducao de dados para o jogador.
 *
 * O jogo nao mostra formulas (Pilar 5), mas precisa ser honesto quando a
 * consequencia e permanente (sec. 18): um pacto tem que dizer o que da, o que
 * cobra e o que exige para continuar valendo.
 */

import type { AttributeId, Condition, Effect } from '../model/types.ts';
import type { ContentRegistry } from '../engine/registry.ts';

export const ATTRIBUTE_LABEL: Record<AttributeId, string> = {
  BODY: 'Corpo',
  MIND: 'Mente',
  ESSENCE: 'Essência',
  INSTABILITY: 'Instabilidade',
  LUCK: 'Sorte',
};

const SOURCE_LABEL: Record<string, string> = {
  BASE: 'você mesmo',
  TRAINING: 'treino',
  MUTATION: 'mutação',
  RELIC: 'relíquia',
  MARK: 'marca',
  PACT: 'pacto',
  EVENT: 'acontecimento',
  ENCOUNTER: 'encontro',
  PROSTHESIS: 'prótese',
  UNKNOWN: 'desconhecido',
};

export function sourceLabel(source: string): string {
  return SOURCE_LABEL[source] ?? source.toLowerCase();
}

const WEATHER_LABEL: Record<string, string> = {
  CLEAR: 'céu limpo',
  FOG: 'neblina',
  RAIN: 'chuva',
  ASH: 'cinza no ar',
  LONG_NIGHT: 'noite longa',
};

const TIME_LABEL: Record<string, string> = {
  DAWN: 'madrugada',
  DAY: 'dia',
  DUSK: 'entardecer',
  NIGHT: 'noite',
};

const TAG_LABEL: Record<string, string> = {
  ORGANICO: 'orgânico',
  SILENCIO: 'silêncio',
  TRANSMISSAO: 'transmissão',
  MEMORIA: 'memória',
  AGUA: 'água',
  SUBTERRANEO: 'subterrâneo',
};

/** Tags sao ids em caixa alta; o jogador ve o nome, acentuado. */
export function tagLabel(tag: string): string {
  return TAG_LABEL[tag] ?? tag.toLowerCase();
}

export const weatherLabel = (value: string): string => WEATHER_LABEL[value] ?? value.toLowerCase();
export const timeLabel = (value: string): string => TIME_LABEL[value] ?? value.toLowerCase();

function signed(value: number): string {
  return value >= 0 ? `+${value}` : `${value}`;
}

/** Descreve um efeito sem entregar a mecanica interna. */
export function describeEffect(effect: Effect, registry: ContentRegistry): string | null {
  switch (effect.kind) {
    case 'attrBase':
      return `${signed(effect.delta)} ${ATTRIBUTE_LABEL[effect.attribute]} por dia`;
    case 'attrModifier':
      return `${signed(effect.value)} ${ATTRIBUTE_LABEL[effect.attribute]}`;
    case 'counter':
      return effect.id === 'fragments'
        ? `${signed(effect.delta)} fragmento por dia`
        : `${signed(effect.delta)} ${effect.id} por dia`;
    case 'ledger':
      return 'cobra alguma coisa depois';
    case 'addMark':
      return `deixa a marca ${registry.marks.get(effect.id)?.name ?? effect.id}`;
    case 'addMutation':
      return `provoca ${registry.mutations.get(effect.id)?.name ?? effect.id}`;
    case 'loseRandomItem':
      return 'toma uma das suas coisas';
    case 'damage':
      return 'machuca';
    default:
      return null;
  }
}

/** Descreve a condicao que mantem um pacto de pe. */
export function describeCondition(condition: Condition, registry: ContentRegistry): string {
  switch (condition.kind) {
    case 'tag':
      return `carregar algo com ${tagLabel(condition.tag)}`;
    case 'attr':
      return `${ATTRIBUTE_LABEL[condition.attribute]} ${condition.op} ${condition.value}`;
    case 'mark':
      return `ter a marca ${registry.marks.get(condition.id)?.name ?? condition.id}`;
    case 'mutation':
      return `ter ${registry.mutations.get(condition.id)?.name ?? condition.id}`;
    case 'item':
      return `carregar ${condition.typeId ? registry.items.get(condition.typeId)?.name ?? condition.typeId : 'certo objeto'}`;
    case 'counter':
      return condition.id === 'fragments' ? 'não dever fragmentos demais' : `${condition.id} ${condition.op} ${condition.value}`;
    case 'any':
      return condition.of.map((entry) => describeCondition(entry, registry)).join(' ou ');
    case 'all':
      return condition.of.map((entry) => describeCondition(entry, registry)).join(' e ');
    default:
      return 'uma condição que você ainda não entendeu';
  }
}

export const LUCK_PATTERN_LABEL: Record<string, { name: string; text: string }> = {
  ASCENDING: { name: 'Sorte Ascendente', text: 'quanto pior a situação, mais o improvável favorável encontra você' },
  CHAOTIC: { name: 'Sorte Caótica', text: 'nada acontece pela metade com você' },
  MIRRORED: { name: 'Sorte Espelhada', text: 'o que acontece tende a acontecer de novo, parecido' },
  EMPTY: { name: 'Sorte Vazia', text: 'certos acontecimentos simplesmente deixam de ocorrer' },
  FATE_DEBT: { name: 'Dívida de Destino', text: 'o que você recebeu está anotado em algum lugar' },
};
