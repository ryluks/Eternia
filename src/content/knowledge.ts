/**
 * Conhecimentos (sec. 15).
 *
 * Nem todo conhecimento e verdadeiro ou completo. Dois jogadores podem
 * descobrir coisas diferentes sobre o mesmo fenomeno e as duas descobertas
 * coexistem - por isso 'subject' agrupa versoes rivais do mesmo assunto.
 */

import type { KnowledgeDef } from '../model/types.ts';

export const KNOWLEDGE: KnowledgeDef[] = [
  { id: 'sala_19_silencio', subject: 'sala_19', text: 'A Sala 19 reage ao silencio.' },
  { id: 'sala_19_medo', subject: 'sala_19', text: 'A Sala 19 reage ao medo.' },
  { id: 'sala_19_ninguem', subject: 'sala_19', text: 'A Sala 19 nao reage. Voce e que muda perto dela.' },
  { id: 'reflexo_e_interno', subject: 'reflexo', text: 'O que reflete por fora responde ao que existe por dentro.' },
  { id: 'lanterna_acorda', subject: 'lanterna', text: 'Lanternas vazias acordam perto de fenomenos, nao perto de luz.' },
  { id: 'itens_esquecidos', subject: 'itens', text: 'Objeto deixado no chao tempo demais deixa de ser o mesmo objeto.' },
  { id: 'moeda_recusa', subject: 'moeda', text: 'A moeda escolhe. Voce so oferece.' },
  { id: 'porta_que_nao_existia', subject: 'portas', text: 'Sorte muito baixa encontra portas que ninguem construiu.' },
  { id: 'radio_transmite', subject: 'radio', text: 'O Radio so fala a noite, e nunca para quem esta sozinho.' },
  { id: 'mercado_fecha', subject: 'mercado', text: 'O Mercado Cinzento fecha para quem chega devendo.' },
  { id: 'poco_branco_desce', subject: 'poco_branco', text: 'O Poco Branco nao tem fundo; tem hora de parar.' },
  { id: 'noite_longa_dura', subject: 'noite_longa', text: 'Na Noite Longa, o que muda de estado nao volta.' },
  { id: 'eclipse_partilhado', subject: 'eclipse', text: 'Ha coisas que so acontecem quando duas pessoas estao no mesmo lugar.' },
  { id: 'peso_da_pedra', subject: 'pedra', text: 'A pedra pesa conforme o que voce virou, nao conforme o que ela e.' },
];
