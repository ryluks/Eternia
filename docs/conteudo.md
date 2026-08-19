# Como escrever conteudo

## A pergunta antes de tudo (sec. 34)

> Este conteudo gera uma historia?

"Da +10% de dano" nao entra. "Faz voce trocar Sorte por memoria, mas so quando
tenta vender alguma coisa" entra.

Na pratica, antes de commitar qualquer item, marca, mutacao, pacto ou evento:

- [ ] alguem consegue perguntar *"como voce conseguiu isso?"* olhando o
      resultado?
- [ ] existe pelo menos um caminho alternativo (outro destino, outro desfecho)?
- [ ] interage com algo que ja existe, por **tag** e nao por id?
- [ ] a pista mostrada ao jogador descreve o fenomeno, sem numeros?

## Condicoes disponiveis

| kind | pergunta que responde |
| --- | --- |
| `attr` | o atributo esta acima/abaixo de um valor? |
| `attrOrigin` | que fracao do atributo veio de mutacao / reliquia / treino? |
| `tag` | esta tag esta presente agora? quantas vezes? esta ausente? |
| `item` | carrega um item deste tipo / estado / com esta tag? |
| `mark`, `mutation`, `pact`, `knowledge`, `rule`, `luckPattern` | o personagem tem isso? |
| `region`, `location`, `weather`, `timeOfDay` | onde e quando? |
| `dayCount`, `counter` | ha quantos dias? quantas vezes ja fez isso? |
| `trigger`, `damageType` | o que disparou esta avaliacao? |
| `itemState`, `itemTag`, `itemCounter` | sobre o item envolvido no gatilho |
| `partnerTag` | sobre o outro jogador, em um Encontro |
| `chance` | sorteio simples (use pouco: prefira janelas de Sorte) |
| `all`, `any`, `not` | composicao |

## Efeitos disponiveis

`attrBase`, `attrModifier` (com origem e duracao), `addMark`, `addMutation`,
`addRule` / `removeRule`, `addKnowledge`, `addLuckPattern`, `grantItem`,
`transformItem`, `destroyItem`, `loseRandomItem`, `itemMemory`, `offerPact`,
`breakPact`, `counter`, `timeline`, `clue`, `ledger`, `damage`, `kill`.

Duas regras de uso:

- **`offerPact` nao cria pacto.** Consequencia permanente sempre passa por
  aceite explicito do jogador (`acceptPact`).
- **`attrModifier` sempre declara `source`.** E a origem que alimenta
  `attrOrigin` — modificador sem origem correta empobrece o sistema inteiro.

## Tags

Reutilize as tags de `src/content/tags.ts`. Sinonimo (REFLEXO x ESPELHO x
ESPELHADO) e o jeito mais rapido de quebrar o motor de reacoes na pratica: a
combinacao simplesmente para de acontecer, sem erro nenhum.

## Itens

Cada item declara `states`, e cada estado declara `transitions` com gatilho:

| gatilho | quando |
| --- | --- |
| `USE` | uso repetido |
| `IDLE` / `TICK` | carregado sem ser usado, ou so passagem de tempo |
| `ABANDONED` | largado no chao, sem dono |
| `PHENOMENON` | estava junto quando algo aconteceu |
| `ENCOUNTER` | mudou de maos entre dois jogadores |
| `DEATH` | sobreviveu a uma morte do portador |

Minimo por item: **dois destinos diferentes** — ha um teste que garante isso
(`test/content.test.ts`). O mesmo item precisa poder terminar de formas
diferentes conforme o que o jogador fez com ele.

## Eventos

Um evento tem `conditions` (quem consegue encontrar isto) e `outcomes` (o que
pode acontecer). No desfecho:

- `luckWindow` define **quem consegue** aquele desfecho — e o lugar certo para
  o improvavel positivo *e* o improvavel negativo;
- `commonplace: true` marca o desfecho ordinario, que some para quem tem Sorte
  Vazia;
- `valence` (`BOON` / `BANE` / `STRANGE` / `NEUTRAL`) e o que os padroes de
  Sorte leem.

## Reacoes

Escreva a condicao com tags e atributos, nunca com ids de item quando uma tag
resolve. `clue` e o texto que o jogador ve — o unico texto. Ele deve permitir
deduzir a relacao sem entregar a formula (Pilar 5):

```
ruim:  "Instabilidade +12."
bom:   "A queimadura nao ficou vermelha. Ficou transparente."
```

`once` e `cooldownDays` controlam repeticao. Reacoes que se excluem
mutuamente (ex.: Corpo Mineral x Carne de Vidro) devem declarar a exclusao com
`{ kind: 'mutation', id: '...', absent: true }` — sao elas que criam bifurcacao
de identidade em vez de acumulo.

## Validacao

`createMvpRegistry()` roda `validateRegistry()` e falha na hora com a lista de
referencias quebradas. Rode `npm test` — conteudo novo e coberto pelos testes de
integridade sem precisar escrever teste novo.
