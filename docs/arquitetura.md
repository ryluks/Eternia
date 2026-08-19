# Arquitetura

## Regra unica

O nucleo nao conhece conteudo. Nenhum arquivo em `src/core/` ou `src/engine/`
cita "Lanterna Vazia", "Carne de Vidro" ou "Cidade Cinzenta". Conteudo entra por
`src/content/`, vira um `ContentRegistry` e e interpretado por avaliadores
genericos. E isso que permite acrescentar centenas de itens, reacoes e regioes
sem reescrever sistema nenhum (briefing, sec. 28).

```
content/  (dados)          engine/  (interpretadores)      core/  (primitivas)
  items.ts                   registry.ts                     rng.ts
  reactions.ts     ------>   conditions.ts     ------>       attributes.ts
  events.ts                  effects.ts                      luck.ts
  pacts.ts                   reactions.ts                    tags.ts
  ...                        evolution.ts
                             events.ts / death.ts
                             encounters.ts
                             simulation.ts
```

`src/model/` fica no meio: define o vocabulario (tipos) e os agregados
(personagem, item) que dados e motor compartilham.

## Fluxo de um dia

`advanceDay()` (`src/engine/simulation.ts`):

1. **o tempo passa** — clima e hora sao sorteados; contadores dos itens avancam
   (dias sem uso, dias abandonado);
2. **manutencao** — pactos cobram custo e verificam a propria condicao; itens
   evoluem por `TICK`; reacoes de `TICK` sao avaliadas;
3. **decisoes do jogador** — ofertas de pacto pendentes sao aceitas ou recusadas
   (nunca automaticamente pelo motor); itens usados evoluem por `USE`;
4. **exploracao** — um evento elegivel e escolhido, e o desfecho passa pelo
   espaco de possibilidades da Sorte;
5. **consequencia** — reacoes reavaliam o personagem ja alterado; itens
   abandonados continuam mudando sem dono;
6. **morte**, se for o caso, resolve retorno e marcas.

A ordem e intencional: e ela que faz "largar um item" ser uma jogada com efeito,
e nao um detalhe de inventario.

## Contexto de avaliacao

Toda condicao e todo efeito operam sobre um `EvalContext`
(`src/engine/context.ts`): atributos ja computados, indice de tags, mundo,
gatilho, item envolvido e — em encontros — o outro jogador. Depois de cada
efeito o contexto e reconstruido (`refreshContext`), porque a proxima condicao
precisa enxergar o personagem novo.

## Atributos e origem

`computeAttributes()` soma a base, os modificadores persistentes (o que
aconteceu com voce) e os modificadores dinamicos (o que voce carrega ou virou).
Devolve tambem `originShare`: a fracao do atributo vinda de cada fonte.

Isso torna possivel a condicao `attrOrigin`, e com ela regras como *"se mais de
30% do Corpo vier de mutacoes, desbloquear estas reacoes"*. Dois personagens com
Corpo 70 nao sao o mesmo personagem, e o sistema sabe disso.

Modificadores de itens carregados nao sao gravados na ficha: sao recalculados a
cada avaliacao. Largar o item devolve o atributo sem nenhuma rotina de limpeza.

## Sorte

`resolveLuck()` trabalha em tres etapas, nesta ordem:

1. **possibilidade** — cada desfecho declara uma `luckWindow`; fora dela o
   desfecho nao e improvavel, e **impossivel**. Sorte negativa abre desfechos
   que ninguem com Sorte alta encontra (a porta que nao deveria existir);
2. **padrao** — Sorte Vazia remove acontecimentos comuns, Caotica empurra os
   extremos, Ascendente reage a pressao da situacao, Espelhada e Divida de
   Destino escrevem no livro-razao para cobrar depois;
3. **peso** — so entao entra a probabilidade relativa.

Nao existe valor ideal de Sorte, e o resultado nulo ("nada aconteceu") e um
resultado legitimo.

## Determinismo

Todo sorteio passa por `Rng` semeado (`src/core/rng.ts`); `Math.random` nao
aparece no motor. Mesma seed, mesma historia — e por isso o servidor pode
revalidar qualquer resultado que um dispositivo alegar (sec. 17/29).

## Autoridade do servidor

`executeEncounter()` (`src/engine/encounters.ts`) valida sessao de proximidade,
consentimento dos dois lados, posse real dos itens e aceite explicito quando ha
consequencia permanente. A execucao acontece sobre **copias** dos dois
personagens e so e publicada no fim: ou os dois lados mudam, ou nenhum muda.
`findDuplicatedItems()` existe como invariante verificavel — instancia de item
nunca pode estar em dois inventarios.

## Extensao

Acrescentar conteudo: escreva dados em `src/content/` e registre em
`src/content/index.ts`. `validateRegistry()` reclama de referencia quebrada
antes de a partida comecar.

Acrescentar mecanica: prefira uma condicao ou efeito **generico** novo a um caso
especial. Se um item precisa de um `kind` proprio no motor, quase sempre falta
uma abstracao — e sao esses casos especiais que impedem o conteudo futuro de
reagir com o conteudo antigo.
