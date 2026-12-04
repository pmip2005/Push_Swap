/*
 * pages.js - the pages of the site. Each function fills the main box.
 * Texts are pairs [pt, en]; T(pair) gives the text of the current language.
 */
'use strict';

const PAGES = {};

function T(pair) {
	return Array.isArray(pair) ? L(pair[0], pair[1]) : pair;
}

/* A link that opens the debugger of id with a given input. */
function debugLink(id, input, label) {
	return '<a class="button small" href="#/f/' + id + '?in=' + encodeURIComponent(input) + '">'
		+ UI.esc(label || L('▶ ver passo a passo', '▶ see it step by step')) + '</a>';
}

/* ---------------- Home ---------------- */

PAGES.inicio = (box) => {
	const opsTable = OP_NAMES.map(name => {
		const e = CATALOG_BY_ID['op_' + name];
		return '<tr><td><code>' + name + '</code></td><td>' + UI.esc(e.short) + '</td><td>' + UI.link('op_' + name) + '</td></tr>';
	}).join('');
	box.innerHTML = '<section class="hero"><h1>push_swap</h1>'
		+ '<p class="lead">' + L('Todas as funções do projeto com o código C real, um depurador passo a passo, as dependências entre funções e as partes mais difíceis.',
			'Every function of the project with the real C code, a step by step debugger, the dependencies between functions and the hardest parts.') + '</p>'
		+ '<div class="row"><a class="button primary" href="#/funcoes">' + L('Ver as funções', 'See the functions') + ' →</a>'
		+ '<a class="button" href="#/lab">' + L('Abrir o laboratório', 'Open the lab') + '</a></div></section>'
		+ '<div class="grid2">'
		+ '<div class="card"><h2>' + L('O problema', 'The problem') + '</h2>'
		+ L('<p>Duas stacks, <b>A</b> e <b>B</b>. A começa com n inteiros distintos, sem ordem; B começa vazia.</p>'
			+ '<p>Objetivo: deixar <b>A ordenada</b> (menor no topo) e <b>B vazia</b>, usando só as 11 operações e o <b>menor número de operações</b> possível. '
			+ 'Limites para a nota máxima: &lt; 700 operações para 100 números e &lt; 5500 para 500.</p>'
			+ '<p><code>push_swap</code> não mostra as stacks: escreve as operações no stdout, uma por linha. '
			+ '<code>checker</code> lê essas linhas, aplica-as e responde <code>OK</code> ou <code>KO</code>.</p>'
			+ '<p class="muted">Implementação: cada stack é uma <b>lista duplamente ligada</b> de <code>t_node</code>, com <code>top</code>, <code>bottom</code> e <code>size</code>. Todas as operações são O(1).</p>',
		'<p>Two stacks, <b>A</b> and <b>B</b>. A starts with n distinct integers in any order; B starts empty.</p>'
			+ '<p>Goal: leave <b>A sorted</b> (smallest on top) and <b>B empty</b>, using only the 11 operations and the <b>fewest operations</b> possible. '
			+ 'Limits for the top grade: &lt; 700 operations for 100 numbers and &lt; 5500 for 500.</p>'
			+ '<p><code>push_swap</code> does not show the stacks: it writes the operations to stdout, one per line. '
			+ '<code>checker</code> reads those lines, applies them and answers <code>OK</code> or <code>KO</code>.</p>'
			+ '<p class="muted">Implementation: each stack is a <b>doubly linked list</b> of <code>t_node</code>, with <code>top</code>, <code>bottom</code> and <code>size</code>. Every operation is O(1).</p>')
		+ '</div>'
		+ '<div class="card"><h2>' + L('As 11 operações', 'The 11 operations') + '</h2><table class="tbl"><tr><th>op</th><th>' + L('efeito', 'effect') + '</th><th>' + L('função', 'function') + '</th></tr>' + opsTable + '</table></div>'
		+ '</div>'
		+ '<div class="card"><h2>' + L('Experimenta', 'Try it') + '</h2><p class="muted">' + L('Ordena A só com as 11 operações (botões ou teclado). Depois compara com a solução do push_swap.',
			'Sort A using only the 11 operations (buttons or keyboard). Then compare with the push_swap solution.') + '</p><div class="play-box"></div></div>'
		+ '<div class="card"><h2>' + L('O programa em 6 passos', 'The program in 6 steps') + '</h2><ol class="steps">'
		+ '<li>' + L('<b>Ler as flags</b>', '<b>Read the flags</b>') + ' (' + UI.link('read_flags') + '): <code>--simple</code>, <code>--medium</code>, <code>--complex</code>, <code>--adaptive</code>, <code>--bench</code>.</li>'
		+ '<li>' + L('<b>Ler e validar os números</b>', '<b>Read and check the numbers</b>') + ' (' + UI.link('parse_arguments') + '): ' + L('inteiros, sem repetidos, dentro de int. Senão: <code>Error</code>.', 'integers, no duplicates, inside int. Else: <code>Error</code>.') + '</li>'
		+ '<li>' + L('<b>Medir a desordem</b>', '<b>Measure the disorder</b>') + ' (' + UI.link('measure_disorder') + '): ' + L('fração de pares fora de ordem, de 0 a 1.', 'fraction of pairs out of order, from 0 to 1.') + '</li>'
		+ '<li>' + L('<b>Escolher e correr o algoritmo</b>', '<b>Choose and run the algorithm</b>') + ' (' + UI.link('sort_stack') + '): Simple O(n²), Medium O(n√n) ' + L('ou', 'or') + ' Complex O(n log n).</li>'
		+ '<li>' + L('<b>Escrever as operações</b>', '<b>Write the operations</b>') + ' (' + UI.link('flush_ops') + '), ' + L('já otimizadas pelo buffer', 'already optimized by the buffer') + ' (' + UI.link('record_op') + ').</li>'
		+ '<li>' + L('<b>Mostrar as métricas</b>', '<b>Show the metrics</b>') + ' (' + UI.link('print_bench') + ') ' + L('com <code>--bench</code>, e <b>libertar a memória</b>', 'with <code>--bench</code>, and <b>free the memory</b>') + ' (' + UI.link('free_all') + ').</li>'
		+ '</ol></div>'
		+ '<div class="grid3">'
		+ PAGES.navCard('#/estruturas', L('Estruturas', 'Structures'), L('t_node, t_stack, t_ps, t_chunk… e um laboratório de ponteiros.', 't_node, t_stack, t_ps, t_chunk… and a pointer lab.'))
		+ PAGES.navCard('#/fluxo', L('Fluxo', 'Flow'), L('O caminho dos dados e a árvore de chamadas real para a tua entrada.', 'The data path and the real call tree for your input.'))
		+ PAGES.navCard('#/funcoes', L('Funções', 'Functions'), CATALOG.length + L(' funções, cada uma com depurador passo a passo.', ' functions, each with a step by step debugger.'))
		+ PAGES.navCard('#/mapa', L('Dependências', 'Dependencies'), L('Quem chama quem, lido do código C real.', 'Who calls who, read from the real C code.'))
		+ PAGES.navCard('#/lab', L('Laboratório', 'Lab'), L('100 ou 500 números animados, o checker e a comparação das estratégias.', '100 or 500 numbers animated, the checker and the strategy comparison.'))
		+ PAGES.navCard('#/dificeis', L('Partes difíceis', 'Hard parts'), L('Os conceitos mais difíceis e perguntas prováveis na defesa.', 'The hardest concepts and likely defense questions.'))
		+ '</div>';
	PAGES.playground(box.querySelector('.play-box'));
};

PAGES.navCard = (href, title, text) => '<a class="card nav-card" href="' + href + '"><h3>' + title + ' <span class="arrow-r">→</span></h3><p>' + text + '</p></a>';

/* Sort 6 numbers by hand. Each box has a key, so it slides when it moves. */
PAGES.playground = (box) => {
	let A = [];
	let B = [];
	let moves = [];
	let start = [];
	const keyOf = { sa: 's', pb: 'p', pa: 'P', ra: 'r', rra: 'R' };
	const newGame = () => {
		start = LAB.generate(6, 'random');
		A = start.slice();
		B = [];
		moves = [];
		draw(false);
	};
	const sorted = () => [...start].sort((x, y) => x - y);
	const draw = (animate) => {
		const order = sorted();
		const shot = animate ? UI.snapshot(box) : null;
		const tower = (list, name) => '<div class="ptower"><div class="stack-title">' + name + ' <small>' + list.length + '</small></div>'
			+ (list.length ? list.map(v => '<div class="pcell" data-key="v' + v + '" style="--w:' + Math.round(((order.indexOf(v) + 1) / start.length) * 100) + '%"><span>' + v + '</span></div>').join('')
				: '<div class="empty">' + L('vazia', 'empty') + '</div>')
			+ '</div>';
		const done = B.length === 0 && A.every((v, i) => i === 0 || A[i - 1] < v);
		box.innerHTML = '<div class="ptowers">' + tower(A, 'A') + tower(B, 'B') + '</div>'
			+ '<div class="pbtns">' + OP_NAMES.map(o => '<button data-op="' + o + '" title="' + UI.esc(CATALOG_BY_ID['op_' + o].short) + '">' + o + '</button>').join('') + '</div>'
			+ '<div class="row"><b>' + moves.length + '</b>&nbsp;' + L('operações', 'operations') + ': <code class="pmoves">' + (moves.join(' ') || '—') + '</code></div>'
			+ (done && moves.length ? '<div class="win">✓ ' + L('Ordenado com ', 'Sorted with ') + moves.length + L(' operações.', ' operations.') + '</div>' : '')
			+ '<div class="row"><button class="undo" title="Backspace">↶ ' + L('desfazer', 'undo') + '</button><button class="new">' + L('novo jogo', 'new game') + '</button>'
			+ '<button class="solve">' + L('solução do push_swap', 'push_swap solution') + '</button><span class="solution"></span></div>'
			+ '<div class="keys"><kbd>s</kbd> sa · <kbd>p</kbd> pb · <kbd>⇧P</kbd> pa · <kbd>r</kbd> ra · <kbd>⇧R</kbd> rra · <kbd>Backspace</kbd> ' + L('desfazer', 'undo') + '</div>';
		UI.flip(box, shot, 380);
		box.querySelectorAll('[data-op]').forEach(b => { b.onclick = () => doOp(b.dataset.op); });
		box.querySelector('.undo').onclick = undo;
		box.querySelector('.new').onclick = newGame;
		box.querySelector('.solve').onclick = () => {
			const r = ps_main(['./push_swap', ...start.map(String)]);
			const ops = r.out.trim().split('\n').filter(Boolean);
			box.querySelector('.solution').innerHTML = 'push_swap: <b>' + ops.length + '</b> → <code>' + UI.esc(ops.join(' ') || '—') + '</code> '
				+ debugLink('sort_stack', start.join(' '), L('ver a decisão', 'see the decision'));
		};
	};
	const doOp = (op) => {
		LAB.apply(A, B, op);
		moves.push(op);
		draw(true);
	};
	const undo = () => {
		if (!moves.length)
			return;
		moves.pop();
		A = start.slice();
		B = [];
		moves.forEach(o => LAB.apply(A, B, o));
		draw(true);
	};
	PAGES.keyHandler = (e) => {
		const tag = e.target.tagName;
		if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.ctrlKey || e.metaKey || e.altKey)
			return;
		const op = Object.keys(keyOf).find(o => keyOf[o] === e.key);
		if (op) {
			doOp(op);
			e.preventDefault();
		}
		else if (e.key === 'Backspace') {
			undo();
			e.preventDefault();
		}
	};
	newGame();
};

/* ---------------- Structures ---------------- */

const STRUCT_INFO = [
	{
		name: 't_node',
		fields: [['value', ['o número dado pelo utilizador', 'the number given by the user']],
			['index', ['o rank: 0 para o menor, n-1 para o maior (-1 = ainda não calculado). Os algoritmos usam isto e não o value.', 'the rank: 0 for the smallest, n-1 for the biggest (-1 = not computed yet). The algorithms use this, not value.']],
			['keep', ['1 se o Simple o deixa ficar em A (faz parte da LIS)', '1 if Simple keeps it in A (it is part of the LIS)']],
			['above', ['ponteiro para o nó de cima (NULL no topo)', 'pointer to the node above (NULL at the top)']],
			['below', ['ponteiro para o nó de baixo (NULL no fundo)', 'pointer to the node below (NULL at the bottom)']]],
		why: ['Lista DUPLAMENTE ligada: com above, tirar o fundo (rra) é O(1). Com uma lista simples seria O(n) para encontrar o penúltimo.',
			'DOUBLY linked list: with above, removing the bottom (rra) is O(1). With a singly linked list finding the node before the last would be O(n).']
	},
	{
		name: 't_stack',
		fields: [['top', ['primeiro nó (push, pop, swap acontecem aqui)', 'first node (push, pop, swap happen here)']],
			['bottom', ['último nó (rotate/reverse rotate em O(1))', 'last node (rotate/reverse rotate in O(1))']],
			['size', ['número de nós (evita percorrer a lista para contar)', 'number of nodes (no need to walk the list to count)']]],
		why: ['As 11 operações são O(1) graças a top, bottom e size.', 'The 11 operations are O(1) thanks to top, bottom and size.']
	},
	{
		name: 't_op',
		fields: [['OP_SA … OP_RRR', ['os 11 códigos, pela ordem em que o --bench os mostra', 'the 11 codes, in the order --bench shows them']],
			['OP_COUNT', ['vale 11: tamanho do array de contagens', 'is 11: size of the counts array']],
			['OP_NONE', ['valor especial "nenhuma operação" (merge_of, parse_op)', 'special value "no operation" (merge_of, parse_op)']]],
		why: ['Guardar códigos (int) em vez de strings: o buffer é um array de números e comparar/juntar operações é barato.',
			'Storing codes (int) instead of strings: the buffer is an array of numbers and comparing/merging operations is cheap.']
	},
	{
		name: 't_stats',
		fields: [['mistakes', ['pares fora de ordem (medidos antes de ordenar)', 'pairs out of order (measured before sorting)']],
			['pairs', ['total de pares n(n-1)/2', 'total pairs n(n-1)/2']],
			['count[OP_COUNT]', ['quantas vezes cada operação foi escrita', 'how many times each operation was written']]],
		why: ['long long: com muitos números n(n-1)/2 passa o limite de um int.', 'long long: with many numbers n(n-1)/2 goes past the int limit.']
	},
	{
		name: 't_strategy',
		fields: [['ADAPTIVE', ['escolhe pela desordem (por omissão)', 'chooses by the disorder (default)']], ['SIMPLE', ['O(n²)', 'O(n²)']],
			['MEDIUM', ['O(n√n)', 'O(n√n)']], ['COMPLEX', ['O(n log n)', 'O(n log n)']]],
		why: ['O mesmo enum serve para a estratégia pedida (flag) e para o regime realmente usado.', 'The same enum is used for the asked strategy (flag) and the regime really used.']
	},
	{
		name: 't_ps',
		fields: [['a, b', ['as duas stacks', 'the two stacks']], ['stats', ['as métricas do --bench', 'the --bench metrics']],
			['strategy', ['a estratégia pedida pela flag', 'the strategy asked by the flag']], ['regime', ['a estratégia realmente usada', 'the strategy really used']],
			['bench', ['1 se houve --bench', '1 if there was --bench']], ['ops', ['array dinâmico com as operações (o buffer)', 'dynamic array with the operations (the buffer)']],
			['ops_len', ['quantas operações estão guardadas', 'how many operations are saved']], ['ops_cap', ['quantas cabem antes de crescer', 'how many fit before it grows']]],
		why: ['Passar UM ponteiro (t_ps *ps) em vez de 6 argumentos: a norma só deixa 4 argumentos por função.',
			'Passing ONE pointer (t_ps *ps) instead of 6 arguments: the norm only allows 4 arguments per function.']
	},
	{
		name: 't_loc',
		fields: [['TOP_A', ['topo de A', 'top of A']], ['BOTTOM_A', ['fundo de A', 'bottom of A']], ['TOP_B', ['topo de B', 'top of B']], ['BOTTOM_B', ['fundo de B', 'bottom of B']]],
		why: ['Com 4 lugares (e não 2 stacks), dividir em 3 partes custa no máximo 3 operações por nó.',
			'With 4 places (not 2 stacks), splitting in 3 parts costs at most 3 operations per node.']
	},
	{
		name: 't_chunk',
		fields: [['loc', ['um dos 4 lugares', 'one of the 4 places']], ['size', ['quantos nós', 'how many nodes']],
			['lo', ['o menor rank; o bloco tem os ranks lo … lo + size - 1', 'the smallest rank; the block has ranks lo … lo + size - 1']]],
		why: ['Como os ranks não têm buracos, (lo, size) descreve exatamente que números estão no bloco.',
			'Since the ranks have no gaps, (lo, size) tells exactly which numbers are in the block.']
	}
];

function typedefLines(name) {
	const lines = SOURCES['push_swap.h'].split('\n');
	const end = lines.findIndex(l => l.trim().startsWith('}') && l.includes(name + ';'));
	let start = end;
	while (start > 0 && !lines[start].startsWith('typedef'))
		start--;
	while (start > 0 && lines[start - 1].startsWith('/*'))
		start--;
	return [start, end];
}

PAGES.estruturas = (box) => {
	let html = '<h1>' + L('Estruturas de dados', 'Data structures') + '</h1><p class="lead">' + L('Tudo está num só header: <code>push_swap.h</code>. Os nomes de funções no código são links.',
		'Everything is in one header: <code>push_swap.h</code>. Function names in the code are links.') + '</p>';
	html += '<div class="card"><h2>' + L('Laboratório de ponteiros', 'Pointer lab') + '</h2><p>' + L('Uma stack é uma <b>lista duplamente ligada</b>: cada nó aponta para o de cima (<code>above</code>) e para o de baixo (<code>below</code>); a stack guarda <code>top</code>, <code>bottom</code> e <code>size</code>. Usa as funções reais do projeto e vê os ponteiros mudar.',
		'A stack is a <b>doubly linked list</b>: each node points to the one above (<code>above</code>) and the one below (<code>below</code>); the stack keeps <code>top</code>, <code>bottom</code> and <code>size</code>. Use the real functions of the project and watch the pointers change.') + '</p>'
		+ '<div class="ptr-lab"></div></div>';
	html += '<div class="grid2">';
	for (const s of STRUCT_INFO) {
		const [from, to] = typedefLines(s.name);
		html += '<div class="card struct"><h2><code>' + s.name + '</code></h2>'
			+ UI.codeBlock('push_swap.h', from, to)
			+ '<table class="tbl">' + s.fields.map(f => '<tr><td><code>' + UI.esc(f[0]) + '</code></td><td>' + UI.esc(T(f[1])) + '</td></tr>').join('') + '</table>'
			+ '<p class="why"><b>' + L('Porquê: ', 'Why: ') + '</b>' + UI.esc(T(s.why)) + '</p></div>';
	}
	html += '</div>';
	html += '<div class="card"><h2>' + L('Os 4 lugares do quick sort (t_loc)', 'The 4 places of the quick sort (t_loc)') + '</h2><div class="locs">'
		+ '<div class="locstack"><div class="loc">TOP_A</div><div class="mid">A</div><div class="loc">BOTTOM_A</div></div>'
		+ '<div class="locstack"><div class="loc">TOP_B</div><div class="mid">B</div><div class="loc">BOTTOM_B</div></div>'
		+ '<div class="locinfo"><p>' + L('Um bloco (t_chunk) está sempre junto a uma das 4 pontas. ', 'A block (t_chunk) is always next to one of the 4 ends. ')
		+ UI.link('node_at') + L(' dá o nó dessa ponta e ', ' gives the node at that end and ')
		+ UI.link('move_node') + L(' leva-o para outra ponta com no máximo 3 operações.', ' moves it to another end with at most 3 operations.') + '</p><p>'
		+ debugLink('move_node', '1 2 3 | 7 8 9 | BOTTOM_A BOTTOM_B') + '</p></div></div></div>';
	box.innerHTML = html;
	PAGES.pointerLab(box.querySelector('.ptr-lab'));
};

PAGES.pointerLab = (box) => {
	const stack = new_stack();
	for (const v of [3, 7, 9])
		stack_push_bottom(stack, node_new(v));
	let next = 10;
	let loose = null;
	let log = L('Stack inicial: 3 7 9 (3 no topo).', 'Start stack: 3 7 9 (3 on top).');
	const draw = (animate) => {
		const ctx = makeCtx();
		ctx.useStacks({ stack });
		const step = ctx.at(null, loose ? { [L('nó retirado', 'removed node')]: loose } : {});
		const view = box.querySelector('.ptr-view');
		const shot = animate && view ? UI.snapshot(view) : null;
		box.innerHTML = '<div class="row">'
			+ '<button data-a="push">stack_push(' + next + ')</button><button data-a="pushb">stack_push_bottom(' + next + ')</button>'
			+ '<button data-a="pop">stack_pop</button><button data-a="popb">stack_pop_bottom</button>'
			+ '<button data-a="rot">stack_rotate</button><button data-a="rrot">stack_reverse_rotate</button><button data-a="swap">stack_swap</button></div>'
			+ '<div class="note">' + UI.esc(log) + '</div><div class="ptr-view">' + UI.linksView(step) + '</div>';
		UI.flip(box.querySelector('.ptr-view'), shot, 420);
		box.querySelectorAll('[data-a]').forEach(b => {
			b.onclick = () => {
				const a = b.dataset.a;
				loose = null;
				if (a === 'push') {
					stack_push(stack, node_new(next));
					log = L('stack_push: o nó ' + next + ' ficou no topo; o antigo topo aponta para ele com above.', 'stack_push: node ' + next + ' is now the top; the old top points to it with above.');
					next++;
				}
				else if (a === 'pushb') {
					stack_push_bottom(stack, node_new(next));
					log = L('stack_push_bottom: o nó ' + next + ' ficou no fundo.', 'stack_push_bottom: node ' + next + ' is now the bottom.');
					next++;
				}
				else if (a === 'pop') {
					loose = stack_pop(stack);
					log = loose ? L('stack_pop: o nó ' + loose.value + ' saiu com above e below = NULL.', 'stack_pop: node ' + loose.value + ' went out with above and below = NULL.')
						: L('Stack vazia: stack_pop devolveu NULL.', 'Empty stack: stack_pop returned NULL.');
				}
				else if (a === 'popb') {
					loose = stack_pop_bottom(stack);
					log = loose ? L('stack_pop_bottom: o nó ' + loose.value + ' saiu do fundo.', 'stack_pop_bottom: node ' + loose.value + ' left the bottom.')
						: L('Stack vazia: devolveu NULL.', 'Empty stack: returned NULL.');
				}
				else if (a === 'rot') {
					stack_rotate(stack);
					log = L('stack_rotate: o topo foi para o fundo (pop + push_bottom).', 'stack_rotate: the top went to the bottom (pop + push_bottom).');
				}
				else if (a === 'rrot') {
					stack_reverse_rotate(stack);
					log = L('stack_reverse_rotate: o fundo veio para o topo (pop_bottom + push).', 'stack_reverse_rotate: the bottom came to the top (pop_bottom + push).');
				}
				else if (a === 'swap') {
					stack_swap(stack);
					log = L('stack_swap: os dois de cima trocaram.', 'stack_swap: the top two swapped.');
				}
				draw(true);
			};
		});
	};
	draw(false);
};

/* ---------------- Flow ---------------- */

PAGES.fluxo = (box) => {
	const stepBox = (id, title, text) => '<a class="flow-step" href="#/f/' + id + '"><b>' + UI.esc(title) + '</b><code>' + UI.esc(id) + '</code><span>' + UI.esc(text) + '</span></a>';
	const arrow = '<div class="farrow">→</div>';
	box.innerHTML = '<h1>' + L('Fluxo do programa', 'Program flow') + '</h1>'
		+ '<div class="card"><h2>' + L('Do argv ao stdout', 'From argv to stdout') + '</h2><div class="flow">'
		+ stepBox('main', 'argv', './push_swap --bench 3 2 1')
		+ arrow + stepBox('read_flags', 'flags', L('consome --bench / estratégia', 'consumes --bench / strategy'))
		+ arrow + stepBox('parse_arguments', 'parsing', L('valida, cria nós em A', 'checks, creates nodes in A'))
		+ arrow + stepBox('measure_disorder', L('desordem', 'disorder'), 'mistakes / pairs')
		+ arrow + stepBox('sort_stack', L('ordenação', 'sorting'), L('escolhe e corre o algoritmo', 'chooses and runs the algorithm'))
		+ arrow + stepBox('record_op', 'buffer', L('cada operação passa aqui', 'every operation goes here'))
		+ arrow + stepBox('flush_ops', 'stdout', L('uma operação por linha', 'one operation per line'))
		+ arrow + stepBox('print_bench', 'stderr', L('métricas (--bench)', 'metrics (--bench)'))
		+ arrow + stepBox('free_all', L('fim', 'end'), L('zero leaks', 'zero leaks'))
		+ '</div></div>'
		+ '<div class="card"><h2>' + L('Como o sort_stack decide', 'How sort_stack decides') + '</h2><div class="tree">'
		+ '<div class="q">' + L('A já está ordenada?', 'Is A already sorted?') + '</div><div class="a">' + L('sim → 0 operações', 'yes → 0 operations') + '</div>'
		+ '<div class="q">' + L('adaptativo e n ≤ 5?', 'adaptive and n ≤ 5?') + '</div><div class="a">' + L('sim → ', 'yes → ') + UI.link('sort_five') + ' (≤ 12 ops)</div>'
		+ '<div class="q">' + L('adaptativo e forma fácil?', 'adaptive and easy shape?') + '</div><div class="a">' + L('rodada → ', 'rotated → ') + UI.link('bring_to_top') + ' · ' + L('invertida → ', 'reversed → ') + UI.link('sort_reversed') + ' (O(n))</div>'
		+ '<div class="q">' + L('regime pela desordem d (ou pela flag)', 'regime by the disorder d (or by the flag)') + '</div><div class="a">d &lt; 0.2 → ' + UI.link('simple_sort') + ' O(n²)<br>0.2 ≤ d &lt; 0.5 → '
		+ UI.link('chunk_sort') + ' O(n√n)<br>d ≥ 0.5 → ' + UI.link('quick_sort') + ' O(n log n)</div>'
		+ '</div><p>' + debugLink('sort_stack', '5 1 4 2 3 9 8 7') + '</p></div>'
		+ '<div class="card"><h2>' + L('Árvore de chamadas real', 'Real call tree') + '</h2><p class="muted">' + L('Corre o programa (o motor JS, igual ao C) e regista cada chamada. Chamadas iguais seguidas são agrupadas (ex.: <code>op_ra ×5</code>). Com poucos números a árvore fica legível.',
			'Runs the program (the JS engine, equal to the C one) and records every call. Equal calls in a row are grouped (e.g. <code>op_ra ×5</code>). With few numbers the tree stays readable.') + '</p>'
		+ '<div class="row"><input class="targs" value="--medium 5 1 4 2 3 9 8" spellcheck="false" aria-label="argv"><button class="tgo primary">' + L('Gerar árvore', 'Build tree') + '</button></div>'
		+ '<div class="tree-out"></div></div>';
	const run = () => {
		const args = shellSplit(box.querySelector('.targs').value);
		const root = { name: 'main', children: [], count: 1 };
		const stack = [root];
		const totals = {};
		let calls = 0;
		HOOK.enter = (name) => {
			calls++;
			totals[name] = (totals[name] || 0) + 1;
			const node = { name: name, children: [], count: 1 };
			stack[stack.length - 1].children.push(node);
			stack.push(node);
		};
		HOOK.exit = () => {
			const node = stack.pop();
			node.sig = node.name + '(' + node.children.map(c => c.sig + '*' + c.count).join(',') + ')';
			const kids = stack[stack.length - 1].children;
			if (kids.length > 1 && kids[kids.length - 2].sig === node.sig) {
				kids[kids.length - 2].count++;
				kids.pop();
			}
		};
		HOOK.on = true;
		let r;
		try {
			r = ps_main(['./push_swap', ...args]);
		}
		finally {
			HOOK.on = false;
		}
		const top = root.children[0];
		const render = (node, depth) => {
			const id = UI.pageId(node.name);
			const label = UI.link(id) + (node.count > 1 ? ' <span class="times">×' + node.count + '</span>' : '');
			if (!node.children.length)
				return '<div class="leaf">' + label + '</div>';
			return '<details' + (depth < 3 ? ' open' : '') + '><summary>' + label + ' <span class="muted">(' + node.children.length + ')</span></summary>'
				+ node.children.map(c => render(c, depth + 1)).join('') + '</details>';
		};
		const top12 = Object.entries(totals).sort((a, b) => b[1] - a[1]).slice(0, 12);
		const most = top12.length ? top12[0][1] : 1;
		box.querySelector('.tree-out').innerHTML = '<div class="grid2"><div class="calltree">' + (top ? render(top, 0) : '') + '</div>'
			+ '<div><p><b>' + calls + '</b> ' + L('chamadas de funções', 'function calls') + ' · <b>' + (r.out ? r.out.trim().split('\n').filter(Boolean).length : 0) + '</b> ' + L('operações escritas', 'operations written') + '</p>'
			+ '<div class="hbars">' + top12.map(([n, c]) => '<div class="hbar"><span>' + UI.link(UI.pageId(n)) + '</span><div class="hbar-track"><i data-w="' + (c / most) * 100 + '"></i></div><b>' + c + '</b></div>').join('') + '</div>'
			+ (r.err ? '<pre class="err">' + UI.esc(r.err) + '</pre>' : '') + '</div></div>';
		requestAnimationFrame(() => requestAnimationFrame(() => {
			box.querySelectorAll('.hbar i').forEach(i => { i.style.width = i.dataset.w + '%'; });
		}));
	};
	box.querySelector('.tgo').onclick = run;
	box.querySelector('.targs').onkeydown = (e) => {
		if (e.key === 'Enter')
			run();
	};
	run();
};

/* ---------------- Functions (index) ---------------- */

PAGES.funcoes = (box) => {
	box.innerHTML = '<h1>' + L('Funções', 'Functions') + '</h1><p class="lead">' + CATALOG.length + L(' funções, agrupadas por tema. Cada uma tem a explicação técnica, a parte difícil, as ligações e um depurador passo a passo.',
		' functions, grouped by theme. Each one has the technical explanation, the hard part, the links and a step by step debugger.') + '</p>'
		+ '<div class="search-wrap"><input class="search big" placeholder="' + L('procurar (nome, ficheiro ou palavra)…', 'search (name, file or word)…') + '" aria-label="search"><kbd>/</kbd></div>'
		+ '<div class="fn-index"></div>';
	const draw = (q) => {
		q = (q || '').toLowerCase();
		let html = '';
		for (const g of GROUPS) {
			const list = CATALOG.filter(e => e.group === g.id && (!q || (e.cname || e.id).includes(q) || e.file.includes(q)
				|| e.tech.toLowerCase().includes(q) || e.hard.toLowerCase().includes(q)));
			if (!list.length)
				continue;
			html += '<h2 class="group-title">' + g.icon + ' ' + UI.esc(g.title) + ' <span class="muted">' + list.length + '</span></h2><div class="fn-grid">' + list.map(e =>
				'<a class="card fn-card g-' + g.id + '" href="#/f/' + e.id + '"><b>' + UI.esc(UI.fnName(e)) + '</b><span class="muted">' + UI.esc(e.file) + '</span>'
				+ '<p>' + UI.esc(PAGES.summary(e)) + '</p></a>').join('') + '</div>';
		}
		box.querySelector('.fn-index').innerHTML = html || '<p>' + L('Nada encontrado.', 'Nothing found.') + '</p>';
	};
	const search = box.querySelector('.search');
	search.oninput = (e) => draw(e.target.value);
	PAGES.keyHandler = (e) => {
		if (e.key === '/' && document.activeElement !== search) {
			search.focus();
			e.preventDefault();
		}
	};
	draw('');
};

/* First sentence of the technical text (short card text). */
PAGES.summary = (e) => {
	if (e.short)
		return e.short;
	const first = e.tech.split(/(?<=\.)\s/)[0];
	return first.length > 150 ? first.slice(0, 147) + '…' : first;
};

/* ---------------- One function ---------------- */

PAGES.funcao = (box, id, query) => {
	const entry = CATALOG_BY_ID[id];
	if (!entry) {
		box.innerHTML = '<p>' + L('Função desconhecida: ', 'Unknown function: ') + UI.esc(id) + '</p>';
		return;
	}
	const src = functionSource(entry.file, entry.cname || entry.id);
	const group = GROUPS.find(g => g.id === entry.group);
	const sig = src ? src.lines[src.start] : '';
	const isStatic = sig.startsWith('static');
	const calls = GRAPH.calls[id].filter(x => x !== id);
	const callers = GRAPH.callers[id];
	const self = GRAPH.calls[id].includes(id);
	let side = '<input class="search" placeholder="' + L('procurar função…', 'search function…') + '" aria-label="search"><div class="side-list">';
	for (const g of GROUPS) {
		side += '<div class="side-group">' + g.icon + ' ' + UI.esc(g.title) + '</div>';
		for (const e of CATALOG.filter(x => x.group === g.id))
			side += '<a class="side-item' + (e.id === id ? ' on' : '') + '" href="#/f/' + e.id + '" data-q="' + UI.esc((e.cname || e.id) + ' ' + e.file) + '">'
				+ UI.esc(UI.fnName(e)) + '</a>';
	}
	side += '</div>';
	const order = CATALOG.filter(e => e.group === entry.group);
	const at = order.indexOf(entry);
	const prev = order[at - 1];
	const next = order[at + 1];
	let unused = '';
	if (!callers.length && id !== 'main' && id !== 'checker_main')
		unused = '<p class="warn">' + L('Nenhuma função do projeto chama esta diretamente.', 'No function of the project calls this one directly.')
			+ (entry.group === 'ops' ? L(' Existe porque o subject define as 11 operações; mesmo assim, "' + id.slice(3) + '" pode aparecer na saída quando o buffer junta duas operações (ex.: sa + sb = ss).',
				' It exists because the subject defines the 11 operations; even so, "' + id.slice(3) + '" can appear in the output when the buffer merges two operations (e.g. sa + sb = ss).') : '') + '</p>';
	const toggle = '<button class="side-toggle" aria-expanded="false">☰ ' + L('Todas as funções', 'All functions') + ' (' + CATALOG.length + ')</button>';
	box.innerHTML = '<div class="fn-page"><aside class="fn-side">' + toggle + side + '</aside><div class="fn-main">'
		+ '<div class="crumbs"><a href="#/funcoes">' + L('Funções', 'Functions') + '</a> › ' + group.icon + ' ' + UI.esc(group.title) + '</div>'
		+ '<h1><code>' + UI.esc(entry.cname || entry.id) + '</code>' + (entry.id === 'checker_main' ? ' <small>(checker)</small>' : '') + '</h1>'
		+ '<div class="sig"><span class="file">' + UI.esc(entry.file) + ':' + (src ? src.start + 1 : '?') + '</span> '
		+ (isStatic ? '<span class="badge">static</span>' : '<span class="badge pub">' + L('pública (no header)', 'public (in the header)') + '</span>')
		+ (self ? '<span class="badge rec">' + L('recursiva', 'recursive') + ' ↻</span>' : '') + '</div>'
		+ '<pre class="sigline">' + UI.highlightC(sig.replace(/\t+/g, ' ')) + '</pre>'
		+ '<div class="explain">'
		+ '<div class="ex tech"><h3>' + L('Como funciona', 'How it works') + '</h3><p>' + UI.esc(entry.tech) + '</p></div>'
		+ '<div class="ex hard"><h3>' + L('A parte difícil', 'The hard part') + '</h3><p>' + UI.esc(entry.hard) + '</p></div></div>'
		+ '<div class="conn"><div><h4 class="callee-c">' + L('Chama', 'Calls') + ' (' + calls.length + ')</h4>' + (calls.length ? calls.map(c => UI.link(c)).join(' ') : '<span class="muted">' + L('nenhuma função do projeto', 'no function of the project') + '</span>') + '</div>'
		+ '<div><h4 class="caller-c">' + L('É chamada por', 'Called by') + ' (' + callers.length + ')</h4>' + (callers.length ? callers.map(c => UI.link(c)).join(' ') : '<span class="muted">' + L('ninguém (ponto de entrada)', 'nobody (entry point)') + '</span>') + '</div>'
		+ '<div><a class="button small" href="#/mapa?sel=' + id + '">' + L('ver no mapa', 'see on the map') + '</a></div></div>' + unused
		+ '<h2>' + L('Depurador passo a passo', 'Step by step debugger') + '</h2><p class="muted">' + L('A linha destacada é a que acabou de correr; o estado mostrado é DEPOIS dessa linha. As linhas já visitadas ficam sombreadas. Muda a entrada e carrega Enter.',
			'The highlighted line is the one that just ran; the state shown is AFTER that line. Visited lines are shaded. Change the input and press Enter.') + '</p>'
		+ '<div class="dbg-box"></div>'
		+ '<div class="pager">' + (prev ? '<a class="button" href="#/f/' + prev.id + '">← ' + UI.esc(UI.fnName(prev)) + '</a>' : '<span></span>')
		+ (next ? '<a class="button" href="#/f/' + next.id + '">' + UI.esc(UI.fnName(next)) + ' →</a>' : '<span></span>') + '</div>'
		+ '</div></div>';
	box.querySelector('.search').oninput = (e) => {
		const q = e.target.value.toLowerCase();
		box.querySelectorAll('.side-item').forEach(a => { a.style.display = !q || a.dataset.q.toLowerCase().includes(q) ? '' : 'none'; });
	};
	const centerOn = () => {
		const on = box.querySelector('.side-item.on');
		const list = box.querySelector('.side-list');
		if (on && list.clientHeight)
			list.scrollTop = on.offsetTop - list.clientHeight / 2;
	};
	centerOn();
	box.querySelector('.side-toggle').onclick = (e) => {
		const side = box.querySelector('.fn-side');
		const open = side.classList.toggle('open');
		e.currentTarget.setAttribute('aria-expanded', open);
		if (open)
			centerOn();
	};
	const dbg = box.querySelector('.dbg-box');
	UI.mountDebugger(dbg, entry, query.in, query.step);
	PAGES.keyHandler = dbg.dbgKeys;
	PAGES.stopHandler = dbg.dbgStop;
	PAGES.stateHandler = () => {
		const st = dbg.dbgState();
		return '#/f/' + id + '?in=' + encodeURIComponent(st.input) + '&step=' + st.step;
	};
};

/* ---------------- Map ---------------- */

PAGES.mapa = (box, id, query) => {
	box.innerHTML = '<h1>' + L('Mapa de dependências', 'Dependency map') + '</h1><p class="lead">' + L('Cada caixa é uma função; as colunas são o nível (a distância máxima a partir do main). As ligações foram lidas do código C real.',
		'Each box is a function; the columns are the level (the longest distance from main). The links were read from the real C code.') + '</p><div class="map-box"></div>';
	drawGraph(box.querySelector('.map-box'));
	if (query.sel) {
		const g = box.querySelector('.gnode[data-id="' + query.sel + '"]');
		if (g) {
			g.dispatchEvent(new MouseEvent('click'));
			g.scrollIntoView({ block: 'center', inline: 'center' });
		}
	}
};

/* ---------------- Lab ---------------- */

PAGES.lab = (box) => {
	box.innerHTML = '<h1>' + L('Laboratório', 'Lab') + '</h1><p class="lead">' + L('O push_swap completo a correr no browser. O motor JS dá exatamente a mesma saída do programa C (verificado com <code>tools/validar.js</code>).',
		'The whole push_swap running in the browser. The JS engine gives exactly the same output as the C program (checked with <code>tools/validar.js</code>).') + '</p>'
		+ '<div class="lab-box"></div><div class="card"><h2>' + L('Checker (bónus)', 'Checker (bonus)') + '</h2><p class="muted">' + L('Escreve operações à mão e vê o que o <code>./checker</code> responde.', 'Write operations by hand and see what <code>./checker</code> answers.') + '</p><div class="chk-box"></div></div>';
	const lab = box.querySelector('.lab-box');
	LAB.mount(lab);
	LAB.mountChecker(box.querySelector('.chk-box'));
	PAGES.stopHandler = lab.labStop;
	PAGES.keyHandler = (e) => {
		if (lab.labKeys)
			lab.labKeys(e);
	};
};

/* ---------------- Hard parts ---------------- */

const HARD = [
	{
		t: ['Porquê uma lista DUPLAMENTE ligada?', 'Why a DOUBLY linked list?'], f: ['stack_pop_bottom', 'stack_reverse_rotate'], input: ['stack_pop_bottom', '2 5 8'],
		x: ['rra/rrb/rrr tiram o fundo. Com o ponteiro above, o novo fundo é bottom->above: O(1). Numa lista simples seria O(n) por cada rra, e o algoritmo inteiro ficava uma classe de complexidade pior.',
			'rra/rrb/rrr remove the bottom. With the above pointer, the new bottom is bottom->above: O(1). In a singly linked list it would be O(n) per rra, and the whole algorithm would be one complexity class worse.']
	},
	{
		t: ['Ranks: porquê trocar os valores por 0..n-1?', 'Ranks: why change the values to 0..n-1?'], f: ['assign_indices'], input: ['assign_indices', '40 -3 17 900 5'],
		x: ['Depois de assign_indices os números são 0..n-1 sem buracos. Isso dá pivôs exatos (n/3 e 2n/3) ao quick sort, janelas por rank ao chunk sort e "o próximo maior é top_rank - 1" ao pull_max, sem procurar valores.',
			'After assign_indices the numbers are 0..n-1 without gaps. That gives exact pivots (n/3 and 2n/3) to the quick sort, windows by rank to the chunk sort and "the next biggest is top_rank - 1" to pull_max, without searching values.']
	},
	{
		t: ['Overflow ao ler números', 'Overflow when reading numbers'], f: ['parse_magnitude', 'parse_int'], input: ['parse_magnitude', '2147483648 | 2147483647'],
		x: ['O teste acc > (limit - digit) / 10 é feito ANTES de acc * 10 + digit, por isso nunca há overflow, mesmo com "99999999999999999999". O limite dos negativos é 2147483648, e -(long long)INT_MIN evita overflow ao negar.',
			'The test acc > (limit - digit) / 10 runs BEFORE acc * 10 + digit, so there is never an overflow, even with "99999999999999999999". The negative limit is 2147483648, and -(long long)INT_MIN avoids overflow when negating.']
	},
	{
		t: ['O buffer de operações (peephole)', 'The operations buffer (peephole)'], f: ['record_op', 'inverse_of', 'merge_of'], input: ['record_op', 'ra pb | pa'],
		x: ['As operações não são escritas logo: vão para um array. Cada nova é comparada com a última: se a desfaz (pb/pa, ra/rra…), apagam-se as duas; se podem juntar-se (ra+rb, rra+rrb, sa+sb), ficam uma só. O efeito nas stacks é igual, a saída é mais curta e os algoritmos ficam simples.',
			'The operations are not written right away: they go to an array. Each new one is compared with the last: if it undoes it (pb/pa, ra/rra…), both are deleted; if they can merge (ra+rb, rra+rrb, sa+sb), they become one. The effect on the stacks is the same, the output is shorter and the algorithms stay simple.']
	},
	{
		t: ['Desordem sem floats', 'Disorder without floats'], f: ['disorder_regime', 'print_disorder'], input: ['disorder_regime', '9 45'],
		x: ['mistakes/pairs < 0.2 ⇔ mistakes*5 < pairs. Para escrever a percentagem: hundredths = (m·20000 + p) / (2p) é round(m·10000/p) só com inteiros (round(x) = floor((2x+1)/2)).',
			'mistakes/pairs < 0.2 ⇔ mistakes*5 < pairs. To write the percentage: hundredths = (m·20000 + p) / (2p) is round(m·10000/p) with integers only (round(x) = floor((2x+1)/2)).']
	},
	{
		t: ['LIS: a maior subsequência crescente', 'LIS: the longest increasing subsequence'], f: ['lis_lengths', 'mark_lis', 'mark_nodes'], input: ['lis_lengths', '2 5 0 6 1 7 3 4'],
		x: ['Programação dinâmica O(n²): len[i] = 1 + max(len[j]) com j < i e rank[j] < rank[i]; prev[i] guarda o j escolhido. Seguir prev[] desde o maior len reconstrói a LIS. Esses nós ficam em A (keep = 1); com pouca desordem quase tudo fica e o Simple faz poucas operações.',
			'Dynamic programming O(n²): len[i] = 1 + max(len[j]) with j < i and rank[j] < rank[i]; prev[i] keeps the chosen j. Following prev[] from the biggest len rebuilds the LIS. Those nodes stay in A (keep = 1); with low disorder almost everything stays and Simple does few operations.']
	},
	{
		t: ['Inserção mais barata, num círculo', 'Cheapest insertion, in a circle'], f: ['cheapest_insert', 'insert_target', 'rotation', 'insert_one'], input: ['cheapest_insert', '1 4 6 9 | 5 8 2 7'],
		x: ['A está ordenada mas rodada (em círculo). Para cada nó de B: lugar em A = menor rank maior (ou o mínimo, se for o maior de todos); custo = |rotações em A| + |rotações em B|. As rotações têm sinal (+ ra, − rra) para insert_one usar rr/rrr quando vão no mesmo sentido.',
			'A is sorted but rotated (in a circle). For each node of B: place in A = smallest bigger rank (or the minimum, if it is the biggest of all); cost = |rotations in A| + |rotations in B|. The rotations have a sign (+ ra, − rra) so insert_one can use rr/rrr when they go the same way.']
	},
	{
		t: ['Janela deslizante e O(n√n)', 'Sliding window and O(n√n)'], f: ['push_window', 'window_width'], input: ['push_window', '8 3 12 1 10 5 0 14 7 2 11 4 13 6 9'],
		x: ['rank ≤ pushed → pb+rb; rank ≤ pushed+width → pb; senão ra. Cada volta de A envia ≥ width números, logo há ≤ n/width = O(√n) voltas de ≤ n rotações: O(n√n). B fica quase ordenada e pull_max tira sempre o maior a O(width) do topo ou do fundo.',
			'rank ≤ pushed → pb+rb; rank ≤ pushed+width → pb; else ra. Each turn of A sends ≥ width numbers, so there are ≤ n/width = O(√n) turns of ≤ n rotations: O(n√n). B ends almost sorted and pull_max always takes the biggest at O(width) from the top or the bottom.']
	},
	{
		t: ['O truque do segundo maior', 'The second biggest trick'], f: ['pull_max'], input: ['pull_max', '9 | 8 3 7 2 6 5 1 0 4'],
		x: ['Se cost(second) + 1 < cost(big): traz second, pa, traz big (que entretanto ficou mais perto), pa, sa. O +1 é o sa extra.',
			'If cost(second) + 1 < cost(big): bring second, pa, bring big (which got closer meanwhile), pa, sa. The +1 is the extra sa.']
	},
	{
		t: ['Quick sort de 3 vias com 4 lugares', '3-way quick sort with 4 places'], f: ['sort_chunk', 'split_chunk', 'destinations', 'normalize', 'move_node'], input: ['sort_chunk', '8 3 6 1 7 0 5 2 4'],
		x: ['Pivôs em 1/3 e 2/3 dos ranks do bloco. Cada nó vai para um de 3 lugares diferentes do atual com ≤ 3 operações (move_node). A recursão faz maiores → meio → menores porque A cresce de baixo para cima. normalize lê do topo quando o bloco é tudo o que a stack tem. Cada nível O(n), log₃ n níveis: O(n log n).',
			'Pivots at 1/3 and 2/3 of the block ranks. Each node goes to one of 3 places different from the current one with ≤ 3 operations (move_node). The recursion does biggest → middle → smallest because A grows from the bottom up. normalize reads from the top when the block is all the stack has. Each level O(n), log₃ n levels: O(n log n).']
	},
	{
		t: ['Ponteiro para função', 'Function pointer'], f: ['bring_to_top'], input: ['bring_to_top', '9 4 7 1 3 | | 1'],
		x: ['void (*rotate)(t_ps *) recebe op_ra, op_rra, op_rb ou op_rrb; o ciclo while (s->top != target) rotate(ps); funciona para os 4 casos.',
			'void (*rotate)(t_ps *) gets op_ra, op_rra, op_rb or op_rrb; the loop while (s->top != target) rotate(ps); works for the 4 cases.']
	},
	{
		t: ['O operador vírgula', 'The comma operator'], f: ['append_argument', 'parse_arguments'], input: ['append_argument', '4 x 2'],
		x: ['return (free_tokens(tokens), 0); avalia free_tokens e o resultado da expressão é 0. Poupa linhas (máximo 25 por função) sem perder a libertação de memória.',
			'return (free_tokens(tokens), 0); evaluates free_tokens and the result of the expression is 0. Saves lines (25 max per function) without losing the free.']
	},
	{
		t: ['Porquê estes limiares e estas complexidades?', 'Why these thresholds and complexities?'], f: ['sort_stack', 'disorder_regime'], input: ['sort_stack', '1 2 3 9 4 5 6 7 8'],
		x: ['Os limiares 0.2 e 0.5 vêm do enunciado. Com d < 0.2 a LIS do Simple é grande e o custo real fica muito abaixo de n². Com d ≥ 0.5 só O(n log n) cabe nos limites (500 números < 5500). As formas fáceis (rodada, invertida) e n ≤ 5 resolvem-se antes, em O(n) ou O(1), o que não quebra nenhuma classe.',
			'The 0.2 and 0.5 thresholds come from the subject. With d < 0.2 the LIS of Simple is big and the real cost is far below n². With d ≥ 0.5 only O(n log n) fits the limits (500 numbers < 5500). Easy shapes (rotated, reversed) and n ≤ 5 are solved before, in O(n) or O(1), which breaks no class.']
	}
];

const QA = [
	[['Porque é que o --bench vai para o stderr?', 'Why does --bench go to stderr?'],
		['O checker lê o stdout: se as métricas fossem para lá, o checker via linhas que não são operações e dava Error.', 'The checker reads stdout: if the metrics went there, the checker would see lines that are not operations and give Error.']],
	[['O que acontece com "./push_swap" sem argumentos?', 'What happens with "./push_swap" without arguments?'],
		['Não escreve nada e sai com 0 (parse_arguments devolve 1 com A vazia e o main termina).', 'It writes nothing and exits with 0 (parse_arguments returns 1 with A empty and main ends).']],
	[['E com "./push_swap 1 1" ou "./push_swap 2147483648"?', 'And with "./push_swap 1 1" or "./push_swap 2147483648"?'],
		['"Error" no stderr e código 1: stack_contains deteta o duplicado; parse_magnitude deteta o overflow.', '"Error" on stderr and code 1: stack_contains finds the duplicate; parse_magnitude finds the overflow.']],
	[['Porque não usam printf?', 'Why no printf?'],
		['Só são permitidas read, write, malloc, free e exit. ft_putstr_fd e ft_putnbr_fd fazem o trabalho com write.', 'Only read, write, malloc, free and exit are allowed. ft_putstr_fd and ft_putnbr_fd do the job with write.']],
	[['Onde estão os leaks possíveis e como os evitam?', 'Where are the possible leaks and how are they avoided?'],
		['Tokens do ft_split (free_tokens em todas as saídas), nós de A (stack_clear em erro e free_all no fim), buffer (free em free_all) e o buf da LIS (free no fim de mark_lis). Valgrind: 0 leaks.',
			'ft_split tokens (free_tokens on every exit), nodes of A (stack_clear on error and free_all at the end), the buffer (free in free_all) and the LIS buf (free at the end of mark_lis). Valgrind: 0 leaks.']],
	[['O que é a "desordem"?', 'What is the "disorder"?'],
		['Número de pares (i, j) com i acima de j e A[i] > A[j], a dividir pelo total de pares n(n-1)/2. Medida antes de qualquer operação.', 'Number of pairs (i, j) with i above j and A[i] > A[j], divided by the total pairs n(n-1)/2. Measured before any operation.']],
	[['Porque é que o Simple é O(n²) se faz uma LIS?', 'Why is Simple O(n²) if it does a LIS?'],
		['A LIS custa O(n²) comparações (não operações). As operações: no máximo n inserções, cada uma com no máximo n rotações → O(n²).', 'The LIS costs O(n²) comparisons (not operations). The operations: at most n insertions, each with at most n rotations → O(n²).']],
	[['O quick sort não tem pior caso O(n²)?', 'Does the quick sort not have an O(n²) worst case?'],
		['O clássico sim, com pivôs maus. Aqui os pivôs são ranks exatos (1/3 e 2/3), por isso cada nível divide sempre em terços.', 'The classic one does, with bad pivots. Here the pivots are exact ranks (1/3 and 2/3), so every level always splits into thirds.']],
	[['O que muda com --simple numa lista de 5 números?', 'What changes with --simple on a list of 5 numbers?'],
		['Com flag forçada não há atalhos do adaptativo; mas o próprio simple_sort usa sort_five para n ≤ 5.', 'With a forced flag there are no adaptive shortcuts; but simple_sort itself uses sort_five for n ≤ 5.']],
	[['Como sabem que a saída está certa?', 'How do you know the output is right?'],
		['Testes automáticos com o checker_linux oficial e o nosso checker (bónus), mais valgrind e sanitizers. Neste site, o motor JS foi comparado com o binário em 880 casos.', 'Automatic tests with the official checker_linux and our checker (bonus), plus valgrind and sanitizers. On this site, the JS engine was compared with the binary on 880 cases.']]
];

PAGES.dificeis = (box) => {
	let html = '<h1>' + L('Partes difíceis', 'Hard parts') + '</h1><p class="lead">' + L('Os pontos mais difíceis de explicar na defesa, cada um com atalho para o depurador.', 'The hardest points to explain in the defense, each with a shortcut to the debugger.') + '</p>'
		+ '<div class="grid2">';
	HARD.forEach((h, i) => {
		html += '<div class="card hard-card"><div class="hard-no">' + String(i + 1).padStart(2, '0') + '</div><h2>' + UI.esc(T(h.t)) + '</h2>'
			+ '<p>' + UI.esc(T(h.x)) + '</p>'
			+ '<div class="row">' + h.f.map(f => UI.link(f)).join(' ') + '<span class="grow"></span>' + debugLink(h.input[0], h.input[1]) + '</div></div>';
	});
	html += '</div><div class="card"><h2>' + L('Perguntas prováveis na defesa', 'Likely defense questions') + '</h2>'
		+ QA.map(([q, a]) => '<details class="qa"><summary>' + UI.esc(T(q)) + '</summary><p>' + UI.esc(T(a)) + '</p></details>').join('') + '</div>';
	box.innerHTML = html;
};
