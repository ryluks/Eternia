# ANOMALIA — nucleo do MVP (Cidade Cinzenta)

Jogo de exploracao persistente onde o jogador nao sobe de nivel: ele acumula
historia. Este repositorio contem o **nucleo de simulacao** do MVP — a parte que
precisa estar certa antes de existir tela, servidor ou app.

A hipotese que o MVP existe para provar (briefing, sec. 31):

> dois jogadores que comecam iguais conseguem, em pouco tempo, virar personagens
> diferentes de um jeito interessante?

Resposta medida pelo harness de divergencia, 20 jogadores, mesma configuracao
inicial, seeds diferentes:

```
--- 7 DIAS ---                  --- 30 DIAS ---
personagens distintos: 20/20    personagens distintos: 20/20
distancia media:       0.94     distancia media:       0.77
com marcas:            15%      com marcas:            100%
itens transformados:   8        itens transformados:   126
reacoes descobertas:   3        reacoes descobertas:   16
```

## Rodando

Requer Node 22.18+ (as fontes sao TypeScript executado direto, sem build).

```bash
npm install          # so typescript + @types/node, para o typecheck
npm test             # testes do motor, do conteudo e da divergencia
npm run typecheck    # tsc --noEmit
npm run divergence   # metrica principal de design (sec. 33)
npm run profile      # dois personagens, 14 dias, dois perfis diferentes
```

## O que existe aqui

| area | onde | o que faz |
| --- | --- | --- |
| Cinco atributos com origem | `src/core/attributes.ts` | valor + de onde veio cada ponto (Pilar 2) |
| Sorte como possibilidade | `src/core/luck.ts` | janelas de Sorte, padroes, livro-razao de destino |
| Tags | `src/core/tags.ts` | indice do que esta presente agora, com fonte |
| Itens | `src/model/item.ts` | instancia != tipo, estado, historico, memoria oculta |
| Personagem | `src/model/character.ts` | marcas, mutacoes, pactos, conhecimento, linha de existencia |
| Condicoes e efeitos | `src/engine/conditions.ts`, `effects.ts` | a DSL de dados que todo conteudo usa |
| Reacoes | `src/engine/reactions.ts` | combinacao emergente, em cascata, com pista narrativa |
| Evolucao de itens | `src/engine/evolution.ts` | uso, abandono, tempo, encontro |
| Eventos e regiao | `src/engine/events.ts` | a Cidade Cinzenta respondendo a quem entra nela |
| Morte | `src/engine/death.ts` | consequencia sem apagar progresso |
| Encontros | `src/engine/encounters.ts` | servidor como autoridade, troca atomica, consentimento |
| Conteudo do MVP | `src/content/` | 20 reliquias, 11 marcas, 10 mutacoes, 6 pactos, 25 reacoes, 15 eventos |
| Perfil e timeline | `src/tools/profile.ts` | a tela mais importante do jogo, em texto |
| Divergencia | `src/tools/divergence.ts` | a metrica principal de design |

## O que NAO existe aqui (e por que)

- **App nativo (Android/iOS)** e **arte**: o jogo roda como pagina em qualquer
  navegador (`jogo/anomalia.html`); o que falta e empacotar e ilustrar.
- **Backend persistente**: `ServerState` (em `src/engine/encounters.ts`) define o
  contrato de autoridade e atomicidade que o backend precisa implementar; nao ha
  banco nem autenticacao.
- **Transporte Bluetooth**: implementado o que importa para a regra — a sessao
  de proximidade e sua validacao (`ProximitySession`). O BLE em si e transporte,
  e nao decide nada.
- **Combate**: deliberadamente fora do MVP (sec. 21). O que existe e o modelo de
  dano por tipo (`damage`), que ja alimenta reacoes.

## Jogar

`jogo/anomalia.html` e o jogo: **um arquivo so**, sem servidor, sem instalacao e
sem rede. Abra no navegador do celular ou do computador (no celular, "Adicionar
a tela de inicio" deixa em tela cheia). O progresso fica salvo no proprio
aparelho.

**O laco:** cada dia tem duas acoes. Voce escolhe **para onde ir** (ruas,
predios, estacao, becos, mercado, tuneis, terreno vazio), o lugar oferece um
gancho, e voce decide **como agir** - cada caminho mostra o risco e, antes de
resolver, quais possibilidades cabem ali para a sua Sorte. Insistir abre o
extremo dos dois lados; e assim que se chega no que quase ninguem viu. Gastando
um fragmento da para **empurrar a propria Sorte** por um dia, para qualquer um
dos lados, e ver o espaco de possibilidades mudar na hora. Quando as acoes
acabam, voce dorme: pactos cobram, itens mudam de estado, reacoes acontecem.

Fora disso: usar, largar e recuperar coisas (o que fica no chao vira outra
coisa), aceitar ou recusar pactos, e acompanhar o perfil, o historico de cada
objeto e a linha de existencia.

```bash
npm run build:game   # reconstroi jogo/anomalia.html a partir de src/
npm run game         # constroi e serve em http://localhost:8080
```

O cliente nao tem copia paralela do jogo: ele importa o mesmo motor e o mesmo
conteudo de `src/`, e o esbuild empacota tudo em uma pagina.

## Documento geral (site)

`site/index.html` e o documento geral do projeto — visao, pilares, sistemas,
arquitetura, escopo do MVP e metricas — em uma pagina estatica autossuficiente
(sem build, sem dependencia alem das fontes do Google Fonts).

Deploy no Netlify, de dois jeitos:

- **arrastar e soltar**: jogue a pasta `site/` em <https://app.netlify.com/drop>;
- **conectando o repositorio**: o `netlify.toml` na raiz ja define
  `publish = "site"` e nenhum comando de build.

Para ver localmente: `python3 -m http.server -d site 8000`.

Documentacao tecnica: [arquitetura](docs/arquitetura.md) ·
[como escrever conteudo](docs/conteudo.md) ·
[escopo, metricas e achados do MVP](docs/mvp.md)
