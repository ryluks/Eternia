import test from 'node:test';
import assert from 'node:assert/strict';

import { measureDivergence, simulatePopulation } from '../src/tools/divergence.ts';

/**
 * A hipotese central do MVP (sec. 31/33). Estes testes existem para que uma
 * mudanca de conteudo ou de balanceamento que mate a divergencia apareca como
 * teste vermelho, e nao como sensacao ruim tres meses depois.
 */

test('depois de 7 dias, jogadores identicos ja sao personagens diferentes', () => {
  const characters = simulatePopulation(12, 7, 'teste-7');
  const report = measureDivergence(characters, 7);

  assert.equal(report.identicalPairs, 0);
  assert.ok(report.distinctSignatures >= 11, `apenas ${report.distinctSignatures} personagens distintos`);
  assert.ok(report.meanPairDistance > 0.5, `divergencia media baixa: ${report.meanPairDistance}`);
});

test('depois de 30 dias, marcas, mutacoes e itens transformados aparecem na populacao', () => {
  const characters = simulatePopulation(12, 30, 'teste-30');
  const report = measureDivergence(characters, 30);

  assert.ok(report.withMarks >= 6, 'metade da populacao deveria ter alguma marca');
  assert.ok(report.withMutations >= 3, 'mutacoes precisam acontecer sem ser garantidas');
  assert.ok(report.itemTransformations > 20, 'itens precisam mudar de estado');
  assert.ok(report.distinctReactionsDiscovered >= 8, 'a populacao precisa descobrir reacoes variadas');
});

test('a populacao produz versoes rivais do mesmo conhecimento', () => {
  const characters = simulatePopulation(12, 30, 'teste-rival');
  const report = measureDivergence(characters, 30);
  assert.ok(report.rivalKnowledge >= 1);
});
