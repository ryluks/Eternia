# MVP: escopo, metricas e achados

## Escopo entregue

| pedido no briefing (sec. 31) | entregue |
| --- | --- |
| 1 regiao (Cidade Cinzenta) | 1 regiao, 7 locais |
| 5 atributos | Corpo, Mente, Essencia, Instabilidade, Sorte — com origem por modificador |
| 20 reliquias, cada uma com 2+ caminhos | 20 itens, todos com 2+ destinos (teste automatico) |
| 10 marcas | 11 |
| 10 mutacoes | 10 |
| 5 pactos | 6 (5 iniciais + 1 evolucao) |
| 20 reacoes | 25 |
| 15 eventos | 15 |
| sistema de perfil | `renderProfile` |
| sistema de historico | linha de existencia + historico e memoria por item |
| troca online basica | `executeEncounter` (autoridade do servidor, transacao atomica) |
| prototipo de Encontro Bluetooth | `ProximitySession` + validacao; falta so o transporte BLE |

## Metrica principal: divergencia (sec. 33)

20 jogadores identicos, seeds diferentes, `npm run divergence`:

| | 7 dias | 30 dias | 90 dias |
| --- | --- | --- | --- |
| personagens distintos | 20/20 | 20/20 | 20/20 |
| distancia media entre pares | 0.94 | 0.77 | 0.47 |
| com marcas | 15% | 100% | 100% |
| com mutacoes | 0% | 60% | 100% |
| com padrao de Sorte | 0% | 25% | 100% |
| itens transformados | 8 | 126 | 642 |
| reacoes descobertas (populacao) | 3 | 16 | 20 |
| conhecimentos por jogador | 0.5 | 4.2 | 9.4 |

A hipotese do MVP se sustenta: nenhum par de personagens ficou identico, e a
divergencia aos 7 dias e alta.

## Achados que valem decisao de design

**1. A primeira semana diverge por inventario, nao por identidade.**
Aos 7 dias a diferenca entre jogadores vem quase toda de quais itens cada um
encontrou; marcas aparecem em 15% e mutacoes em nenhum. Isso e coerente com a
Fase 1 do briefing (Normalidade), mas significa que **a promessa do jogo so fica
visivel na segunda ou terceira semana**. Se o objetivo for enganchar antes
disso, o caminho e antecipar marcas — nao acelerar mutacoes, que perderiam peso.

**2. Prazo longo converge.** A distancia media cai de 0.94 (7 dias) para 0.47
(90 dias): jogadores tendem a acumular *tudo* em vez de escolher um caminho. Ja
existe mitigacao no conteudo — caminhos mutuamente exclusivos declarados com
condicoes `absent` (Corpo Mineral x Carne de Vidro, Sorte Vazia x Sorte
Caotica). Para uma escala de meses isso precisa virar politica de conteudo, e
nao excecao: **toda familia de mutacao/padrao de Sorte deveria ter um par que a
exclui.** E o principal risco de longo prazo identificado ate aqui.

**3. Itens abandonados sao a mecanica mais barata do sistema.** Deixar um item
no chao gera um destino inteiro (Lanterna Perdida) sem custo de conteudo novo.
Vale expandir antes de acrescentar itens.

**4. Sorte negativa esta funcionando como espaco, nao como penalidade.** A
"Porta sem Predio" so existe para quem esta com Sorte baixa ou Instabilidade
alta, e o desfecho de atravessa-la exige Sorte < -25. E o comportamento pedido
na sec. 4, e e o tipo de coisa que gera a pergunta "espera, isso pode
acontecer?".

## O que ja da para jogar

`jogo/anomalia.html`: uma pagina, sem rede, com save local. Explorar um dia por
vez, usar e largar coisas, aceitar ou recusar pactos, ver perfil, historico dos
objetos e linha de existencia. E o mesmo motor e o mesmo conteudo de `src/`,
empacotados em um arquivo.

## O que nao esta no MVP

- app nativo empacotado e arte;
- backend persistente (o contrato de autoridade esta em `ServerState`, mas nao
  ha banco, autenticacao ou fila);
- transporte Bluetooth (a regra de proximidade esta implementada; o BLE e
  transporte);
- combate (sec. 21 — deliberadamente adiado; o que existe e `damage` por tipo,
  que ja alimenta reacoes);
- itens viajantes circulando de verdade entre muitos jogadores: o Radio Perdido
  ja evolui por numero de transferencias, mas isso so ganha vida com populacao
  real.

## Proximos passos sugeridos, em ordem

1. **Backend**: implementar `ServerState` sobre banco, com transacao real na
   troca e replay verificavel por seed. Nada mais depende tanto disso.
2. **Cliente minimo**: perfil, linha de existencia, ficha de item e uma acao de
   explorar. `src/tools/profile.ts` ja define exatamente o que a tela mostra.
3. **Politica de exclusao mutua no conteudo** (achado 2), antes de acrescentar
   volume de conteudo novo.
4. **Segunda regiao**, para validar que o registro aguenta conteudo novo sem
   tocar no motor — e a prova final da arquitetura orientada a dados.
