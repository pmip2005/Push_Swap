# push_swap explicado

Site interativo em HTML, CSS e JavaScript puro. Não precisa de internet nem de instalar nada.
Explica **cada função** do projeto push_swap com o código C real, um **depurador passo a passo**, as dependências entre funções e as partes mais difíceis.

- **Duas línguas:** português e inglês (botões **PT / EN** no topo). O depurador mantém o passo atual quando mudas de língua.
- **Dois temas:** claro e escuro (botão ☾ / ☀). Sem escolha guardada, segue o tema do sistema e muda com ele (por exemplo, o modo noturno do telemóvel). A barra do browser no telemóvel também muda de cor. O contraste de todos os pares texto/fundo cumpre WCAG AA (verificado por `tools/contraste.py`).
- **Telemóvel:** menu ☰, lista de funções que abre e fecha, depurador com a nota primeiro, depois o código e depois o estado. Desliza o dedo ← → sobre o estado para mudar de passo. Botões maiores para o dedo.
- **Animações:** no depurador, as caixas deslizam de A para B quando há um `pb`/`pa` e as variáveis que mudaram piscam. O laboratório anima cada operação com interpolação. Se o sistema pedir "reduzir movimento", as animações são desligadas.

## Como abrir

**Opção 1:** duplo clique em `index.html`.

**Opção 2:** com o servidor local em Python (necessário para o botão "copiar link"):

```sh
cd push_swap_explicacao
python3 servir.py          # abre http://localhost:8000 no browser
python3 servir.py 9000     # outra porta
```

**No telemóvel** (o PC e o telemóvel na mesma rede Wi-Fi):

```sh
python3 servir.py --rede   # mostra o endereço para abrir no telemóvel, ex.: http://192.168.1.20:8000/
```

Com `--rede`, qualquer aparelho dessa rede pode abrir o site enquanto o servidor estiver ligado. Fecha-o com Ctrl+C.

Funciona em Chrome, Firefox, Edge e Safari recentes, no computador e no telemóvel.

## As páginas

| Página | O que tem |
|---|---|
| **Início** | O problema, a tabela das 11 operações, um jogo para ordenar à mão (botões ou teclas `s p P r R`, Backspace desfaz) e comparar com o push_swap, e o programa em 6 passos. |
| **Estruturas** | `t_node`, `t_stack`, `t_ps`, `t_op`, `t_stats`, `t_strategy`, `t_loc` e `t_chunk`: o código do header, cada campo e o porquê do desenho. Tem um **laboratório de ponteiros**: carregas em `stack_push`, `stack_pop`, `stack_rotate`… (as funções reais) e vês os `above`/`below` mudar. |
| **Fluxo** | O caminho do `argv` até ao `stdout`, a decisão do `sort_stack` e a **árvore de chamadas real** para os argumentos que escreveres, com contagem de chamadas. |
| **Funções** | As 107 funções agrupadas por tema, com pesquisa (tecla `/`). |
| **Página de uma função** | Explicação técnica e "a parte difícil", quem ela chama e quem a chama, anterior/seguinte, e o **depurador**: código C com a linha atual, variáveis (as que mudaram ficam destacadas), stacks, ponteiros ou arrays, e o output. Teclas: ← → passo, espaço play, Home/End. O botão 🔗 copia o link do passo atual. |
| **Dependências** | Grafo de chamadas lido do código C. Clica numa função para ver o que ela chama (azul) e quem a chama (laranja); duplo clique abre a página. Dá para esconder grupos e ver chamadas indiretas. |
| **Laboratório** | O push_swap completo: gera 5/100/500 números (aleatórios, quase ordenados, rodados, invertidos…), corre com qualquer estratégia e mostra a nota, o checker e o `--bench`. Anima as barras operação a operação (espaço = play, → = uma operação) e compara as 4 estratégias num gráfico. Inclui um playground do checker (bónus). |
| **Partes difíceis** | 13 conceitos (lista duplamente ligada, ranks, overflow, buffer peephole, desordem sem floats, LIS, inserção mais barata, janela do chunk sort, quick sort de 3 vias, ponteiro para função, operador vírgula…) e perguntas prováveis na defesa. |

Os links podem levar a entrada e o passo: `#/f/lis_lengths?in=2%205%200&step=10`.

## Estrutura da pasta

```
push_swap_explicacao/
├── index.html            página única (router por #)
├── servir.py             servidor local que abre o browser
├── css/style.css         temas claro/escuro (variáveis), layout e animações
├── js/
│   ├── i18n.js           PT/EN: L('pt', 'en') e tr() para os textos do depurador
│   ├── i18n_traces.js    tradução inglesa das notas do depurador
│   ├── sources.js        o código C/H/Makefile do projeto (gerado)
│   ├── engine.js         o push_swap e o checker reescritos em JS, função a função
│   ├── tracer.js         motor do depurador (passos, linhas, formatação de valores)
│   ├── traces_core.js    passo a passo: main, parsing, stacks, operações, buffer, bench, bónus
│   ├── traces_sort.js    passo a passo: casos pequenos, Simple, Medium, Complex
│   ├── catalog.js        textos de cada função (PT) e exemplos
│   ├── catalog_en.js     textos de cada função (EN)
│   ├── views.js          código, stacks, ponteiros, arrays, animações e o depurador
│   ├── graph.js          grafo de dependências
│   ├── lab.js            laboratório, animação em canvas e checker
│   ├── pages.js          as páginas
│   └── app.js            router, língua e tema
└── tools/
    ├── gerar_fontes.py   gera js/sources.js a partir do projeto
    ├── contraste.py      verifica o contraste dos dois temas (WCAG)
    ├── validar.js        compara o motor JS com os binários C
    └── testar_tracos.js  testa todos os depuradores, nas duas línguas
```

## O motor JS é igual ao C?

Sim, e está verificado. `js/engine.js` tem as mesmas funções, com os mesmos nomes e a mesma lógica do C.
`tools/validar.js` corre o motor e os binários `push_swap` e `checker` com as mesmas entradas e compara a saída byte a byte:

```sh
cd ../Push_Swap && make && make bonus && cd -
node tools/validar.js ../Push_Swap
# OK: 880 cases, the JavaScript engine is equal to the C programs.
```

## Testes

```sh
node tools/testar_tracos.js     # 107 funções, todos os exemplos, PT e EN
python3 tools/contraste.py      # contraste dos temas claro e escuro
node tools/validar.js ../Push_Swap
```

`testar_tracos.js` falha se uma função do C não tiver página, se uma linha do depurador já não existir no código, se faltar o texto inglês de uma função ou se uma nota do depurador ficar em português no modo inglês.

## Se o código C mudar

```sh
python3 tools/gerar_fontes.py ../Push_Swap   # atualiza o código mostrado
node tools/testar_tracos.js
node tools/validar.js ../Push_Swap
```

Se mudares a lógica do C, muda também a função equivalente em `js/engine.js` e o passo a passo em `traces_*.js`.
Se criares notas novas no depurador, junta a tradução em `js/i18n_traces.js` (o teste avisa).
