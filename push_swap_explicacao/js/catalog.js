/*
 * catalog.js - the text of every function page: groups, explanations
 * (technical, the hard part) and demo inputs.
 *
 * id     : name used by the page and by TRACES (main of checker_bonus.c
 *          is "checker_main")
 * cname  : name in the C file, when it is not the id
 * input  : default input of the debugger; presets: other examples
 */
'use strict';

const GROUPS = [
	{ id: 'main', title: 'Programa principal e flags', icon: '🚀' },
	{ id: 'parse', title: 'Leitura dos números (parsing)', icon: '🔎' },
	{ id: 'stack', title: 'Stacks: lista duplamente ligada', icon: '🧱' },
	{ id: 'ops', title: 'As 11 operações', icon: '🎮' },
	{ id: 'buffer', title: 'Buffer de operações e saída', icon: '📝' },
	{ id: 'disorder', title: 'Desordem e escolha da estratégia', icon: '🧭' },
	{ id: 'tools', title: 'Ferramentas comuns', icon: '🧰' },
	{ id: 'small', title: 'Casos pequenos e formas fáceis', icon: '🐣' },
	{ id: 'simple', title: 'Simple: inserção com LIS, O(n²)', icon: '🐢' },
	{ id: 'medium', title: 'Medium: chunk sort, O(n√n)', icon: '🐇' },
	{ id: 'complex', title: 'Complex: quick sort de 3 vias, O(n log n)', icon: '🚄' },
	{ id: 'bench', title: '--bench: as métricas', icon: '📊' },
	{ id: 'bonus', title: 'Bónus: o checker', icon: '✅' }
];

const A_B = 'Formato: números de A | números de B (o primeiro número é o topo).';
const A_B_OPS = A_B + ' Opcional: | operações que já estão no buffer (ex.: "| pb") para ver o buffer a cancelar ou juntar.';

const CATALOG = [
	/* ---------------- main ---------------- */
	{
		id: 'main', file: 'main.c', group: 'main',
		input: '--bench 3 2 5 1 4', presets: ['3 2 5 1 4', '--simple "8 3 5" 1 9 2', '5 4 3 2 1', '1 1', '', '--complex 4 9 x'],
		help: 'Os argumentos como na shell (aspas juntam vários números num argumento).',
		tech: 'Inicializa a struct t_ps (que guarda as duas stacks, as estatísticas, a estratégia e o buffer de operações) com {0}. Depois chama, por ordem: read_flags → parse_arguments → measure_disorder → sort_stack → flush_ops → print_bench (se --bench) → free_all. Os erros de parsing escrevem "Error\\n" no fd 2 e devolvem 1; sem argumentos devolve 0 sem escrever nada.',
		hard: 'A ORDEM importa: a desordem é medida ANTES de qualquer operação (o subject pede isso) e as operações só são escritas no fim (flush_ops), depois de o buffer as ter otimizado. Passar &argc e &argv a read_flags deixa essa função "consumir" as flags e o main continua só com os números.'
	},
	{
		id: 'read_flags', file: 'flags.c', group: 'main',
		input: '--bench --medium 3 1 2', presets: ['--simple 5 4', '--bench --bench 1', '--simple --complex 1', '--fast 1', '3 --simple'],
		help: 'Argumentos como na shell.',
		tech: 'Recebe int *argc e char ***argv (ponteiros) para os poder alterar: cada flag aceite faz (*argc)-- e (*argv)++, ou seja, o array passa a começar no argumento seguinte. strategy_value traduz o texto num t_strategy ou -1. has_strategy impede duas estratégias; !ps->bench impede dois --bench.',
		hard: 'char ***argv: é um ponteiro para o argv do main. (*argv)[1] é o primeiro argumento depois do nome do programa. Fazer (*argv)++ desliza o início do array uma casa, por isso o argv[1] seguinte já é o próximo argumento. Flags repetidas ou desconhecidas NÃO dão erro aqui: ficam para o parsing, que não as aceita como número e escreve "Error".'
	},
	{
		id: 'same_word', file: 'flags.c', group: 'main',
		input: '--bench | --bench', presets: ['--bench | --benchmark', '--simple | --simplex', ' | --bench'],
		help: 'Formato: palavra 1 | palavra 2.',
		tech: 'Avança os dois ponteiros enquanto *left não é \\0 e as letras são iguais. No fim, compara as letras atuais: só são iguais se ambas forem \\0 (fim das duas palavras).',
		hard: 'Não chega comparar até ao fim de uma: "--bench" e "--benchX" diferem só no fim. Por isso o return compara *left == *right depois do ciclo: só é verdade quando as duas acabam juntas.'
	},
	{
		id: 'strategy_value', file: 'flags.c', group: 'main',
		input: '--medium', presets: ['--simple', '--adaptive', '--bench', 'medium'],
		help: 'Um argumento.',
		tech: 'Quatro chamadas a same_word com as quatro flags de estratégia. Devolve o valor do enum t_strategy (ADAPTIVE=0, SIMPLE=1, MEDIUM=2, COMPLEX=3) ou -1.',
		hard: 'Devolve int (e não t_strategy) para poder usar -1 como "não é estratégia". O chamador faz o cast (t_strategy)value só depois de verificar value >= 0.'
	},

	/* ---------------- parsing ---------------- */
	{
		id: 'parse_arguments', file: 'parse_args.c', group: 'parse',
		input: '3 "1 2" 5', presets: ['4 2 8', '"" 1', '1 2 1', '2147483648', '"  7\t8  "'],
		help: 'Os argumentos (sem flags) como na shell.',
		tech: 'Percorre argv[1..argc-1] e chama append_argument para cada um. Em erro liberta A (stack_clear) e devolve 0. Sem argumentos devolve 1 com A vazia (o main não escreve nada).',
		hard: 'return (stack_clear(a), 0); usa o operador vírgula: executa stack_clear e o valor da expressão é 0. Assim cabe numa linha (regra das 25 linhas da norma).'
	},
	{
		id: 'append_argument', file: 'parse_args.c', group: 'parse',
		input: '3 1 2', presets: ['5 | 3 1', '   ', '4 x 2', '7\\t8\\n9'],
		help: 'Um argumento (pode ter vários números). Opcional: números já em A | argumento. Use \\t ou \\n para tabs e quebras de linha.',
		tech: 'split_whitespace divide o texto por espaços em branco num array de strings terminado em NULL. Um array vazio (argumento "" ou só espaços) é erro. Cada token passa por append_token. No fim, free_tokens liberta o array em qualquer caso.',
		hard: 'Todos os caminhos de saída libertam os tokens (sem leaks): por isso as três saídas usam return (free_tokens(tokens), X);.'
	},
	{
		id: 'append_token', file: 'parse_args.c', group: 'parse',
		input: '5 3 | 7', presets: ['5 3 | 3', '5 3 | 12a', '5 3 | -2147483648', '| +0'],
		help: 'Formato: números já em A | token novo.',
		tech: 'parse_int valida e converte; stack_contains deteta duplicados; node_new cria o nó; stack_push_bottom adiciona-o ao FUNDO de A, para o primeiro argumento ficar no topo.',
		hard: 'Verificar duplicados com stack_contains custa O(n) por número, O(n²) no total. Para 500 números são ~125 000 comparações: instantâneo, e muito mais simples de defender do que uma hash table.'
	},
	{
		id: 'parse_int', file: 'parse_int.c', group: 'parse',
		input: '-2147483648', presets: ['42', '+7', '2147483648', '--5', '-', '12a', '0000123'],
		help: 'Um token.',
		tech: 'Trata o sinal opcional, escolhe o limite (INT_MAX = 2147483647 para positivos, 2147483648 para negativos) e chama parse_magnitude. Só escreve em *value se tudo for válido.',
		hard: 'O limite dos negativos é maior em 1 (INT_MIN = -2147483648). -(long long)INT_MIN faz o cast ANTES de negar: negar INT_MIN como int daria overflow (comportamento indefinido).'
	},
	{
		id: 'parse_magnitude', file: 'parse_int.c', group: 'parse',
		input: '2147483647 | 2147483647', presets: ['2147483648 | 2147483647', '99999999999999999999 | 2147483647', '12a | 2147483647', ' | 2147483647'],
		help: 'Formato: dígitos | limite.',
		tech: 'acc = acc * 10 + digit para cada dígito. Antes de multiplicar testa acc > (limit - digit) / 10: se for verdade, acc * 10 + digit > limit.',
		hard: 'O teste é feito ANTES da conta, por isso nem um número com 50 dígitos causa overflow: com long long e o limite de um int nunca ultrapassamos. Divisão inteira: (limit - digit) / 10 arredonda para baixo, e a desigualdade continua exata.'
	},
	{
		id: 'split_whitespace', file: 'split_whitespace.c', group: 'parse',
		input: '3\\t1\\n2  4', presets: ['  7   8  ', '1\\v2\\f3\\r4', ''],
		help: 'Um texto. Use \\t \\n \\v \\f \\r para os espaços especiais.',
		tech: 'Faz uma cópia do texto em que cada carácter com código 9 a 13 (\\t \\n \\v \\f \\r) vira \' \'; chama ft_split(copy, \' \') e liberta a cópia.',
		hard: 'Trabalhar numa CÓPIA evita alterar o argv do sistema (que é const char *). Normalizar os separadores permite reutilizar um ft_split que só sabe cortar por UM carácter.'
	},
	{
		id: 'free_tokens', file: 'split_whitespace.c', group: 'parse',
		input: '3 1 2', presets: ['a', ''],
		help: 'Tokens separados por espaço.',
		tech: 'Liberta cada string até ao NULL final e depois o array de ponteiros. free_tokens(NULL) é seguro.',
		hard: 'A ordem importa: se libertássemos o array primeiro, perdíamos os ponteiros para as strings (leak) ou líamos memória já libertada.'
	},
	{
		id: 'ft_split', file: 'ft_split.c', group: 'parse',
		input: '  ola  push swap ', presets: ['42', '   ', 'a b c'],
		help: 'Um texto (o separador é o espaço).',
		tech: 'allocate_words conta as palavras e reserva words + 1 ponteiros. O ciclo usa word_len para medir cada palavra e ft_substr para a copiar. Termina com words[count] = NULL.',
		hard: 'i += len + (s[i + len] == c): salta a palavra e, se houver, UM separador. (s[i + len] == c) vale 1 ou 0. Se um malloc falhar a meio, free_words liberta só as count palavras já criadas.'
	},
	{
		id: 'allocate_words', file: 'ft_split.c', group: 'parse',
		input: '  ola  push swap ', presets: ['', 'a', '  '],
		help: 'Um texto (o separador é o espaço).',
		tech: 'Uma palavra começa em i se s[i] != c e (i == 0 ou s[i - 1] == c). Devolve malloc(sizeof(char *) * (words + 1)).',
		hard: 'O +1 é o lugar do NULL final, que diz a quem usa o array onde ele acaba (como o \\0 numa string).'
	},
	{
		id: 'word_len', file: 'ft_split.c', group: 'parse',
		input: 'ola push swap | 4', presets: ['ola push swap | 0', 'ola push swap | 3'],
		help: 'Formato: texto | posição inicial.',
		tech: 'Conta enquanto s[i + len] não é \\0 nem o separador.',
		hard: 'Se i aponta para um separador, devolve 0: o ft_split usa isso para saltar separadores repetidos.'
	},
	{
		id: 'free_words', file: 'ft_split.c', group: 'parse',
		input: 'ola push swap | 2', presets: ['a b | 0'],
		help: 'Formato: palavras | quantas já foram criadas.',
		tech: 'Liberta as primeiras count palavras e o array. Usada só quando um malloc falha a meio do ft_split.',
		hard: 'Não pode procurar o NULL final porque ainda não foi escrito: por isso recebe count.'
	},
	{
		id: 'ft_strlen', file: 'ft_utils.c', group: 'parse',
		input: 'push_swap', presets: ['', 'a b'],
		help: 'Um texto.',
		tech: 'Conta caracteres até \\0. Devolve size_t (tamanho nunca negativo).',
		hard: 'Em C as strings não guardam o tamanho: é preciso percorrer a string toda, O(n).'
	},
	{
		id: 'ft_substr', file: 'ft_utils.c', group: 'parse',
		input: 'ola push swap | 4 | 4', presets: ['ola | 10 | 3', 'ola push | 4 | 99'],
		help: 'Formato: texto | início | tamanho.',
		tech: 'Corrige len se start passar do fim ou se pedir mais do que existe, reserva len + 1 bytes, copia e termina com \\0.',
		hard: 'start além do fim devolve uma string vazia (não NULL): assim quem chama não confunde com erro de malloc.'
	},

	/* ---------------- stacks ---------------- */
	{
		id: 'stack_init', file: 'stack_basic.c', group: 'stack',
		input: '', presets: [],
		help: 'Sem entrada: começa com lixo de memória.',
		tech: 'top = NULL, bottom = NULL, size = 0.',
		hard: 'Variáveis locais em C começam com lixo. Sem isto, o primeiro push lia um top aleatório e o programa rebentava.'
	},
	{
		id: 'stack_push', file: 'stack_basic.c', group: 'stack',
		input: '2 5 8 | 1', presets: [' | 7', '4 | 9'],
		help: 'Formato: stack | valor do nó novo. Mostra todos os ponteiros above/below.',
		tech: 'node->below = top; node->above = NULL; se havia topo, top->above = node, senão bottom = node; top = node; size++.',
		hard: 'Numa lista DUPLAMENTE ligada cada ligação existe nos dois sentidos: é preciso atualizar node->below E top->above. A stack vazia é um caso especial: o nó novo é ao mesmo tempo top e bottom. Tudo O(1).'
	},
	{
		id: 'stack_pop', file: 'stack_basic.c', group: 'stack',
		input: '2 5 8', presets: ['7', ''],
		help: 'Formato: números da stack.',
		tech: 'Guarda o topo, top = top->below, desliga o novo topo (above = NULL) ou, se ficou vazia, bottom = NULL; size--; limpa os ponteiros do nó tirado.',
		hard: 'Limpar popped->above/below evita que o nó retirado continue a apontar para a stack antiga: se fosse inserido noutra stack sem isto, podia criar ciclos.'
	},
	{
		id: 'stack_send', file: 'stack_basic.c', group: 'stack',
		input: '1 2 3 | 9', presets: [' | 4 5', '7 | '],
		help: 'Formato: origem | destino.',
		tech: 'stack_pop da origem + stack_push no destino. É a base de pa e pb.',
		hard: 'Se a origem está vazia, stack_pop devolve NULL e a função não faz nada (não há push de NULL).'
	},
	{
		id: 'stack_swap', file: 'stack_basic.c', group: 'stack',
		input: '1 2 3', presets: ['5', '8 9'],
		help: 'Formato: números da stack.',
		tech: 'pop → first, pop → second, push(first), push(second): second fica no topo.',
		hard: 'Reutilizar pop/push é mais seguro do que trocar 6 ponteiros à mão (fácil de errar). Custa um pouco mais, mas continua O(1).'
	},
	{
		id: 'stack_push_bottom', file: 'stack_extra.c', group: 'stack',
		input: '2 5 8 | 9', presets: [' | 1'],
		help: 'Formato: stack | valor do nó novo.',
		tech: 'node->below = NULL; node->above = bottom; se havia fundo, bottom->below = node, senão top = node; bottom = node; size++.',
		hard: 'O parsing usa-a para manter a ordem dos argumentos: "./push_swap 3 1 2" dá A = 3 (topo), 1, 2 (fundo).'
	},
	{
		id: 'stack_pop_bottom', file: 'stack_extra.c', group: 'stack',
		input: '2 5 8', presets: ['7'],
		help: 'Formato: números da stack.',
		tech: 'Espelho de stack_pop, usando bottom e above.',
		hard: 'É POR ISTO que a lista é duplamente ligada: sem o ponteiro above, para encontrar o novo fundo era preciso percorrer a lista toda (O(n)) em cada rra.'
	},
	{
		id: 'stack_rotate', file: 'stack_extra.c', group: 'stack',
		input: '1 2 3 4', presets: ['7'],
		help: 'Formato: números da stack.',
		tech: 'stack_push_bottom(stack, stack_pop(stack)). Base de ra/rb/rr.',
		hard: 'Numa só linha: o C avalia primeiro o argumento (stack_pop) e só depois chama stack_push_bottom.'
	},
	{
		id: 'stack_reverse_rotate', file: 'stack_extra.c', group: 'stack',
		input: '1 2 3 4', presets: ['7'],
		help: 'Formato: números da stack.',
		tech: 'stack_push(stack, stack_pop_bottom(stack)). Base de rra/rrb/rrr.',
		hard: 'O(1) graças ao ponteiro bottom e ao above de cada nó.'
	},
	{
		id: 'stack_clear', file: 'stack_extra.c', group: 'stack',
		input: '1 2 3', presets: [''],
		help: 'Formato: números da stack.',
		tech: 'while (size) free(stack_pop(stack)).',
		hard: 'Como stack_pop atualiza size, o ciclo acaba sozinho. Valgrind: 0 bytes perdidos.'
	},
	{
		id: 'stack_is_sorted', file: 'stack_checks.c', group: 'stack',
		input: '1 3 7 9', presets: ['1 9 3', '5', ''],
		help: 'Formato: números da stack.',
		tech: 'Compara cada nó com o de baixo; ao primeiro par fora de ordem devolve 0.',
		hard: 'Verificar só vizinhos chega: se cada par vizinho está em ordem, a lista toda está (transitividade). O(n).'
	},
	{
		id: 'stack_contains', file: 'stack_checks.c', group: 'stack',
		input: '4 8 15 16 | 15', presets: ['4 8 | 9'],
		help: 'Formato: números da stack | valor procurado.',
		tech: 'Procura linear, O(n). Usada para detetar duplicados no parsing.',
		hard: 'Compara VALORES (int), não ponteiros.'
	},
	{
		id: 'node_new', file: 'stack_checks.c', group: 'stack',
		input: '42', presets: ['-7'],
		help: 'Um valor.',
		tech: 'malloc de um t_node; value = value, index = -1 (rank por calcular), keep = 0, above = below = NULL.',
		hard: 'malloc não limpa a memória: TODOS os campos têm de ser escritos. Se malloc falhar devolve NULL e o parsing dá Error.'
	},

	/* ---------------- ops (filled by makeOpEntries below) ---------------- */

	/* ---------------- buffer and output ---------------- */
	{
		id: 'record_op', file: 'ops_buffer.c', group: 'buffer',
		input: 'ra pb | pa', presets: ['ra | rb', 'sa | sb', 'rr | rrr', 'pb | pb', ' | sa'],
		help: 'Formato: operações já no buffer | operação nova.',
		tech: 'Otimização "peephole": compara com ops[ops_len - 1]. Se inverse_of(last) == op, ops_len-- (cancela as duas). Se merge_of(last, op) existe, substitui a última pela combinada. Senão, guarda no fim (com grow se estiver cheio).',
		hard: 'O resultado final nas stacks é EXATAMENTE o mesmo, mas com menos linhas. Funciona em cadeia: "pb pa" cancela e, a seguir, a operação antes do pb volta a ser a última e pode cancelar com a próxima. Os algoritmos ficam simples (não precisam de se preocupar com isto) e a saída fica mais curta.'
	},
	{
		id: 'inverse_of', file: 'ops_buffer.c', group: 'buffer',
		input: 'ra', presets: ['pa', 'rrb', 'rr', 'sa'],
		help: 'Uma operação (ra, OP_RA, ...).',
		tech: 'pa↔pb, ra↔rra, rb↔rrb, rr↔rrr. Swaps são o próprio inverso.',
		hard: 'sa duas vezes = nada, por isso inverse_of(sa) = sa.'
	},
	{
		id: 'merge_of', file: 'ops_buffer.c', group: 'buffer',
		input: 'ra rb', presets: ['rb ra', 'rra rrb', 'sa sb', 'ra rra'],
		help: 'Duas operações seguidas.',
		tech: 'ra+rb → rr, rra+rrb → rrr, sa+sb → ss (por qualquer ordem). Senão OP_NONE.',
		hard: 'Só junta operações em stacks DIFERENTES: ra+ra não é rr.'
	},
	{
		id: 'grow', file: 'ops_buffer.c', group: 'buffer',
		input: 'ra pb sa pa', presets: [''],
		help: 'As operações do buffer cheio.',
		tech: 'ops_cap: 0 → 1024, depois ×2. malloc do array novo, cópia, free do antigo. Se malloc falhar: exit_error.',
		hard: 'Duplicar (e não somar 1) faz com que o custo total das cópias seja O(n): custo amortizado O(1) por operação. Se o malloc falhar, a saída ficaria incompleta e seria um KO: por isso termina com Error.'
	},
	{
		id: 'flush_ops', file: 'ops_output.c', group: 'buffer',
		input: '3 2 5 1 4', presets: ['2 1'],
		help: 'Números: ordena-os primeiro e depois mostra a escrita do buffer.',
		tech: 'Para cada op do buffer: escreve op_name + "\\n" no stdout e incrementa stats.count[op].',
		hard: 'As contagens do --bench são feitas AQUI, ou seja, contam exatamente o que foi escrito (depois do peephole), não o que os algoritmos pediram.'
	},
	{
		id: 'op_name', file: 'ops_output.c', group: 'buffer',
		input: 'OP_RRA', presets: ['OP_SA', 'OP_RRR', '7'],
		help: 'Um código (OP_RRA, rra ou um número 0-10).',
		tech: 'Cadeia de ifs do código t_op para a string.',
		hard: 'Devolve strings literais (constantes): não precisam de free. O checker (bónus) reutiliza-a para reconhecer as linhas.'
	},
	{
		id: 'exit_error', file: 'ops_output.c', group: 'buffer',
		input: '3 1 2 | 5 | ra pb', presets: [],
		help: A_B,
		tech: 'free_all + "Error\\n" no stderr + exit(1). Usada quando um malloc falha a meio da ordenação.',
		hard: 'Mesmo a sair com erro, o subject exige zero leaks: por isso liberta antes do exit.'
	},
	{
		id: 'free_all', file: 'ops_output.c', group: 'buffer',
		input: '3 1 2 | 5 | ra pb', presets: [],
		help: A_B_OPS,
		tech: 'stack_clear em A e B, free(ops) e campos a 0/NULL.',
		hard: 'Pôr ops = NULL depois do free torna seguro chamar free_all duas vezes (free(NULL) não faz nada).'
	},
	{
		id: 'ft_putstr_fd', file: 'ft_utils.c', group: 'buffer',
		input: 'Error\\n | 2', presets: ['sa\\n | 1'],
		help: 'Formato: texto | fd (1 = stdout, 2 = stderr).',
		tech: 'write(fd, s, ft_strlen(s)): um só system call.',
		hard: 'O checker lê o stdout. Por isso "Error" e o --bench vão para o stderr: não estragam a lista de operações.'
	},
	{
		id: 'ft_putnbr_fd', file: 'ft_utils.c', group: 'buffer',
		input: '-4205 | 1', presets: ['7 | 1', '2147483647 | 2'],
		help: 'Formato: número | fd.',
		tech: 'Recursão: se n >= 10, escreve primeiro n / 10; depois o último dígito \'0\' + n % 10. Trata o sinal no início.',
		hard: 'A recursão inverte a ordem naturalmente: o dígito mais à esquerda é escrito pela chamada mais funda. n é long long, por isso -n nunca dá overflow para valores de int.'
	},

	/* ---------------- disorder and strategy ---------------- */
	{
		id: 'measure_disorder', file: 'disorder.c', group: 'disorder',
		input: '3 1 2 5 4', presets: ['1 2 3 4', '4 3 2 1', '7'],
		help: 'Os números de A.',
		tech: 'mistakes = pares fora de ordem (count_mistakes); pairs = n(n-1)/2. disorder = mistakes / pairs, mas guardam-se os dois inteiros.',
		hard: 'Tem de ser chamada ANTES de qualquer operação. pairs é long long: com 100 000 números, n(n-1)/2 já não cabe num int.'
	},
	{
		id: 'count_mistakes', file: 'disorder.c', group: 'disorder',
		input: '3 1 2 4', presets: ['1 2 3', '3 2 1'],
		help: 'Os números de A.',
		tech: 'Dois ciclos encaixados: para cada first, percorre todos os second abaixo e soma (first->value > second->value). É o número de inversões.',
		hard: 'São O(n²) COMPARAÇÕES, mas zero operações de push_swap: o subject só conta operações. Para 500 números são ~125 000 comparações, nada.'
	},
	{
		id: 'disorder_regime', file: 'strategy.c', group: 'disorder',
		input: '10 45', presets: ['0 45', '9 45', '22 45', '30 45'],
		help: 'Formato: mistakes pairs.',
		tech: 'disorder < 0.2 → SIMPLE; < 0.5 → MEDIUM; senão COMPLEX. Os limiares vêm do enunciado.',
		hard: 'Compara INTEIROS: mistakes * 5 < pairs é o mesmo que mistakes/pairs < 0.2, sem floats nem erros de arredondamento junto ao limite. mistakes == 0 (lista ordenada ou com 1 elemento) vai para SIMPLE.'
	},
	{
		id: 'sort_stack', file: 'strategy.c', group: 'disorder',
		input: '5 1 4 2 3 9 8 7', presets: ['--simple 5 1 4 2 3 9 8 7', '--medium 5 1 4 2 3 9 8 7', '4 5 6 1 2 3', '9 8 7 6 5 4', '2 1 3'],
		help: 'Opcional: uma flag de estratégia, depois os números.',
		tech: 'regime = strategy, ou disorder_regime se for ADAPTIVE. Se já está ordenada: nada. Adaptativo com ≤ 5: sort_five. Adaptativo com forma fácil: sort_shape. Senão simple_sort / chunk_sort / quick_sort conforme o regime.',
		hard: 'Os atalhos (≤5 e formas) só se usam no modo ADAPTIVE: com uma flag forçada, o programa usa sempre o algoritmo pedido (é o que o subject quer comparar). O regime gravado continua a ser o da desordem, para o --bench mostrar a classe certa.'
	},

	/* ---------------- tools ---------------- */
	{
		id: 'assign_indices', file: 'sort_utils.c', group: 'tools',
		input: '40 -3 17 900 5', presets: ['3 1 2'],
		help: 'Os números de A.',
		tech: 'Para cada nó, index = quantos valores de A são menores. O(n²) comparações, zero operações.',
		hard: 'Depois disto os algoritmos só trabalham com ranks 0..n-1 sem buracos. Isso permite pivôs exatos (n/3, 2n/3), janelas por rank e saber qual é o próximo maior sem procurar valores.'
	},
	{
		id: 'forward_is_cheaper', file: 'sort_utils.c', group: 'tools',
		input: '2 10', presets: ['7 10', '5 10'],
		help: 'Formato: posição tamanho.',
		tech: 'position (ra) < size - position (rra)?',
		hard: 'Em empate (position == size/2) escolhe rodar para baixo; ambos custam o mesmo.'
	},
	{
		id: 'node_position', file: 'sort_utils.c', group: 'tools',
		input: '9 4 7 1 | | 7', presets: ['9 4 7 1 | | 5'],
		help: 'Formato: A | B | valor do nó a procurar (em A).',
		tech: 'Percorre a partir do topo até encontrar o PONTEIRO target. Devolve -1 se não existir.',
		hard: 'Compara endereços (scan != target), não valores: procura aquele nó concreto.'
	},
	{
		id: 'bring_to_top', file: 'sort_utils.c', group: 'tools',
		input: '9 4 7 1 3 | | 1', presets: ['9 4 7 1 3 | | 4', '5 | 8 2 6 0 | 6'],
		help: 'Formato: A | B | valor do nó a levar ao topo (procura em A e depois em B).',
		tech: 'Calcula a posição; escolhe ra/rb se a posição está na metade de cima, rra/rrb se está na de baixo; repete até target ser o topo.',
		hard: 'void (*rotate)(t_ps *) é um PONTEIRO PARA FUNÇÃO: guarda qual das 4 operações usar e chama-a no ciclo. Evita escrever 4 ciclos quase iguais.'
	},

	/* ---------------- small cases and shapes ---------------- */
	{
		id: 'sort_small', file: 'sort_small.c', group: 'small',
		input: '3 1 2', presets: ['2 1', '1 2 3', '3 2 1'],
		help: 'Até 3 números.',
		tech: 'Ordenada: nada. 2 elementos: sa. 3 elementos: sort_three.',
		hard: 'Com 3 elementos há 6 ordens possíveis e todas se resolvem com no máximo 2 operações.'
	},
	{
		id: 'sort_three', file: 'sort_small.c', group: 'small',
		input: '3 1 2', presets: ['1 3 2', '2 3 1', '3 2 1', '2 1 3'],
		help: 'Exatamente 3 números.',
		tech: 'Encontra o maior. Topo → ra; meio → rra; fundo → nada. Depois sa se o topo for maior do que o segundo.',
		hard: 'Depois de o maior estar no fundo, só sobram 2 ordens possíveis para os de cima: certa ou trocada. Máximo 2 operações.'
	},
	{
		id: 'find_min', file: 'sort_small.c', group: 'small',
		input: '5 2 8 1 9', presets: [],
		help: 'Os números de A.',
		tech: 'Procura linear pelo menor value; devolve o nó.',
		hard: 'Compara values (não ranks) porque sort_five corre sem assign_indices.'
	},
	{
		id: 'sort_five', file: 'sort_small.c', group: 'small',
		input: '5 2 4 1 3', presets: ['2 1 3 4 5', '5 4 3 2 1', '3 1 2 5'],
		help: '4 ou 5 números (também funciona com 3).',
		tech: 'Enquanto size > 3 e não ordenada: bring_to_top(min) + pb. Depois sort_small e pa até B esvaziar.',
		hard: 'Pára cedo se A já estiver ordenada (ex.: 2 1 3 4 5: depois de tirar o 1, o resto já está ordenado). No máximo ~12 operações para 5 números.'
	},
	{
		id: 'sort_shape', file: 'shapes.c', group: 'small',
		input: '4 5 6 1 2 3', presets: ['9 8 7 6 5', '3 1 2 5 4'],
		help: 'Os números de A.',
		tech: 'rotation_start encontra o início de uma lista ordenada rodada → bring_to_top. is_reversed → sort_reversed (~3n). Senão devolve 0.',
		hard: 'Uma lista rodada tem desordem alta (pode chegar a 0.5) e iria para o quick sort, mas basta rodar: 250 operações em vez de milhares. Tudo em O(n), por isso não quebra nenhuma classe de complexidade.'
	},
	{
		id: 'rotation_start', file: 'shapes.c', group: 'small',
		input: '4 5 6 1 2 3', presets: ['4 5 6 1 2 7', '1 2 3', '3 1 2 4'],
		help: 'Os números de A.',
		tech: 'Conta as descidas (scan > scan->below). Mais de uma → NULL. Com uma: o fundo tem de ser menor do que o topo (o círculo fecha bem). Devolve o nó a seguir à descida (o mínimo).',
		hard: 'Sem o teste final, "4 5 6 1 2 7" passaria (só uma descida), mas 7 > 4 quebra a ordem circular.'
	},
	{
		id: 'is_reversed', file: 'shapes.c', group: 'small',
		input: '9 7 4 1', presets: ['9 7 8 1'],
		help: 'Os números de A.',
		tech: 'Ao primeiro par a subir devolve 0.',
		hard: 'É chamada só depois de rotation_start falhar.'
	},
	{
		id: 'sort_reversed', file: 'shapes.c', group: 'small',
		input: '6 5 4 3 2 1', presets: ['9 7 4 1'],
		help: 'Números em ordem decrescente.',
		tech: 'Enquanto A não está vazia: rra (o menor vem ao topo) + pb. Depois pa até B esvaziar. A fica ordenada.',
		hard: 'Seriam 3n operações, mas o total é 3n - 5 (295 para 100, 1495 para 500): o último rra não faz nada (A só tem 1 elemento, op_rra não grava) e o buffer cancela os dois últimos pb com os dois primeiros pa (pb seguido de pa = nada).'
	},

	/* ---------------- simple ---------------- */
	{
		id: 'simple_sort', file: 'insert_sort.c', group: 'simple',
		input: '3 7 1 8 2 9 4 6', presets: ['1 2 3 9 4 5 6 7 8', '8 7 6 5 4 3 2 1', '3 1 2'],
		help: 'Os números de A.',
		tech: '1) assign_indices; 2) mark_lis marca a maior subsequência crescente (keep); 3) push_unkept manda os outros para B; 4) enquanto B não está vazia: cheapest_insert escolhe o nó de B com menos rotações e insert_one insere-o; 5) bring_to_top do menor.',
		hard: 'É a "adaptação do insertion sort" que o subject sugere para O(n²): cada inserção custa no máximo n rotações e há no máximo n inserções. A grande vantagem: com pouca desordem a LIS é quase tudo, por isso quase nada se move (~2 100 operações para 500 números com 13% de desordem).'
	},
	{
		id: 'mark_lis', file: 'lis.c', group: 'simple',
		input: '3 7 1 8 2 9 4 6', presets: ['1 2 3 4', '4 3 2 1'],
		help: 'Os números de A (os ranks são calculados).',
		tech: 'Um malloc de 3n ints (rank, len, prev). copy_ranks, lis_lengths (programação dinâmica), escolhe o índice com maior len e mark_nodes marca keep = 1. Devolve o tamanho.',
		hard: 'buf + n e buf + 2 * n: aritmética de ponteiros para ter 3 arrays num só malloc (um só free, menos código de erro).'
	},
	{
		id: 'lis_lengths', file: 'lis.c', group: 'simple',
		input: '2 5 0 6 1 7 3 4', presets: ['0 1 2 3', '3 2 1 0', '1 0 3 2 5 4'],
		help: 'Os ranks (do topo ao fundo).',
		tech: 'Programação dinâmica clássica O(n²): len[i] = 1 + max(len[j]) para j < i com rank[j] < rank[i]; prev[i] guarda o j escolhido.',
		hard: 'Reaproveita respostas já calculadas (é isso a programação dinâmica): para i só olha para os j anteriores, que já estão resolvidos. prev[] permite reconstruir a subsequência depois.'
	},
	{
		id: 'copy_ranks', file: 'lis.c', group: 'simple',
		input: '30 10 20', presets: [],
		help: 'Os números de A.',
		tech: 'rank[i] = index do i-ésimo nó a partir do topo.',
		hard: 'Num array, rank[j] é acesso direto O(1); na lista ligada seria preciso andar j nós.'
	},
	{
		id: 'mark_nodes', file: 'lis.c', group: 'simple',
		input: '3 7 1 8 2 9 4 6', presets: [],
		help: 'Os números de A.',
		tech: 'Segue prev[] a partir de last, marcando len[i] = 0; depois percorre A e keep = (len[i] == 0).',
		hard: 'Reutiliza o array len como marcador (0 nunca é um tamanho válido): não precisa de mais memória.'
	},
	{
		id: 'push_unkept', file: 'insert_sort.c', group: 'simple',
		input: '3 7 1 8 2 9 4 6', presets: [],
		help: 'Os números de A (a LIS é calculada antes).',
		tech: 'Enquanto to_push > 0: topo com keep → ra; senão pb e to_push--.',
		hard: 'Pára quando já empurrou todos (to_push == 0), sem dar a volta completa. Os ra que sobram seriam desperdício.'
	},
	{
		id: 'cheapest_insert', file: 'insert_cost.c', group: 'simple',
		input: '1 4 6 9 | 5 8 2 7', presets: ['10 20 30 | 25 5 35'],
		help: A_B + ' A deve estar ordenada em círculo.',
		tech: 'Para cada nó de B na posição pos: target = insert_target(A, rank); ca = rotation(posição de target em A); cb = rotation(pos em B); custo = |ca| + |cb|. Guarda o mínimo em *rot_a e *rot_b.',
		hard: 'É o coração do algoritmo "Turk". Escolher sempre o mais barato (guloso) reduz muito as operações. As rotações têm sinal (+ cima, − baixo) para insert_one poder usar rr/rrr quando as duas vão no mesmo sentido.'
	},
	{
		id: 'insert_target', file: 'insert_cost.c', group: 'simple',
		input: '10 30 50 70 | 40', presets: ['50 70 10 30 | 40', '10 30 50 | 90'],
		help: 'Formato: A | B (procura o lugar do topo de B em A).',
		tech: 'O nó de A com o menor rank maior do que rank. Se não existe (rank é o maior de todos), devolve o menor de A.',
		hard: 'A está ordenada "em CÍRCULO" (pode estar rodada). Pôr o maior de todos logo antes do menor mantém o círculo certo, por isso o caso "não há maior" devolve o menor.'
	},
	{
		id: 'rotation', file: 'insert_cost.c', group: 'simple',
		input: '2 10', presets: ['8 10', '5 10'],
		help: 'Formato: posição tamanho.',
		tech: 'pos <= size / 2 → pos (ra); senão pos - size (negativo, rra).',
		hard: 'Guardar a DIREÇÃO no sinal permite saber depois se A e B rodam no mesmo sentido (rr/rrr).'
	},
	{
		id: 'total_cost', file: 'insert_cost.c', group: 'simple',
		input: '3 -2', presets: ['-4 -1', '2 5'],
		help: 'Formato: rot_a rot_b.',
		tech: '|rot_a| + |rot_b|.',
		hard: 'Não desconta as rotações combinadas (rr): é uma estimativa simples e fácil de defender; na prática já dá ótimos resultados.'
	},
	{
		id: 'insert_one', file: 'insert_sort.c', group: 'simple',
		input: '1 4 6 9 | 5 8 2 7 | 2 1', presets: ['1 4 6 9 | 5 8 2 7 | -1 -2', '1 4 6 9 | 5 8 2 7 | 2 -1'],
		help: 'Formato: A | B | rot_a rot_b.',
		tech: 'Enquanto as duas rotações têm o mesmo sinal: rr ou rrr. O resto com rotate_stack em A e em B. Depois pa.',
		hard: 'rr conta como UMA operação mas roda as duas stacks: poupa operações sempre que A e B rodam no mesmo sentido.'
	},
	{
		id: 'rotate_stack', file: 'insert_sort.c', group: 'simple',
		input: '1 2 3 4 | 5 6 | a -2', presets: ['1 2 3 4 | 5 6 7 | b 2'],
		help: 'Formato: A | B | stack vezes (a ou b; vezes com sinal).',
		tech: 'times > 0: ra/rb e times--; times < 0: rra/rrb e times++.',
		hard: 'O sinal vem de rotation(): a mesma função serve para os dois sentidos.'
	},
	{
		id: 'find_smallest', file: 'insert_sort.c', group: 'simple',
		input: '7 9 2 4', presets: [],
		help: 'Os números de A.',
		tech: 'Como find_min, mas compara index (rank).',
		hard: 'No fim do Simple, A está ordenada mas rodada: trazer o menor ao topo termina o trabalho.'
	},

	/* ---------------- medium ---------------- */
	{
		id: 'chunk_sort', file: 'chunk_sort.c', group: 'medium',
		input: '8 3 12 1 10 5 0 14 7 2 11 4 13 6 9', presets: ['5 1 4 2 3 9 8 7 6 0'],
		help: 'Os números de A.',
		tech: 'assign_indices; push_window(width ≈ 1.5√n) manda tudo para B; pull_max devolve sempre o maior de B.',
		hard: 'Complexidade: cada volta completa de A (≤ n ra) envia pelo menos width elementos → ≤ n/width = O(√n) voltas → O(n√n). Em B o maior está sempre a O(width) posições de uma das pontas → devolver tudo custa O(n√n).'
	},
	{
		id: 'window_width', file: 'chunk_sort.c', group: 'medium',
		input: '100', presets: ['500', '10', '1'],
		help: 'O tamanho n.',
		tech: 'Raiz inteira por tentativa (root*root < size) e devolve root + root / 2.',
		hard: 'Não se pode usar sqrt (math.h não está nas funções permitidas). O ciclo custa O(√n), desprezável. O fator 1.5 foi escolhido por medição (100 e 500 números).'
	},
	{
		id: 'push_window', file: 'chunk_sort.c', group: 'medium',
		input: '8 3 12 1 10 5 0 14 7 2 11 4 13 6 9', presets: ['8 3 12 1 10 5 0 14 7 2 11 4 13 6 9 | 2'],
		help: 'Formato: números | largura (opcional).',
		tech: 'pushed = quantos já foram. rank ≤ pushed → pb + rb; rank ≤ pushed + width → pb; senão ra.',
		hard: 'A janela DESLIZA a cada pb (não são blocos fixos). Assim nunca há voltas "vazias" e B fica com forma de "montanha": maiores perto do topo, menores no fundo.'
	},
	{
		id: 'pull_max', file: 'chunk_pull.c', group: 'medium',
		input: '9 | 5 8 2 7 6 0 4 1 3', presets: ['9 | 8 3 7 2 6 5 1 0 4', ' | 3 1 2 0'],
		help: A_B + ' A deve conter os maiores, ordenados.',
		tech: 'top_rank = maior rank que falta. big = find_rank(top_rank), second = find_rank(top_rank - 1). Se cost(second) + 1 < cost(big): traz second, pa, traz big, pa, sa. Senão traz big e pa.',
		hard: 'O "+1" é o custo do sa extra. Enquanto rodamos B para trazer second, big aproxima-se do topo "de graça". Poupa ~10% das operações.'
	},
	{
		id: 'find_rank', file: 'chunk_pull.c', group: 'medium',
		input: '| 5 8 2 7 | 2', presets: ['| 5 8 2 7 | 9'],
		help: 'Formato: A | B | rank procurado.',
		tech: 'Procura linear por index; NULL se não existir.',
		hard: 'Pode devolver NULL (ex.: second quando só resta um): por isso pull_max testa big && second.'
	},
	{
		id: 'cost_of', file: 'chunk_pull.c', group: 'medium',
		input: '| 5 8 2 7 6 0 | 6', presets: ['| 5 8 2 7 6 0 | 8'],
		help: 'Formato: A | B | valor do nó em B.',
		tech: 'posição pos; devolve pos (rb) ou size - pos (rrb).',
		hard: 'Devolve um custo sempre positivo (não guarda a direção): só serve para comparar.'
	},

	/* ---------------- complex ---------------- */
	{
		id: 'quick_sort', file: 'quick_sort.c', group: 'complex',
		input: '8 3 6 1 7 0 5 2 4', presets: ['3 1 2', '5 9 1 7 3 8 2 6 4 0 11 10'],
		help: 'Os números de A.',
		tech: 'assign_indices e sort_chunk do bloco inteiro {TOP_A, n, 0}.',
		hard: 'É um quick sort de 3 vias que usa 4 "lugares" (topo/fundo de A/B) em vez de só 2 stacks. Cada nível custa O(n) e há log₃(n) níveis → O(n log n).'
	},
	{
		id: 'sort_chunk', file: 'quick_sort.c', group: 'complex',
		input: '8 3 6 1 7 0 5 2 4', presets: ['5 9 1 7 3 8 2 6 4 0 11 10'],
		help: 'Os números de A (o bloco inicial é A inteira).',
		tech: 'normalize; se size ≤ 2: sort_tiny. Senão split_chunk em parts[0] (maiores), parts[1] (meio), parts[2] (menores) e recursão por essa ordem.',
		hard: 'A ORDEM da recursão: os maiores primeiro, porque A é construída de baixo para cima, e cada bloco ordenado fica no topo de A, por cima do anterior. A pilha de chamadas tem profundidade log₃(n) (≈ 6 para 500).'
	},
	{
		id: 'split_chunk', file: 'quick_split.c', group: 'complex',
		input: '8 3 6 1 7 0 5 2 4', presets: ['5 9 1 7 3 8 2 6 4 0 11 10'],
		help: 'Os números de A (o bloco é A inteira, no topo).',
		tech: 'Pivôs low = lo + size/3 e high = lo + 2·size/3. Para cada nó do bloco: index ≥ high → parts[0]; ≥ low → parts[1]; senão parts[2]; move_node para dest[part].',
		hard: 'Como os ranks são 0..n-1 sem buracos, os pivôs dividem SEMPRE em terços exatos: não há "pivô mau" e o pior caso O(n²) do quick sort clássico não acontece.'
	},
	{
		id: 'destinations', file: 'quick_split.c', group: 'complex',
		input: 'TOP_A', presets: ['BOTTOM_A', 'TOP_B', 'BOTTOM_B'],
		help: 'Um lugar: TOP_A, BOTTOM_A, TOP_B ou BOTTOM_B.',
		tech: 'Maiores → A (TOP_A, ou BOTTOM_A se o bloco já está em TOP_A); meio → o outro lugar livre; menores → B (BOTTOM_B, ou TOP_B se o bloco está em BOTTOM_B).',
		hard: 'Os 3 destinos são sempre diferentes da origem e entre si. Os maiores vão para A porque é lá que vão acabar; os menores para B porque são os últimos a voltar.'
	},
	{
		id: 'init_part', file: 'quick_split.c', group: 'complex',
		input: 'TOP_B 4', presets: [],
		help: 'Formato: LUGAR lo.',
		tech: 'loc, size = 0, lo.',
		hard: 'size começa a 0 e conta os nós à medida que split_chunk os move.'
	},
	{
		id: 'normalize', file: 'quick_sort.c', group: 'complex',
		input: '3 4 5 | 9 | BOTTOM_A 3', presets: ['1 2 | 5 6 | BOTTOM_B 2', '1 2 3 | | BOTTOM_A 2'],
		help: 'Formato: A | B | LUGAR tamanho.',
		tech: 'BOTTOM_A com a.size == size → TOP_A; o mesmo para B.',
		hard: 'Ler do fundo custa um rra por nó; ler do topo não custa nada. Poupa milhares de operações em 500 números.'
	},
	{
		id: 'sort_tiny', file: 'quick_sort.c', group: 'complex',
		input: '7 8 | 1 0 | TOP_B 2', presets: ['7 8 | 0 1 | BOTTOM_B 2', '1 0 7 8 | | TOP_A 2'],
		help: 'Formato: A | B | LUGAR tamanho (≤ 2).',
		tech: 'Move cada nó para TOP_A (se não estiver lá) e faz sa se os 2 do topo estiverem trocados.',
		hard: 'Ao mover 2 nós de B para A um a um, a ordem pode inverter-se: o sa final corrige qualquer caso.'
	},
	{
		id: 'node_at', file: 'quick_move.c', group: 'complex',
		input: '1 2 3 | 7 8 9 | BOTTOM_B', presets: ['1 2 3 | 7 8 9 | TOP_A'],
		help: 'Formato: A | B | LUGAR.',
		tech: 'Devolve a.top, a.bottom, b.top ou b.bottom.',
		hard: 'O quick sort só precisa destes 4 nós: todas as operações mexem nas pontas.'
	},
	{
		id: 'move_node', file: 'quick_move.c', group: 'complex',
		input: '1 2 3 | 7 8 9 | BOTTOM_A BOTTOM_B', presets: ['1 2 3 | 7 8 9 | TOP_A TOP_B', '1 2 3 | 7 8 9 | BOTTOM_B TOP_A', '1 2 3 | 7 8 9 | TOP_B BOTTOM_A'],
		help: 'Formato: A | B | ORIGEM DESTINO.',
		tech: '1) from é um fundo → rra/rrb; 2) muda de stack → pb/pa; 3) to é um fundo → ra/rb.',
		hard: 'Cada passo é opcional, por isso custa 1 a 3 operações. Com o buffer, sequências como "ra" seguidas de "rra" cancelam-se sozinhas.'
	},

	/* ---------------- bench ---------------- */
	{
		id: 'print_bench', file: 'bench.c', group: 'bench',
		input: '5 1 4 2 3 9 8 7', presets: ['--medium 5 1 4 2 3 9 8 7', '--complex 9 8 7 6 5'],
		help: 'Opcional: flag de estratégia, depois os números.',
		tech: 'Escreve no stderr: disorder (%), estratégia/complexidade, total_ops e a contagem de cada uma das 11 operações em duas linhas.',
		hard: 'Tudo no stderr (fd 2): "./push_swap --bench ... | ./checker" continua a funcionar, porque o pipe só leva o stdout.'
	},
	{
		id: 'print_disorder', file: 'bench.c', group: 'bench',
		input: '13 45', presets: ['1 3', '0 0', '2 45'],
		help: 'Formato: mistakes pairs.',
		tech: 'hundredths = round(mistakes · 10000 / pairs) com inteiros: (m·20000 + p) / (2p). Escreve hundredths/100, ".", zero à esquerda se preciso, hundredths%100.',
		hard: 'round(x) = floor(x + 0.5) = floor((2x + 1) / 2). Multiplicar tudo por 2p dá a fórmula só com inteiros. Sem printf (não é permitido) é preciso escrever o 0 de "5.07" à mão.'
	},
	{
		id: 'strategy_name', file: 'bench.c', group: 'bench',
		input: 'MEDIUM', presets: ['ADAPTIVE', 'SIMPLE', 'COMPLEX'],
		help: 'ADAPTIVE, SIMPLE, MEDIUM ou COMPLEX.',
		tech: 'Tradução do enum para texto.',
		hard: 'Mostra a estratégia PEDIDA (o regime aparece na complexidade ao lado).'
	},
	{
		id: 'regime_complexity', file: 'bench.c', group: 'bench',
		input: 'MEDIUM', presets: ['SIMPLE', 'COMPLEX'],
		help: 'SIMPLE, MEDIUM ou COMPLEX.',
		tech: 'O(n^2), O(n√n) ou O(n log n).',
		hard: 'Em modo adaptativo mostra a classe que a desordem escolheu.'
	},
	{
		id: 'total_ops', file: 'bench.c', group: 'bench',
		input: '1 0 0 40 40 30 10 5 20 8 2', presets: [],
		help: '11 contagens pela ordem sa sb ss pa pb ra rb rr rra rrb rrr.',
		tech: 'Soma stats.count[0..10].',
		hard: 'count[op++]: usa op e só depois soma 1 (pós-incremento).'
	},

	/* ---------------- bonus ---------------- */
	{
		id: 'checker_main', cname: 'main', file: 'checker_bonus.c', group: 'bonus',
		input: '2 1 3 | sa\\n', presets: ['3 2 1 | sa\\nrra\\n', '2 1 3 | sa\\nfoo\\n', '2 1 3 | sa', '1 1 | ', '1 2 3 | '],
		help: 'Formato: argumentos | o que chega ao stdin (use \\n).',
		tech: 'stack_init, parse_arguments (o mesmo do push_swap), run_ops lê e aplica as linhas do stdin, depois verifica stack_is_sorted(A) && b.size == 0. Erros → "Error" no stderr com código 1.',
		hard: 'Reutiliza o parsing e as stacks do push_swap: os números são validados exatamente da mesma forma. finish liberta tudo e escolhe o código de saída numa só função.'
	},
	{
		id: 'run_ops', file: 'checker_bonus.c', group: 'bonus',
		input: '3 2 1 | sa\\nrra\\n', presets: ['2 1 | sa\\nxx\\n', '2 1 | sa'],
		help: 'Formato: números de A | stdin (use \\n).',
		tech: 'read_line → parse_op → apply_op, até read_line devolver 0 (fim) ou -1 (erro).',
		hard: 'Devolve o status da última leitura: 0 = fim limpo, -1 = linha má (sem \\n ou longa demais) ou operação inválida.'
	},
	{
		id: 'read_line', file: 'read_op_bonus.c', group: 'bonus',
		input: 'rra\\npb\\n', presets: ['sa', 'rrrrr\\n', '\\n', ''],
		help: 'O que está no stdin (use \\n).',
		tech: 'read(0, &c, 1) em ciclo; guarda até 4 caracteres em line[5]; devolve 1 (linha), 0 (fim), -1 (erro: > 4 letras, erro de read, ou última linha sem \\n).',
		hard: 'Ler byte a byte evita guardar restos entre chamadas (não precisa de get_next_line nem de variáveis static). O limite de 4 protege o buffer de 5 bytes. Uma última linha sem \\n é tratada como erro, igual ao checker oficial.'
	},
	{
		id: 'parse_op', file: 'read_op_bonus.c', group: 'bonus',
		input: 'rra', presets: ['sa', 'rrrr', 'SA', ''],
		help: 'Uma linha.',
		tech: 'Compara com op_name(op) para op de 0 a 10. OP_NONE se nenhuma.',
		hard: 'Reutiliza op_name: o checker aceita EXATAMENTE os nomes que o push_swap escreve.'
	},
	{
		id: 'same_text', file: 'read_op_bonus.c', group: 'bonus',
		input: 'rra | rra', presets: ['rr | rra'],
		help: 'Formato: texto 1 | texto 2.',
		tech: 'Comparação completa de duas strings.',
		hard: 'É static noutro ficheiro: o checker não compila flags.c, por isso tem a sua cópia.'
	},
	{
		id: 'apply_op', file: 'apply_op_bonus.c', group: 'bonus',
		input: '1 2 3 | 4 5 | rr', presets: ['1 2 3 | 4 5 | pa', '1 2 3 | | sb'],
		help: 'Formato: A | B | operação.',
		tech: 'Chama diretamente stack_swap / stack_send / stack_rotate / stack_reverse_rotate. ss, rr e rrr ativam dois ifs.',
		hard: 'Não usa op_sa etc. (esses gravam no buffer). As funções de stack já ignoram movimentos impossíveis.'
	},
	{
		id: 'finish', file: 'checker_bonus.c', group: 'bonus',
		input: '1 2 | | OK\\n | 1', presets: ['1 2 | | Error\\n | 2'],
		help: 'Formato: A | B | mensagem | fd.',
		tech: 'stack_clear(a), stack_clear(b), ft_putstr_fd(msg, fd); devolve 1 se fd == 2, senão 0.',
		hard: 'Uma função para as 4 saídas do main: sem repetir código e sem leaks.'
	}
];

/* The 11 operations: one entry each, made from a small table. */
(function makeOpEntries() {
	const info = {
		sa: ['troca os dois de cima de A', 'Trocar as duas cartas de cima do monte A.', 'stack_swap(&ps->a)', 'op_swap.c'],
		sb: ['troca os dois de cima de B', 'Trocar as duas cartas de cima do monte B.', 'stack_swap(&ps->b)', 'op_swap.c'],
		ss: ['sa e sb ao mesmo tempo', 'Trocar as duas de cima nos DOIS montes, com uma só jogada.', 'stack_swap em A e em B', 'op_swap.c'],
		pa: ['topo de B → topo de A', 'Passar a carta de cima de B para cima de A.', 'stack_send(&ps->b, &ps->a)', 'op_push.c'],
		pb: ['topo de A → topo de B', 'Passar a carta de cima de A para cima de B.', 'stack_send(&ps->a, &ps->b)', 'op_push.c'],
		ra: ['o primeiro de A passa a último', 'A carta de cima de A vai para o fundo de A.', 'stack_rotate(&ps->a)', 'op_rotate.c'],
		rb: ['o primeiro de B passa a último', 'A carta de cima de B vai para o fundo de B.', 'stack_rotate(&ps->b)', 'op_rotate.c'],
		rr: ['ra e rb ao mesmo tempo', 'Rodar os dois montes para cima com uma só jogada.', 'stack_rotate em A e em B', 'op_rotate.c'],
		rra: ['o último de A passa a primeiro', 'A carta do fundo de A vem para cima.', 'stack_reverse_rotate(&ps->a)', 'op_reverse_rotate.c'],
		rrb: ['o último de B passa a primeiro', 'A carta do fundo de B vem para cima.', 'stack_reverse_rotate(&ps->b)', 'op_reverse_rotate.c'],
		rrr: ['rra e rrb ao mesmo tempo', 'Rodar os dois montes para baixo com uma só jogada.', 'stack_reverse_rotate em A e em B', 'op_reverse_rotate.c']
	};
	const partner = { sa: 'sb', sb: 'sa', ra: 'rb', rb: 'ra', rra: 'rrb', rrb: 'rra' };
	for (const name of OP_NAMES) {
		const [short, , call, file] = info[name];
		const inverse = OP_NAMES[inverse_of(OP[name.toUpperCase()])];
		const presets = ['3 1 2 | 5 4 | ' + inverse, '7 | ', ' | 9'];
		if (partner[name])
			presets.push('3 1 2 | 5 4 | ' + partner[name]);
		CATALOG.push({
			id: 'op_' + name, file: file, group: 'ops', short: short,
			input: '3 1 2 | 5 4', presets: presets,
			help: A_B_OPS,
			tech: 'Verifica se a operação é possível; se for, chama ' + call + ' e depois record_op(ps, OP_' + name.toUpperCase() + ') para a guardar no buffer.',
			hard: 'Se a operação não é possível (stack vazia ou com 1 elemento), sai SEM gravar: assim nunca se escreve uma operação que não faz nada. A gravação passa pelo buffer, que pode cancelar ou juntar com a operação anterior (experimenta o preset "| ' + inverse + '"'
				+ (partner[name] ? ' ou "| ' + partner[name] + '"' : '') + ').'
		});
	}
})();

const CATALOG_BY_ID = {};
for (const entry of CATALOG)
	CATALOG_BY_ID[entry.id] = entry;
