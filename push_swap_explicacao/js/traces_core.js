/*
 * traces_core.js - step by step copies of the C functions for: main,
 * flags, parsing, stacks, the 11 operations, the ops buffer, output,
 * --bench, disorder and the bonus checker.
 *
 * Each trace does the same work as the C function, one line at a time,
 * and yields a step for each line. When a line calls another function,
 * the trace runs the real engine function in one go ("step over").
 */
'use strict';

/* ---------------- helpers ---------------- */

/* "a | b | c" -> ['a', 'b', 'c'] (trimmed). */
function parts(text, count) {
	const list = String(text || '').split('|').map(s => s.trim());
	while (list.length < (count || 0))
		list.push('');
	return list;
}

function opFromText(text) {
	const t = String(text || '').trim();
	let op = OP_ENUM.indexOf(t.toUpperCase());
	if (op < 0)
		op = OP_NAMES.indexOf(t.toLowerCase());
	if (op < 0 && /^\d+$/.test(t))
		op = Number(t);
	return op < 0 ? OP.NONE : op;
}

function locFromText(text) {
	const i = LOC_NAMES.indexOf(String(text || '').trim().toUpperCase());
	return i < 0 ? LOC.TOP_A : i;
}

function findValue(stack, value) {
	for (let n = stack.top; n; n = n.below)
		if (n.value === value)
			return n;
	return null;
}

function opsArray(ps, ptr) {
	return { name: 'ps->ops (buffer)', data: ps.ops.map(op_name), ptr: ptr || {} };
}

/* ---------------- main.c ---------------- */

TRACES.main = function* (ctx, input) {
	let argv = ['./push_swap', ...shellSplit(input)];
	let argc = argv.length;
	const ps = new_ps();
	ctx.usePs(ps);
	ctx.useIO();
	yield ctx.at('ps = (t_ps){0};', { argc, argv },
		'A struct t_ps começa toda a zeros: stacks vazias, contadores a 0 e o buffer de operações em NULL.');
	stack_init(ps.a);
	yield ctx.at('stack_init(&ps.a);', { 'ps.a': ps.a }, 'A stack A fica vazia: top = NULL, bottom = NULL, size = 0.');
	stack_init(ps.b);
	yield ctx.at('stack_init(&ps.b);', { 'ps.b': ps.b }, 'O mesmo para a stack B.');
	ps.strategy = STRATEGY.ADAPTIVE;
	yield ctx.at('ps.strategy = ADAPTIVE;', { 'ps.strategy': ctx.raw('ADAPTIVE') },
		'Sem flag, a estratégia por omissão é a adaptativa.');
	const args = { argc: argc, argv: argv };
	read_flags(args, ps);
	argc = args.argc;
	argv = args.argv;
	yield ctx.at('read_flags(&argc, &argv, &ps);', {
		argc, argv, 'ps.strategy': ctx.raw(STRATEGY_NAMES[ps.strategy]), 'ps.bench': ps.bench
	}, 'read_flags "come" as flags do início: argc diminui e argv avança. O que sobra são os números.');
	const ok = parse_arguments(ps.a, argc, argv);
	yield ctx.at('if (!parse_arguments(&ps.a, argc, argv))', { 'resultado': ok, 'ps.a.size': ps.a.size },
		ok ? 'Todos os números são válidos: A tem os números pela ordem dada (o primeiro no topo).'
			: 'Algum argumento é inválido (não é int, duplicado, vazio...).');
	if (!ok) {
		ft_putstr_fd('Error\n', 2);
		yield ctx.at('return (ft_putstr_fd(', {}, 'Escreve "Error" no stderr (fd 2) e sai com código 1.');
		return;
	}
	yield ctx.at('if (ps.a.size == 0)', { 'ps.a.size': ps.a.size },
		ps.a.size === 0 ? 'Sem números: não escreve nada.' : 'Há números para ordenar.');
	if (ps.a.size === 0) {
		yield ctx.at(['return (0);', 1], {}, 'Sai sem escrever nada, como pede o enunciado.');
		return;
	}
	measure_disorder(ps);
	yield ctx.at('measure_disorder(&ps);', { 'stats.mistakes': ps.stats.mistakes, 'stats.pairs': ps.stats.pairs },
		'Mede a desordem ANTES de mexer: pares fora de ordem / total de pares.');
	sort_stack(ps);
	yield ctx.at('sort_stack(&ps);', {
		'ps.regime': ctx.raw(STRATEGY_NAMES[ps.regime]), 'ps.ops_len': ps.ops.length
	}, 'Ordena. As operações NÃO são escritas logo: ficam no buffer ps.ops.');
	flush_ops(ps);
	yield ctx.at('flush_ops(&ps);', { 'ops escritas': ps.ops.length },
		'Agora sim: escreve todas as operações no stdout, uma por linha, e conta-as.');
	yield ctx.at('if (ps.bench)', { 'ps.bench': ps.bench },
		ps.bench ? 'Com --bench: mostra as métricas.' : 'Sem --bench: não mostra métricas.');
	if (ps.bench) {
		print_bench(ps);
		yield ctx.at('print_bench(&ps);', {}, 'As métricas vão para o stderr, para não estragar a saída do checker.');
	}
	free_all(ps);
	yield ctx.at('free_all(&ps);', {}, 'Liberta todos os nós e o buffer: sem leaks.');
	yield ctx.at(['return (0);', 2], {}, 'Fim com sucesso.');
};

/* ---------------- flags.c ---------------- */

function* traceSameWord(ctx, left, right) {
	let i = 0;
	const view = () => ({
		arrays: [charArray('left', left, { left: i }), charArray('right', right, { right: i })]
	});
	for (;;) {
		const cond = i < left.length && left[i] === right[i];
		yield ctx.at('while (*left && *left == *right)', { '*left': charLabel(left[i]), '*right': charLabel(right[i]) },
			cond ? 'Os caracteres são iguais e não é o fim: avança os dois.' : 'Parou: chegou ao fim de left ou encontrou uma diferença.', view());
		if (!cond)
			break;
		i++;
		yield ctx.at('left++;', {}, 'left aponta para o próximo carácter.', view());
		yield ctx.at('right++;', {}, 'right também.', view());
	}
	const eq = (left[i] || '\0') === (right[i] || '\0');
	yield ctx.at('return (*left == *right);', { 'resultado': eq },
		eq ? 'Os dois chegaram ao \\0 juntos: as palavras são iguais.' : 'Diferentes. Ex.: "--bench" e "--benchX" diferem no fim.', view());
	return eq;
}

TRACES.same_word = function* (ctx, input) {
	const [left, right] = parts(input, 2);
	yield* traceSameWord(ctx, left, right);
};

TRACES.strategy_value = function* (ctx, input) {
	const flag = String(input || '').trim();
	const checks = [['"--simple"', 'return (SIMPLE);', '--simple', 'SIMPLE'],
		['"--medium"', 'return (MEDIUM);', '--medium', 'MEDIUM'],
		['"--complex"', 'return (COMPLEX);', '--complex', 'COMPLEX'],
		['"--adaptive"', 'return (ADAPTIVE);', '--adaptive', 'ADAPTIVE']];
	for (const [ref, ret, word, name] of checks) {
		const eq = same_word(flag, word);
		yield ctx.at(ref, { flag, 'same_word(...)': eq }, eq ? 'É esta flag!' : 'Não é ' + word + '.');
		if (eq) {
			yield ctx.at(ret, { 'resultado': ctx.raw(name + ' (' + STRATEGY[name] + ')') }, 'Devolve o código da estratégia.');
			return;
		}
	}
	yield ctx.at('return (-1);', { 'resultado': -1 }, 'Não é uma flag de estratégia: devolve -1.');
};

TRACES.read_flags = function* (ctx, input) {
	const ps = ctx.usePs(new_ps());
	let argv = ['./push_swap', ...shellSplit(input)];
	let argc = argv.length;
	let has_strategy = 0;
	const v = (extra) => Object.assign({ argc, 'argv[1]': argv[1] === undefined ? null : argv[1], has_strategy,
		'ps->bench': ps.bench, 'ps->strategy': ctx.raw(STRATEGY_NAMES[ps.strategy]) }, extra || {});
	yield ctx.at('has_strategy = 0;', v(), 'Ainda não vimos nenhuma estratégia.');
	for (;;) {
		yield ctx.at('while (*argc > 1)', v(), argc > 1 ? 'Ainda há argumentos para ver.' : 'Acabaram os argumentos.');
		if (argc <= 1)
			return;
		const value = strategy_value(argv[1]);
		yield ctx.at('value = strategy_value((*argv)[1]);', v({ value }),
			value >= 0 ? argv[1] + ' é uma estratégia.' : argv[1] + ' não é uma estratégia.');
		const isBench = same_word(argv[1], '--bench') && !ps.bench;
		yield ctx.at('if (same_word((*argv)[1], "--bench") && !ps->bench)', v({ value }),
			isBench ? 'É --bench e ainda não tinha aparecido.' : 'Não é um --bench novo.');
		if (isBench) {
			ps.bench = 1;
			yield ctx.at('ps->bench = 1;', v({ value }), 'Liga o modo --bench.');
		}
		else {
			const isStrategy = value >= 0 && !has_strategy;
			yield ctx.at('else if (value >= 0 && !has_strategy)', v({ value }),
				isStrategy ? 'Primeira estratégia: aceita.' : 'Não é flag aceite (ou é repetida): pára aqui.');
			if (!isStrategy) {
				yield ctx.at('return ;', v({ value }), 'O resto (números ou lixo) fica para o parsing. Se for lixo, o parsing dá "Error".');
				return;
			}
			ps.strategy = value;
			yield ctx.at('ps->strategy = (t_strategy)value;', v({ value }), 'Guarda a estratégia.');
			has_strategy = 1;
			yield ctx.at('has_strategy = 1;', v({ value }), 'Uma segunda estratégia já não será aceite.');
		}
		argc--;
		yield ctx.at('(*argc)--;', v(), 'Menos um argumento. Como argc é um ponteiro, o main vê a mudança.');
		argv = argv.slice(1);
		yield ctx.at('(*argv)++;', v(), 'argv avança uma casa: o argv[1] seguinte é o próximo argumento.');
	}
};

/* ---------------- disorder.c ---------------- */

TRACES.count_mistakes = function* (ctx, input) {
	const ps = ctx.psFrom(input);
	const a = ps.a;
	let mistakes = 0;
	yield ctx.at('mistakes = 0;', { mistakes }, 'Conta os pares (i, j), com i acima de j, em que A[i] > A[j].');
	let first = a.top;
	yield ctx.at('first = a->top;', { first, mistakes }, 'first começa no topo.');
	for (;;) {
		yield ctx.at('while (first)', { first, mistakes }, first ? 'Ainda há elementos.' : 'Acabou.');
		if (!first)
			break;
		let second = first.below;
		yield ctx.at('second = first->below;', { first, second, mistakes }, 'second percorre todos os que estão abaixo de first.');
		for (;;) {
			yield ctx.at('while (second)', { first, second, mistakes });
			if (!second)
				break;
			const bad = first.value > second.value;
			mistakes += bad ? 1 : 0;
			yield ctx.at('mistakes += (first->value > second->value);', { first, second, mistakes },
				bad ? first.value + ' > ' + second.value + ': par fora de ordem, +1.' : first.value + ' < ' + second.value + ': par em ordem.');
			second = second.below;
			yield ctx.at('second = second->below;', { first, second, mistakes });
		}
		first = first.below;
		yield ctx.at('first = first->below;', { first, mistakes });
	}
	yield ctx.at('return (mistakes);', { mistakes }, 'Dois ciclos encaixados: O(n²) comparações, mas ZERO operações nas stacks.');
};

TRACES.measure_disorder = function* (ctx, input) {
	const ps = ctx.psFrom(input);
	ps.stats.mistakes = count_mistakes(ps.a);
	yield ctx.at('ps->stats.mistakes = count_mistakes(&ps->a);', { 'stats.mistakes': ps.stats.mistakes },
		'Número de pares fora de ordem.');
	ps.stats.pairs = ps.a.size * (ps.a.size - 1) / 2;
	const d = ps.stats.pairs ? ps.stats.mistakes / ps.stats.pairs : 0;
	yield ctx.at('ps->stats.pairs =', { 'stats.pairs': ps.stats.pairs, 'disorder': ctx.raw(d.toFixed(4)) },
		'Total de pares = n(n-1)/2. Usa long long porque com muitos números o valor fica grande. disorder = mistakes / pairs (0 = ordenado, 1 = invertido).');
};

/* ---------------- strategy.c ---------------- */

TRACES.disorder_regime = function* (ctx, input) {
	const [m, p] = parseNumbers(input);
	const stats = { mistakes: m || 0, pairs: p || 0 };
	const v = { 'stats->mistakes': stats.mistakes, 'stats->pairs': stats.pairs,
		'disorder': ctx.raw(stats.pairs ? (stats.mistakes / stats.pairs).toFixed(4) : '0') };
	const simple = stats.mistakes === 0 || stats.mistakes * 5 < stats.pairs;
	yield ctx.at('if (stats->mistakes == 0 || stats->mistakes * 5 < stats->pairs)',
		Object.assign({ 'mistakes * 5': stats.mistakes * 5 }, v),
		'mistakes/pairs < 0.2  ⇔  mistakes*5 < pairs. Com inteiros não há erros de arredondamento.');
	if (simple) {
		yield ctx.at('return (SIMPLE);', v, 'Pouca desordem: O(n²) (insertion com LIS).');
		return;
	}
	yield ctx.at('if (stats->mistakes * 2 < stats->pairs)', Object.assign({ 'mistakes * 2': stats.mistakes * 2 }, v),
		'mistakes/pairs < 0.5  ⇔  mistakes*2 < pairs.');
	if (stats.mistakes * 2 < stats.pairs) {
		yield ctx.at('return (MEDIUM);', v, 'Desordem média: O(n√n) (chunk sort).');
		return;
	}
	yield ctx.at('return (COMPLEX);', v, 'Muita desordem: O(n log n) (quick sort).');
};

/* "--medium 5 1 4" -> strategy MEDIUM and A = 5 1 4 */
function psWithStrategy(ctx, input) {
	const tokens = shellSplit(input);
	let strategy = STRATEGY.ADAPTIVE;
	if (tokens.length && tokens[0].startsWith('--')) {
		const s = strategy_value(tokens.shift());
		if (s >= 0)
			strategy = s;
	}
	const ps = ctx.psFrom(tokens.join(' '), { ranks: false });
	ps.strategy = strategy;
	return ps;
}

TRACES.sort_stack = function* (ctx, input) {
	const ps = psWithStrategy(ctx, input);
	measure_disorder(ps);
	const v = () => ({ 'ps->strategy': ctx.raw(STRATEGY_NAMES[ps.strategy]), 'ps->regime': ctx.raw(STRATEGY_NAMES[ps.regime]),
		'ps->a.size': ps.a.size, 'ops no buffer': ps.ops.length });
	ps.regime = ps.strategy;
	yield ctx.at('ps->regime = ps->strategy;', v(), 'Por defeito o regime é a estratégia pedida pela flag.');
	yield ctx.at('if (ps->strategy == ADAPTIVE)', v());
	if (ps.strategy === STRATEGY.ADAPTIVE) {
		ps.regime = disorder_regime(ps.stats);
		yield ctx.at('ps->regime = disorder_regime(&ps->stats);', v(),
			'Adaptativo: escolhe pela desordem medida (' + (ps.stats.pairs ? (100 * ps.stats.mistakes / ps.stats.pairs).toFixed(2) : '0') + '%).');
	}
	const sorted = stack_is_sorted(ps.a);
	yield ctx.at('if (stack_is_sorted(&ps->a))', v(), sorted ? 'Já está ordenada: 0 operações.' : 'Não está ordenada.');
	if (sorted) {
		yield ctx.at(['return ;', 1], v());
		return;
	}
	const small = ps.strategy === STRATEGY.ADAPTIVE && ps.a.size <= 5;
	yield ctx.at('if (ps->strategy == ADAPTIVE && ps->a.size <= 5)', v(), small ? 'Poucos elementos: caso pequeno.' : 'Não é o caso pequeno do adaptativo.');
	if (small) {
		sort_five(ps);
		yield ctx.at('sort_five(ps);', v(), 'Ordenado com a extração do mínimo (no máximo ~12 operações).');
		return;
	}
	if (ps.strategy === STRATEGY.ADAPTIVE) {
		const shaped = sort_shape(ps);
		yield ctx.at('else if (ps->strategy == ADAPTIVE && sort_shape(ps))', v(),
			shaped ? 'Era uma forma fácil (rodada ou invertida): resolvida em O(n).' : 'Não é uma forma fácil.');
		if (shaped) {
			yield ctx.at(['return ;', 2], v());
			return;
		}
	}
	else
		yield ctx.at('else if (ps->strategy == ADAPTIVE && sort_shape(ps))', v(), 'Estratégia forçada: os atalhos não se usam.');
	yield ctx.at('else if (ps->regime == SIMPLE)', v());
	if (ps.regime === STRATEGY.SIMPLE) {
		simple_sort(ps);
		yield ctx.at('simple_sort(ps);', v(), 'Ordenado com o Simple (insertion + LIS).');
		return;
	}
	yield ctx.at('else if (ps->regime == MEDIUM)', v());
	if (ps.regime === STRATEGY.MEDIUM) {
		chunk_sort(ps);
		yield ctx.at('chunk_sort(ps);', v(), 'Ordenado com o Medium (chunk sort).');
		return;
	}
	quick_sort(ps);
	yield ctx.at('quick_sort(ps);', v(), 'Ordenado com o Complex (quick sort de 3 vias).');
};

/* ---------------- bench.c ---------------- */

TRACES.strategy_name = function* (ctx, input) {
	const s = Math.max(0, STRATEGY_NAMES.indexOf(String(input).trim().toUpperCase()));
	const v = { strategy: ctx.raw(STRATEGY_NAMES[s]) };
	const list = [['if (strategy == SIMPLE)', 'return ("Simple");', 1], ['if (strategy == MEDIUM)', 'return ("Medium");', 2],
		['if (strategy == COMPLEX)', 'return ("Complex");', 3]];
	for (const [cond, ret, val] of list) {
		yield ctx.at(cond, v);
		if (s === val) {
			yield ctx.at(ret, v, 'Devolve um texto constante (está na memória do programa, não precisa de free).');
			return;
		}
	}
	yield ctx.at('return ("Adaptive");', v, 'Qualquer outro valor: Adaptive.');
};

TRACES.regime_complexity = function* (ctx, input) {
	const s = Math.max(0, STRATEGY_NAMES.indexOf(String(input).trim().toUpperCase()));
	const v = { regime: ctx.raw(STRATEGY_NAMES[s]) };
	yield ctx.at('if (regime == SIMPLE)', v);
	if (s === STRATEGY.SIMPLE)
		return yield ctx.at('return ("O(n^2)");', v);
	yield ctx.at('if (regime == MEDIUM)', v);
	if (s === STRATEGY.MEDIUM)
		return yield ctx.at('return ("O(n√n)");', v);
	yield ctx.at('return ("O(n log n)");', v, 'COMPLEX (e ADAPTIVE nunca chega aqui, porque o regime já foi escolhido).');
};

TRACES.print_disorder = function* (ctx, input) {
	ctx.useIO();
	const [m, p] = parseNumbers(input);
	const stats = { mistakes: m || 0, pairs: p || 0 };
	let hundredths = 0;
	const v = () => ({ 'stats->mistakes': stats.mistakes, 'stats->pairs': stats.pairs, hundredths });
	yield ctx.at('hundredths = 0;', v(), 'Vamos escrever a percentagem sem usar float.');
	yield ctx.at('if (stats->pairs)', v(), stats.pairs ? 'Há pares: podemos dividir.' : 'Zero pares (1 número): evita dividir por zero.');
	if (stats.pairs) {
		hundredths = Math.floor((stats.mistakes * 20000 + stats.pairs) / (2 * stats.pairs));
		yield ctx.at('hundredths = (stats->mistakes * 20000 + stats->pairs)', v(),
			'round(x) = floor(x + 0.5). Aqui x = mistakes*10000/pairs; multiplicamos tudo por 2 para ficar só com inteiros: (m*20000 + p) / (2p).');
	}
	ft_putnbr_fd(Math.floor(hundredths / 100), 2);
	yield ctx.at('ft_putnbr_fd(hundredths / 100, 2);', v(), 'Parte inteira da percentagem.');
	ft_putstr_fd('.', 2);
	yield ctx.at('ft_putstr_fd(".", 2);', v());
	yield ctx.at('if (hundredths % 100 < 10)', v(), hundredths % 100 < 10 ? 'Só um dígito: precisa de um 0 à esquerda (ex.: 5.07%).' : 'Dois dígitos.');
	if (hundredths % 100 < 10) {
		ft_putstr_fd('0', 2);
		yield ctx.at('ft_putstr_fd("0", 2);', v());
	}
	ft_putnbr_fd(hundredths % 100, 2);
	yield ctx.at('ft_putnbr_fd(hundredths % 100, 2);', v(), 'As duas casas decimais.');
	ft_putstr_fd('%\n', 2);
	yield ctx.at('ft_putstr_fd("%', v());
};

TRACES.total_ops = function* (ctx, input) {
	const count = new Array(OP.COUNT).fill(0);
	parseNumbers(input).slice(0, 11).forEach((n, i) => { count[i] = n; });
	let total = 0;
	let op = 0;
	const view = () => ({ arrays: [{ name: 'stats->count', data: count, labels: OP_NAMES, ptr: { op: op } }] });
	yield ctx.at('total = 0;', { total }, '', view());
	yield ctx.at('op = 0;', { total, op }, '', view());
	for (;;) {
		yield ctx.at('while (op < OP_COUNT)', { total, op }, '', view());
		if (op >= OP.COUNT)
			break;
		total += count[op++];
		yield ctx.at('total += stats->count[op++];', { total, op }, 'Soma e avança op na mesma linha (op++ depois de usar).', view());
	}
	yield ctx.at('return (total);', { total }, '', view());
};

function benchPs(ctx, input) {
	const ps = psWithStrategy(ctx, input);
	measure_disorder(ps);
	sort_stack(ps);
	const saved = IO;
	IO = { out: '', err: '' };
	flush_ops(ps);
	IO = saved;
	return ps;
}

TRACES.print_bench = function* (ctx, input) {
	const ps = benchPs(ctx, input);
	ctx.useIO();
	const v = (extra) => Object.assign({ 'total_ops': total_ops(ps.stats) }, extra || {});
	ft_putstr_fd('[bench] disorder: ', 2);
	yield ctx.at('ft_putstr_fd("[bench] disorder: ", 2);', v(), 'Tudo vai para o fd 2 (stderr).');
	print_disorder(ps.stats);
	yield ctx.at('print_disorder(&ps->stats);', v());
	ft_putstr_fd('[bench] strategy: ', 2);
	yield ctx.at('ft_putstr_fd("[bench] strategy: ", 2);', v());
	ft_putstr_fd(strategy_name(ps.strategy), 2);
	yield ctx.at('ft_putstr_fd(strategy_name(ps->strategy), 2);', v(), 'O nome da estratégia PEDIDA (Adaptive se não houve flag).');
	ft_putstr_fd(' / ', 2);
	yield ctx.at('ft_putstr_fd(" / ", 2);', v());
	ft_putstr_fd(regime_complexity(ps.regime), 2);
	yield ctx.at('ft_putstr_fd(regime_complexity(ps->regime), 2);', v(), 'A complexidade do método REALMENTE usado.');
	ft_putstr_fd('\n[bench] total_ops: ', 2);
	yield ctx.at('total_ops: ", 2);', v());
	ft_putnbr_fd(total_ops(ps.stats), 2);
	yield ctx.at('ft_putnbr_fd(total_ops(&ps->stats), 2);', v());
	let op = 0;
	yield ctx.at('op = 0;', v({ op }));
	for (;;) {
		yield ctx.at('while (op < OP_COUNT)', v({ op }));
		if (op >= OP.COUNT)
			break;
		const nl = op === OP.SA || op === OP.RA;
		yield ctx.at('if (op == OP_SA || op == OP_RA)', v({ op: ctx.raw(OP_ENUM[op]) }),
			nl ? 'Começa uma linha nova antes de sa e de ra (duas linhas de contagens).' : '');
		if (nl) {
			ft_putstr_fd('\n[bench]', 2);
			yield ctx.at('[bench]", 2);', v({ op: ctx.raw(OP_ENUM[op]) }));
		}
		ft_putstr_fd(' ', 2);
		ft_putstr_fd(op_name(op), 2);
		ft_putstr_fd(': ', 2);
		yield ctx.at('ft_putstr_fd(op_name(op), 2);', v({ op: ctx.raw(OP_ENUM[op]) }));
		ft_putnbr_fd(ps.stats.count[op], 2);
		yield ctx.at('ft_putnbr_fd(ps->stats.count[op], 2);', v({ op: ctx.raw(OP_ENUM[op]), 'count[op]': ps.stats.count[op] }));
		op++;
		yield ctx.at('op++;', v({ op }));
	}
	ft_putstr_fd('\n', 2);
	yield ctx.at('"\\n", 2);', v(), 'Termina com uma quebra de linha.');
};

/* ---------------- ops_buffer.c ---------------- */

TRACES.inverse_of = function* (ctx, input) {
	const op = opFromText(input);
	const v = { op: ctx.raw(OP_ENUM[op]) };
	const pairs = [['PA', 'PB'], ['PB', 'PA'], ['RA', 'RRA'], ['RRA', 'RA'], ['RB', 'RRB'], ['RRB', 'RB'], ['RR', 'RRR'], ['RRR', 'RR']];
	for (const [x, y] of pairs) {
		const hit = op === OP[x];
		yield ctx.at('if (op == OP_' + x + ')', v, hit ? 'Encontrado.' : '');
		if (hit) {
			yield ctx.at('return (OP_' + y + ');', { resultado: ctx.raw('OP_' + y) },
				OP_NAMES[OP[x]] + ' seguido de ' + OP_NAMES[OP[y]] + ' volta ao mesmo estado.');
			return;
		}
	}
	yield ctx.at('return (op);', { resultado: ctx.raw(OP_ENUM[op]) }, 'sa, sb e ss desfazem-se a si próprios (trocar duas vezes = não trocar).');
};

TRACES.merge_of = function* (ctx, input) {
	const [x, y] = String(input).trim().split(/\s+/).map(opFromText);
	const v = { x: ctx.raw(OP_ENUM[x]), y: ctx.raw(OP_ENUM[y]) };
	const rules = [['if ((x == OP_RA', 'return (OP_RR);', OP.RA, OP.RB, 'OP_RR'],
		['if ((x == OP_RRA', 'return (OP_RRR);', OP.RRA, OP.RRB, 'OP_RRR'],
		['if ((x == OP_SA', 'return (OP_SS);', OP.SA, OP.SB, 'OP_SS']];
	for (const [cond, ret, p, q, name] of rules) {
		const hit = (x === p && y === q) || (x === q && y === p);
		yield ctx.at(cond, v, hit ? 'Uma em A e outra em B, do mesmo tipo: juntam-se.' : '');
		if (hit) {
			yield ctx.at(ret, { resultado: ctx.raw(name) }, 'Duas operações viram uma: poupa uma linha na saída.');
			return;
		}
	}
	yield ctx.at('return (OP_NONE);', { resultado: ctx.raw('OP_NONE') }, 'Não se podem juntar.');
};

TRACES.grow = function* (ctx, input) {
	const old = parseOps(input);
	let cap = old.length;
	let bigger = null;
	let i;
	const view = () => ({ arrays: [{ name: 'ps->ops (antigo)', data: old.map(op_name), ptr: i !== undefined ? { i } : {} },
		{ name: 'bigger (novo)', data: bigger ? bigger.map(o => (o === null ? '?' : op_name(o))) : [], ptr: i !== undefined ? { i } : {} }] });
	const v = () => ({ 'ps->ops_len': old.length, 'ps->ops_cap': cap, i: i === undefined ? ctx.raw('?') : i });
	yield ctx.at('if (ps->ops_cap == 0)', v(), 'Só é chamada quando o buffer está cheio (ops_len == ops_cap). Na demo a capacidade é o tamanho da lista (no C é 1024, 2048, 4096...).', view());
	if (cap === 0) {
		cap = 1024;
		yield ctx.at('ps->ops_cap = 1024;', v(), 'Primeira vez: começa com 1024 lugares.', view());
	}
	else {
		cap *= 2;
		yield ctx.at('ps->ops_cap *= 2;', v(), 'Duplica. Duplicar faz com que copiar custe, em média, O(1) por operação.', view());
	}
	bigger = new Array(Math.min(cap, old.length + 4)).fill(null);
	yield ctx.at('bigger = malloc(', v(), 'Pede memória nova (na demo só mostramos as primeiras casas).', view());
	yield ctx.at('if (!bigger)', v(), 'Se o malloc falhar, a saída ficaria incompleta: é melhor dar Error.', view());
	i = -1;
	yield ctx.at('i = -1;', v(), '', view());
	for (;;) {
		++i;
		yield ctx.at('while (++i < ps->ops_len)', v(), i < old.length ? 'Ainda há operações para copiar.' : 'Cópia terminada.', view());
		if (i >= old.length)
			break;
		bigger[i] = old[i];
		yield ctx.at('bigger[i] = ps->ops[i];', v(), '', view());
	}
	yield ctx.at('free(ps->ops);', v(), 'Liberta o array antigo.', view());
	yield ctx.at('ps->ops = bigger;', v(), 'O buffer passa a ser o novo.', view());
};

TRACES.record_op = function* (ctx, input) {
	const [bufText, opText] = parts(input, 2);
	const ps = new_ps();
	ps.ops = parseOps(bufText);
	ps.ops_cap = ps.ops.length;
	const op = opFromText(opText);
	const view = () => ({ arrays: [opsArray(ps, ps.ops.length ? { 'último': ps.ops.length - 1 } : {})] });
	const v = (extra) => Object.assign({ op: ctx.raw(OP_ENUM[op]), 'ps->ops_len': ps.ops.length }, extra || {});
	yield ctx.at('if (ps->ops_len > 0)', v(), ps.ops.length ? 'Há uma operação anterior para comparar.' : 'Buffer vazio: só guarda.', view());
	if (ps.ops.length > 0) {
		const last = ps.ops[ps.ops.length - 1];
		yield ctx.at('last = ps->ops[ps->ops_len - 1];', v({ last: ctx.raw(OP_ENUM[last]) }), 'A última operação guardada.', view());
		const inv = inverse_of(last) === op;
		yield ctx.at('if (inverse_of(last) == op)', v({ last: ctx.raw(OP_ENUM[last]), 'inverse_of(last)': ctx.raw(OP_ENUM[inverse_of(last)]) }),
			inv ? op_name(last) + ' + ' + op_name(op) + ' = nada! As duas cancelam-se.' : 'Não se cancelam.', view());
		if (inv) {
			ps.ops.pop();
			yield ctx.at('ps->ops_len--;', v(), 'Apaga a anterior e não guarda a nova: menos 2 operações na saída.', view());
			yield ctx.at(['return ;', 1], v(), '', view());
			return;
		}
		const m = merge_of(last, op);
		yield ctx.at('if (merge_of(last, op) != OP_NONE)', v({ 'merge_of(last, op)': ctx.raw(OP_ENUM[m]) }),
			m !== OP.NONE ? 'Podem juntar-se numa só.' : 'Não se juntam.', view());
		if (m !== OP.NONE) {
			ps.ops[ps.ops.length - 1] = m;
			yield ctx.at('ps->ops[ps->ops_len - 1] = merge_of(last, op);', v(), 'A anterior é trocada pela operação dupla: menos 1 operação.', view());
			yield ctx.at(['return ;', 2], v(), '', view());
			return;
		}
	}
	const full = ps.ops.length === ps.ops_cap;
	yield ctx.at('if (ps->ops_len == ps->ops_cap)', v({ 'ps->ops_cap': ps.ops_cap }), full ? 'Cheio: precisa de crescer.' : 'Há espaço.', view());
	if (full) {
		ps.ops_cap = ps.ops_cap ? ps.ops_cap * 2 : 1024;
		yield ctx.at('grow(ps);', v({ 'ps->ops_cap': ps.ops_cap }), 'O buffer duplica de tamanho.', view());
	}
	ps.ops.push(op);
	yield ctx.at('ps->ops[ps->ops_len++] = op;', v(), 'Guarda no fim e soma 1 ao tamanho.', view());
};

/* ---------------- ops_output.c ---------------- */

TRACES.op_name = function* (ctx, input) {
	const op = opFromText(input);
	const v = { op: ctx.raw(OP_ENUM[op] + ' (' + op + ')') };
	const order = ['SA', 'SB', 'SS', 'PA', 'PB', 'RA', 'RB', 'RR', 'RRA', 'RRB'];
	for (const x of order) {
		yield ctx.at('if (op == OP_' + x + ')', v);
		if (op === OP[x]) {
			yield ctx.at('return ("' + x.toLowerCase() + '");', v, 'Texto que o checker espera.');
			return;
		}
	}
	yield ctx.at('return ("rrr");', v, 'O último caso não precisa de if.');
};

TRACES.flush_ops = function* (ctx, input) {
	const ps = ctx.psFrom(input, { ranks: false });
	measure_disorder(ps);
	sort_stack(ps);
	ctx.useIO();
	let i = 0;
	const view = () => ({ arrays: [opsArray(ps, { i }), { name: 'stats.count', data: ps.stats.count.slice(), labels: OP_NAMES }] });
	yield ctx.at('i = 0;', { i, 'ps->ops_len': ps.ops.length }, 'As stacks já estão ordenadas; o buffer tem a lista final de operações.', view());
	for (;;) {
		yield ctx.at('while (i < ps->ops_len)', { i }, '', view());
		if (i >= ps.ops.length)
			break;
		ft_putstr_fd(op_name(ps.ops[i]), 1);
		yield ctx.at('ft_putstr_fd(op_name(ps->ops[i]), 1);', { i, 'ps->ops[i]': ctx.raw(OP_ENUM[ps.ops[i]]) }, 'Escreve o nome no stdout (fd 1).', view());
		ft_putstr_fd('\n', 1);
		yield ctx.at('"\\n", 1);', { i }, '', view());
		ps.stats.count[ps.ops[i]]++;
		yield ctx.at('ps->stats.count[ps->ops[i]]++;', { i }, 'Conta para o --bench. Assim o bench conta exatamente o que foi escrito.', view());
		i++;
		yield ctx.at('i++;', { i }, '', view());
	}
};

TRACES.exit_error = function* (ctx, input) {
	const ps = ctx.psFrom(input, { ops: true });
	ctx.useIO();
	free_all(ps);
	yield ctx.at('free_all(ps);', {}, 'Primeiro liberta tudo (mesmo a sair, o subject pede zero leaks).');
	ft_putstr_fd('Error\n', 2);
	yield ctx.at('ft_putstr_fd("Error', {}, '"Error" no stderr.');
	yield ctx.at('exit(1);', {}, 'Termina o programa com código 1. Só acontece se um malloc falhar.');
};

TRACES.free_all = function* (ctx, input) {
	const ps = ctx.psFrom(input, { ops: true });
	ps.ops_cap = Math.max(ps.ops.length, 1024);
	const v = () => ({ 'ps->a.size': ps.a.size, 'ps->b.size': ps.b.size, 'ps->ops_len': ps.ops.length, 'ps->ops_cap': ps.ops_cap });
	stack_clear(ps.a);
	yield ctx.at('stack_clear(&ps->a);', v(), 'Liberta cada nó de A.');
	stack_clear(ps.b);
	yield ctx.at('stack_clear(&ps->b);', v(), 'E de B.');
	yield ctx.at('free(ps->ops);', v(), 'Liberta o array de operações.');
	const len = ps.ops.length;
	ps.ops = [];
	yield ctx.at('ps->ops = NULL;', Object.assign(v(), { 'ps->ops_len': len }), 'NULL evita usar ou libertar duas vezes a mesma memória.');
	yield ctx.at('ps->ops_len = 0;', v());
	ps.ops_cap = 0;
	yield ctx.at('ps->ops_cap = 0;', v(), 'Tudo de volta a zero.');
};

/* ---------------- stack_basic.c / stack_extra.c (pointer view) ---------------- */

function stacksFrom(ctx, text) {
	const [aText, bText] = parts(text, 2);
	const a = new_stack();
	const b = new_stack();
	for (const v of parseNumbers(aText))
		stack_push_bottom(a, node_new(v));
	for (const v of parseNumbers(bText))
		stack_push_bottom(b, node_new(v));
	return { a, b };
}

TRACES.stack_init = function* (ctx) {
	const stack = { top: '??', bottom: '??', size: '??' };
	ctx.useStacks({ stack });
	yield ctx.at('stack_init(t_stack', { stack }, 'Entrada: uma t_stack acabada de declarar tem lixo de memória.');
	stack.top = null;
	yield ctx.at('stack->top = NULL;', { stack }, 'top = NULL: ainda não há topo.');
	stack.bottom = null;
	yield ctx.at('stack->bottom = NULL;', { stack }, 'Sem nós, não há fundo.');
	stack.size = 0;
	yield ctx.at('stack->size = 0;', { stack }, 'Zero nós: stack vazia e pronta a usar.');
};

TRACES.stack_push = function* (ctx, input) {
	const [aText, vText] = parts(input, 2);
	const { a } = stacksFrom(ctx, aText);
	const stack = a;
	ctx.useStacks({ stack });
	const node = node_new(parseNumbers(vText)[0] || 0);
	const v = () => ({ stack, node });
	yield ctx.at('stack_push(t_stack', v(), 'Entrada: o nó novo ainda está solto, fora da stack.');
	node.below = stack.top;
	yield ctx.at('node->below = stack->top;', v(), 'O nó novo vai ficar por cima do topo atual: aponta para baixo, para ele.');
	node.above = null;
	yield ctx.at('node->above = NULL;', v(), 'Ninguém fica acima do topo.');
	yield ctx.at('if (stack->top)', v(), stack.top ? 'A stack não está vazia.' : 'A stack está vazia.');
	if (stack.top) {
		stack.top.above = node;
		yield ctx.at('stack->top->above = node;', v(), 'O antigo topo passa a ter o nó novo acima dele (ligação nos dois sentidos).');
	}
	else {
		stack.bottom = node;
		yield ctx.at('stack->bottom = node;', v(), 'Stack vazia: o nó novo é ao mesmo tempo topo e fundo.');
	}
	stack.top = node;
	yield ctx.at('stack->top = node;', v(), 'O nó novo é o topo.');
	stack.size++;
	yield ctx.at('stack->size++;', v(), 'Mais um nó. Tudo em O(1): nenhum ciclo.');
};

TRACES.stack_pop = function* (ctx, input) {
	const { a } = stacksFrom(ctx, input);
	const stack = a;
	ctx.useStacks({ stack });
	let popped = null;
	const v = () => ({ stack, popped });
	yield ctx.at('if (stack->size == 0)', v(), stack.size === 0 ? 'Vazia: nada para tirar.' : 'Há pelo menos um nó.');
	if (stack.size === 0) {
		yield ctx.at('return (NULL);', v());
		return;
	}
	popped = stack.top;
	yield ctx.at('popped = stack->top;', v(), 'Guarda o topo antes de mexer.');
	stack.top = stack.top.below;
	yield ctx.at('stack->top = stack->top->below;', v(), 'O de baixo passa a ser o topo.');
	yield ctx.at('if (stack->top)', v());
	if (stack.top) {
		stack.top.above = null;
		yield ctx.at('stack->top->above = NULL;', v(), 'O novo topo já não tem ninguém acima.');
	}
	else {
		stack.bottom = null;
		yield ctx.at('stack->bottom = NULL;', v(), 'Era o único nó: a stack fica vazia.');
	}
	stack.size--;
	yield ctx.at('stack->size--;', v());
	popped.above = null;
	yield ctx.at('popped->above = NULL;', v(), 'Desliga o nó retirado para não apontar para a stack antiga.');
	popped.below = null;
	yield ctx.at('popped->below = NULL;', v(), 'O nó está agora "solto".');
	yield ctx.at('return (popped);', v());
};

TRACES.stack_send = function* (ctx, input) {
	const { a, b } = stacksFrom(ctx, input);
	ctx.useStacks({ source: a, destination: b });
	const to_send = stack_pop(a);
	yield ctx.at('to_send = stack_pop(source);', { to_send }, 'Tira o topo da origem.');
	yield ctx.at('if (!to_send)', { to_send }, to_send ? '' : 'Origem vazia: nada a fazer.');
	if (!to_send) {
		yield ctx.at('return ;', {});
		return;
	}
	stack_push(b, to_send);
	yield ctx.at('stack_push(destination, to_send);', { to_send }, 'E põe-no no topo do destino. É isto que pa e pb fazem.');
};

TRACES.stack_swap = function* (ctx, input) {
	const { a } = stacksFrom(ctx, input);
	const stack = a;
	ctx.useStacks({ stack });
	let first = null;
	let second = null;
	const v = () => ({ stack, first, second });
	yield ctx.at('if (stack->size < 2)', v());
	if (stack.size < 2) {
		yield ctx.at('return ;', v(), 'Com menos de 2 não há o que trocar.');
		return;
	}
	first = stack_pop(stack);
	yield ctx.at('first = stack_pop(stack);', v(), 'Tira o primeiro.');
	second = stack_pop(stack);
	yield ctx.at('second = stack_pop(stack);', v(), 'Tira o segundo.');
	stack_push(stack, first);
	yield ctx.at('stack_push(stack, first);', v(), 'Volta a pôr o primeiro...');
	stack_push(stack, second);
	yield ctx.at('stack_push(stack, second);', v(), '...e o segundo por cima. Trocaram! Reutilizar pop/push evita mexer em 6 ponteiros à mão.');
};

TRACES.stack_push_bottom = function* (ctx, input) {
	const [aText, vText] = parts(input, 2);
	const { a } = stacksFrom(ctx, aText);
	const stack = a;
	ctx.useStacks({ stack });
	const node = node_new(parseNumbers(vText)[0] || 0);
	const v = () => ({ stack, node });
	yield ctx.at('stack_push_bottom(t_stack', v(), 'Entrada: é o espelho de stack_push, o nó vai para o fundo.');
	node.below = null;
	yield ctx.at('node->below = NULL;', v(), 'Ninguém fica abaixo do fundo.');
	node.above = stack.bottom;
	yield ctx.at('node->above = stack->bottom;', v(), 'node->above aponta para o fundo antigo.');
	yield ctx.at('if (stack->bottom)', v());
	if (stack.bottom) {
		stack.bottom.below = node;
		yield ctx.at('stack->bottom->below = node;', v(), 'O fundo antigo aponta para baixo, para o nó novo.');
	}
	else {
		stack.top = node;
		yield ctx.at('stack->top = node;', v(), 'Stack vazia: o nó também é o topo.');
	}
	stack.bottom = node;
	yield ctx.at('stack->bottom = node;', v());
	stack.size++;
	yield ctx.at('stack->size++;', v(), 'O parsing usa esta função: o primeiro número dado fica no topo.');
};

TRACES.stack_pop_bottom = function* (ctx, input) {
	const { a } = stacksFrom(ctx, input);
	const stack = a;
	ctx.useStacks({ stack });
	let popped = null;
	const v = () => ({ stack, popped });
	yield ctx.at('if (stack->size == 0)', v());
	if (stack.size === 0) {
		yield ctx.at('return (NULL);', v());
		return;
	}
	popped = stack.bottom;
	yield ctx.at('popped = stack->bottom;', v(), 'Guarda o fundo.');
	stack.bottom = stack.bottom.above;
	yield ctx.at('stack->bottom = stack->bottom->above;', v(), 'O de cima do fundo passa a ser o fundo. Sem o ponteiro above isto seria O(n)!');
	yield ctx.at('if (stack->bottom)', v());
	if (stack.bottom) {
		stack.bottom.below = null;
		yield ctx.at('stack->bottom->below = NULL;', v());
	}
	else {
		stack.top = null;
		yield ctx.at('stack->top = NULL;', v(), 'Era o único: fica vazia.');
	}
	stack.size--;
	yield ctx.at('stack->size--;', v());
	popped.above = null;
	yield ctx.at('popped->above = NULL;', v());
	popped.below = null;
	yield ctx.at('popped->below = NULL;', v());
	yield ctx.at('return (popped);', v());
};

TRACES.stack_rotate = function* (ctx, input) {
	const { a } = stacksFrom(ctx, input);
	const stack = a;
	ctx.useStacks({ stack });
	yield ctx.at('if (stack->size < 2)', { stack });
	if (stack.size < 2) {
		yield ctx.at('return ;', { stack }, 'Rodar 0 ou 1 elemento não muda nada.');
		return;
	}
	const node = stack_pop(stack);
	yield ctx.at('stack_push_bottom(stack, stack_pop(stack));', { 'stack_pop(stack)': node }, 'Primeiro corre stack_pop: o topo sai...');
	stack_push_bottom(stack, node);
	yield ctx.at('stack_push_bottom(stack, stack_pop(stack));', { stack }, '...e depois stack_push_bottom põe-no no fundo. O(1).');
};

TRACES.stack_reverse_rotate = function* (ctx, input) {
	const { a } = stacksFrom(ctx, input);
	const stack = a;
	ctx.useStacks({ stack });
	yield ctx.at('if (stack->size < 2)', { stack });
	if (stack.size < 2) {
		yield ctx.at('return ;', { stack });
		return;
	}
	const node = stack_pop_bottom(stack);
	yield ctx.at('stack_push(stack, stack_pop_bottom(stack));', { 'stack_pop_bottom(stack)': node }, 'O fundo sai...');
	stack_push(stack, node);
	yield ctx.at('stack_push(stack, stack_pop_bottom(stack));', { stack }, '...e vai para o topo. O(1) graças ao ponteiro bottom.');
};

TRACES.stack_clear = function* (ctx, input) {
	const { a } = stacksFrom(ctx, input);
	const stack = a;
	ctx.useStacks({ stack });
	for (;;) {
		yield ctx.at('while (stack->size)', { stack });
		if (!stack.size)
			break;
		const n = stack_pop(stack);
		yield ctx.at('free(stack_pop(stack));', { 'libertado': ctx.raw('nó ' + n.value) }, 'Tira o topo e liberta-o.');
	}
};

/* ---------------- stack_checks.c ---------------- */

TRACES.stack_is_sorted = function* (ctx, input) {
	const ps = ctx.psFrom(input);
	const stack = ps.a;
	yield ctx.at('if (stack->size <= 1)', { 'stack->size': stack.size });
	if (stack.size <= 1) {
		yield ctx.at(['return (1);', 1], {}, '0 ou 1 elemento estão sempre ordenados.');
		return;
	}
	let current = stack.top;
	yield ctx.at('current = stack->top;', { current });
	for (;;) {
		yield ctx.at('while (current->below)', { current }, current.below ? '' : 'Chegou ao fundo sem encontrar erros.');
		if (!current.below)
			break;
		const bad = current.value > current.below.value;
		yield ctx.at('if (current->value > current->below->value)', { current, 'current->below': current.below },
			bad ? current.value + ' > ' + current.below.value + ': não está ordenada.' : 'Este par está bem.');
		if (bad) {
			yield ctx.at('return (0);', {});
			return;
		}
		current = current.below;
		yield ctx.at('current = current->below;', { current });
	}
	yield ctx.at(['return (1);', 2], {}, 'Ordenada do menor (topo) para o maior (fundo).');
};

TRACES.stack_contains = function* (ctx, input) {
	const [aText, vText] = parts(input, 2);
	const ps = ctx.psFrom(aText);
	const value = parseNumbers(vText)[0];
	let current = ps.a.top;
	yield ctx.at('current = stack->top;', { value, current });
	for (;;) {
		yield ctx.at('while (current)', { value, current });
		if (!current)
			break;
		const hit = current.value === value;
		yield ctx.at('if (current->value == value)', { value, current }, hit ? 'Encontrado: é um duplicado!' : '');
		if (hit) {
			yield ctx.at('return (1);', { value }, 'O parsing dá "Error" com duplicados.');
			return;
		}
		current = current.below;
		yield ctx.at('current = current->below;', { value, current });
	}
	yield ctx.at('return (0);', { value }, 'Não existe: pode ser adicionado. Para n números isto dá O(n²) no total, aceitável.');
};

TRACES.node_new = function* (ctx, input) {
	const value = parseNumbers(input)[0] || 0;
	const node = { id: ++NODE_ID, value: '??', index: '??', keep: '??', above: '??', below: '??' };
	const holder = { top: null, bottom: null, size: 0 };
	ctx.useStacks({});
	const v = () => ({ value, node: ctx.raw('{ value: ' + node.value + ', index: ' + node.index + ', keep: ' + node.keep
		+ ', above: ' + (node.above === '??' ? '??' : 'NULL') + ', below: ' + (node.below === '??' ? '??' : 'NULL') + ' }') });
	yield ctx.at('node = malloc(sizeof(t_node));', v(), 'malloc dá memória com lixo: todos os campos são desconhecidos (??).');
	yield ctx.at('if (!node)', v(), 'Se o malloc falhar, devolve NULL e o parsing dá Error.');
	node.value = value;
	yield ctx.at('node->value = value;', v());
	node.index = -1;
	yield ctx.at('node->index = -1;', v(), '-1 = rank ainda não calculado.');
	node.keep = 0;
	yield ctx.at('node->keep = 0;', v());
	node.above = null;
	yield ctx.at('node->above = NULL;', v());
	node.below = null;
	yield ctx.at('node->below = NULL;', v(), 'Nó isolado, sem vizinhos.');
	yield ctx.at('return (node);', v());
	void holder;
};

/* ---------------- op_*.c: the 11 operations ---------------- */

function makeOpTrace(name) {
	const OPU = 'OP_' + name.toUpperCase();
	const op = OP[name.toUpperCase()];
	return function* (ctx, input) {
		const ps = ctx.psFrom(input, { ops: true });
		const v = () => ({ 'ps->a.size': ps.a.size, 'ps->b.size': ps.b.size, 'ops_len': ps.ops.length });
		const both = name === 'ss' || name === 'rr' || name === 'rrr';
		const isPush = name === 'pa' || name === 'pb';
		const st = isPush ? (name === 'pa' ? 'b' : 'a') : name[name.length - 1];
		let cond;
		if (both) {
			cond = ps.a.size < 2 && ps.b.size < 2;
			yield ctx.at('if (ps->a.size < 2 && ps->b.size < 2)', v(), cond ? 'Nenhuma stack tem 2 elementos: não faz nada.' : 'Pelo menos uma das stacks tem 2 ou mais elementos.');
		}
		else if (isPush) {
			cond = !ps[st].size;
			yield ctx.at('if (!ps->' + st + '.size)', v(), cond ? 'Stack ' + st.toUpperCase() + ' vazia: não há o que empurrar.' : '');
		}
		else {
			cond = ps[st].size < 2;
			yield ctx.at('if (ps->' + st + '.size < 2)', v(), cond ? 'Menos de 2: não faz nada (e NÃO escreve a operação).' : '');
		}
		if (cond) {
			yield ctx.at('return ;', v());
			return;
		}
		const reverse = name.length === 3;
		const fn = name.startsWith('s') ? stack_swap : reverse ? stack_reverse_rotate : stack_rotate;
		const fname = name.startsWith('s') ? 'stack_swap' : reverse ? 'stack_reverse_rotate' : 'stack_rotate';
		if (isPush) {
			const from = name === 'pa' ? 'b' : 'a';
			const to = name === 'pa' ? 'a' : 'b';
			stack_send(ps[from], ps[to]);
			yield ctx.at('stack_send(&ps->' + from + ', &ps->' + to + ');', v(), 'O topo de ' + from.toUpperCase() + ' vai para o topo de ' + to.toUpperCase() + '.');
		}
		else if (both) {
			fn(ps.a);
			yield ctx.at(fname + '(&ps->a);', v());
			fn(ps.b);
			yield ctx.at(fname + '(&ps->b);', v());
		}
		else {
			fn(ps[st]);
			yield ctx.at(fname + '(&ps->' + st + ');', v());
		}
		const before = ps.ops.slice();
		record_op(ps, op);
		let note = 'Guardada no buffer.';
		if (ps.ops.length < before.length)
			note = 'O buffer cancelou ' + op_name(before[before.length - 1]) + ' + ' + name + ' (desfaziam-se).';
		else if (ps.ops.length === before.length && before.length)
			note = 'O buffer juntou ' + op_name(before[before.length - 1]) + ' + ' + name + ' = ' + op_name(ps.ops[ps.ops.length - 1]) + '.';
		yield ctx.at('record_op(ps, ' + OPU + ');', v(), note);
	};
}
for (const name of OP_NAMES)
	TRACES['op_' + name] = makeOpTrace(name);

/* ---------------- parse_int.c ---------------- */

function* traceMagnitude(ctx, text, limit, outer) {
	let k = 0;
	let acc = 0;
	let digit;
	const view = () => ({ arrays: [charArray('text', text, { text: k })] });
	const v = (e) => Object.assign({}, outer || {}, { '*acc': acc, limit, digit: digit === undefined ? ctx.raw('?') : digit }, e || {});
	yield ctx.at('*acc = 0;', v(), '', view());
	yield ctx.at('if (!*text)', v(), text.length ? '' : 'Sem dígitos (ex.: "-" sozinho): erro.', view());
	if (!text.length) {
		yield ctx.at(['return (0);', 1], v(), '', view());
		return 0;
	}
	for (;;) {
		yield ctx.at('while (*text)', v(), '', view());
		if (k >= text.length)
			break;
		const bad = text[k] < '0' || text[k] > '9';
		yield ctx.at("if (*text < '0' || *text > '9')", v(), bad ? '"' + text[k] + '" não é um dígito: erro.' : '', view());
		if (bad) {
			yield ctx.at(['return (0);', 2], v(), '', view());
			return 0;
		}
		digit = text.charCodeAt(k) - 48;
		yield ctx.at("digit = *text - '0';", v(), "Truque ASCII: '7' - '0' = 7.", view());
		const over = acc > Math.floor((limit - digit) / 10);
		yield ctx.at('if (*acc > (limit - digit) / 10)', v({ '(limit - digit) / 10': Math.floor((limit - digit) / 10) }),
			over ? 'acc*10 + digit passaria o limite: overflow → erro. Testamos ANTES de multiplicar.' : 'Ainda cabe.', view());
		if (over) {
			yield ctx.at(['return (0);', 3], v(), '', view());
			return 0;
		}
		acc = acc * 10 + digit;
		yield ctx.at('*acc = *acc * 10 + digit;', v(), '', view());
		k++;
		yield ctx.at('text++;', v(), '', view());
	}
	yield ctx.at('return (1);', v(), 'Número válido.', view());
	return 1;
}

TRACES.parse_magnitude = function* (ctx, input) {
	const [text, lim] = parts(input, 2);
	yield* traceMagnitude(ctx, text, Number(lim || INT_MAX));
};

TRACES.parse_int = function* (ctx, input) {
	let text = String(input);
	const original = text;
	let sign = 1;
	let limit;
	const view = () => ({ arrays: [charArray('text', original, { text: original.length - text.length })] });
	const v = () => ({ text, sign, limit: limit === undefined ? ctx.raw('?') : limit });
	yield ctx.at('if (!text || !value)', v(), 'Proteção contra ponteiros NULL.', view());
	yield ctx.at('sign = 1;', v(), '', view());
	const hasSign = text[0] === '-' || text[0] === '+';
	yield ctx.at("if (*text == '-' || *text == '+')", v(), hasSign ? 'Tem sinal.' : 'Sem sinal.', view());
	if (hasSign) {
		yield ctx.at("if (*text == '-')", v(), '', view());
		if (text[0] === '-') {
			sign = -1;
			yield ctx.at('sign = -1;', v(), '', view());
		}
		text = text.slice(1);
		yield ctx.at('text++;', v(), 'Salta o sinal. Só um sinal é aceite: "--5" dá erro depois.', view());
	}
	limit = INT_MAX;
	yield ctx.at('limit = INT_MAX;', v(), '', view());
	yield ctx.at('if (sign == -1)', v(), '', view());
	if (sign === -1) {
		limit = -INT_MIN;
		yield ctx.at('limit = -(long long)INT_MIN;', v(), 'Negativos podem ir até 2147483648 (INT_MIN = -2147483648). O cast para long long evita overflow ao negar.', view());
	}
	const acc = { v: 0 };
	const ok = parse_magnitude(text, limit, acc);
	yield ctx.at('if (!parse_magnitude(text, limit, &acc))', Object.assign(v(), { acc: acc.v, ok }),
		ok ? 'Os dígitos são válidos e cabem.' : 'Dígitos inválidos ou número grande demais.', view());
	if (!ok) {
		yield ctx.at(['return (0);', 2], v(), 'Erro.', view());
		return;
	}
	yield ctx.at('*value = (int)(acc * sign);', Object.assign(v(), { '*value': acc.v * sign }), 'Só escreve em *value quando tudo correu bem.', view());
	yield ctx.at('return (1);', v(), '', view());
};

/* ---------------- parse_args.c ---------------- */

TRACES.append_token = function* (ctx, input) {
	const [aText, token] = parts(input, 2);
	const ps = ctx.psFrom(aText, { ranks: false });
	const a = ps.a;
	const value = { v: 0 };
	const ok = parse_int(token, value);
	yield ctx.at('if (!parse_int(text, &parsed_value))', { text: token, ok, parsed_value: ok ? value.v : ctx.raw('?') },
		ok ? 'É um int válido.' : 'Não é um int válido: erro.');
	if (!ok) {
		yield ctx.at(['return (0);', 1], {});
		return;
	}
	const dup = stack_contains(a, value.v);
	yield ctx.at('if (stack_contains(a, parsed_value))', { parsed_value: value.v, dup }, dup ? 'Já existe em A: duplicado → erro.' : 'Ainda não existe.');
	if (dup) {
		yield ctx.at(['return (0);', 2], {});
		return;
	}
	const node = node_new(value.v);
	yield ctx.at('node = node_new(parsed_value);', { node: ctx.raw('nó novo ' + node.value) });
	yield ctx.at('if (!node)', {});
	stack_push_bottom(a, node);
	yield ctx.at('stack_push_bottom(a, node);', { node }, 'Vai para o FUNDO: assim a ordem dos argumentos é mantida e o primeiro fica no topo.');
	yield ctx.at('return (1);', {});
};

TRACES.append_argument = function* (ctx, input) {
	const [aText, argument] = String(input).includes('|') ? parts(input, 2) : ['', String(input)];
	const ps = ctx.psFrom(aText, { ranks: false });
	const arg = unescapeText(argument);
	const tokens = split_whitespace(arg);
	let i = 0;
	const view = () => ({ arrays: [{ name: 'tokens', data: tokens.map(t => (t === null ? 'NULL' : '"' + t + '"')), ptr: { i } }] });
	yield ctx.at('tokens = split_whitespace(argument);', { argument: arg }, 'Um argumento pode ter vários números: "3 1 2".', view());
	yield ctx.at('if (!tokens)', {}, '', view());
	yield ctx.at('if (!tokens[0])', { 'tokens[0]': tokens[0] }, tokens[0] ? '' : 'Argumento vazio ou só espaços: erro.', view());
	if (!tokens[0]) {
		yield ctx.at(['return (free_tokens(tokens), 0);', 1], {}, 'O operador vírgula: primeiro free_tokens, depois devolve 0. Poupa linhas (norma).', view());
		return;
	}
	yield ctx.at('i = 0;', { i }, '', view());
	for (;;) {
		yield ctx.at('while (tokens[i])', { i, 'tokens[i]': tokens[i] }, '', view());
		if (!tokens[i])
			break;
		const ok = append_token(ps.a, tokens[i]);
		yield ctx.at('if (!append_token(a, tokens[i]))', { i, 'tokens[i]': tokens[i], ok }, ok ? 'Adicionado ao fundo de A.' : 'Token inválido: erro.', view());
		if (!ok) {
			yield ctx.at(['return (free_tokens(tokens), 0);', 2], {}, 'Liberta os tokens antes de sair (sem leaks).', view());
			return;
		}
		i++;
		yield ctx.at('i++;', { i }, '', view());
	}
	yield ctx.at('return (free_tokens(tokens), 1);', {}, '', view());
};

TRACES.parse_arguments = function* (ctx, input) {
	const argv = ['./push_swap', ...shellSplit(input)];
	const argc = argv.length;
	const ps = ctx.psFrom('', { ranks: false });
	let i = 1;
	const view = () => ({ arrays: [{ name: 'argv', data: argv.map(s => '"' + s + '"'), ptr: { i } }] });
	yield ctx.at('i = 1;', { argc, i }, 'argv[0] é o nome do programa: começa em 1.', view());
	for (;;) {
		yield ctx.at('while (i < argc)', { argc, i }, '', view());
		if (i >= argc)
			break;
		const ok = append_argument(ps.a, argv[i]);
		yield ctx.at('if (!append_argument(a, argv[i]))', { i, 'argv[i]': argv[i], ok }, ok ? '' : 'Erro neste argumento.', view());
		if (!ok) {
			stack_clear(ps.a);
			yield ctx.at('return (stack_clear(a), 0);', {}, 'Liberta o que já estava em A e devolve 0: o main escreve "Error".', view());
			return;
		}
		i++;
		yield ctx.at('i++;', { i }, '', view());
	}
	yield ctx.at('return (1);', { 'a->size': ps.a.size }, 'Sem argumentos devolve 1 com A vazia: o main não escreve nada.', view());
};

/* ---------------- split_whitespace.c ---------------- */

TRACES.free_tokens = function* (ctx, input) {
	const tokens = String(input).trim().split(/\s+/).filter(Boolean);
	tokens.push(null);
	let i = 0;
	const view = () => ({ arrays: [{ name: 'tokens', data: tokens.map(t => (t === null ? 'NULL' : '"' + t + '"')), ptr: { i } }] });
	yield ctx.at('if (!tokens)', {}, 'free_tokens(NULL) não faz nada.', view());
	yield ctx.at('i = 0;', { i }, '', view());
	for (;;) {
		yield ctx.at('while (tokens[i])', { i }, tokens[i] === null ? 'Chegou ao NULL final.' : '', view());
		if (tokens[i] === null)
			break;
		tokens[i] = '(livre)';
		i++;
		yield ctx.at('free(tokens[i++]);', { i }, 'Liberta cada string...', view());
	}
	yield ctx.at('free(tokens);', {}, '...e depois o array de ponteiros.', view());
};

TRACES.split_whitespace = function* (ctx, input) {
	const text = unescapeText(input);
	let copy = [];
	let i = 0;
	const view = () => ({ arrays: [charArray('text', text, { i }), { name: 'copy', data: copy.map(charLabel), ptr: { i } }] });
	yield ctx.at('if (!text)', {}, '', view());
	yield ctx.at('copy = malloc(ft_strlen(text) + 1);', { 'ft_strlen(text)': text.length }, '+1 para o \\0.', view());
	yield ctx.at('if (!copy)', {}, '', view());
	yield ctx.at('i = 0;', { i }, '', view());
	for (;;) {
		yield ctx.at('while (text[i])', { i }, '', view());
		if (i >= text.length)
			break;
		copy[i] = text[i];
		yield ctx.at('copy[i] = text[i];', { i }, '', view());
		const code = text.charCodeAt(i);
		const ws = code >= 9 && code <= 13;
		yield ctx.at('if (text[i] >= 9 && text[i] <= 13)', { i, 'text[i]': ctx.raw(String(code)) }, ws ? 'É \\t \\n \\v \\f ou \\r (códigos 9 a 13).' : '', view());
		if (ws) {
			copy[i] = ' ';
			yield ctx.at("copy[i] = ' ';", { i }, 'Troca por espaço: assim basta um ft_split por espaço.', view());
		}
		i++;
		yield ctx.at('i++;', { i }, '', view());
	}
	copy[i] = '\0';
	yield ctx.at("copy[i] = '\\0';", { i }, '', view());
	const tokens = ft_split(copy.slice(0, i).join(''), ' ');
	yield ctx.at("tokens = ft_split(copy, ' ');", { tokens: tokens.map(t => t) }, '', view());
	yield ctx.at('free(copy);', {}, 'A cópia já não é precisa. Trabalhar numa cópia evita alterar argv.', view());
	yield ctx.at('return (tokens);', {}, '', view());
};

/* ---------------- ft_split.c ---------------- */

TRACES.allocate_words = function* (ctx, input) {
	const s = unescapeText(input);
	const c = ' ';
	let i = 0;
	let words = 0;
	const view = () => ({ arrays: [charArray('s', s, { i })] });
	yield ctx.at('if (!s)', {}, '', view());
	yield ctx.at('words = 0;', { words }, '', view());
	yield ctx.at('i = 0;', { i }, '', view());
	for (;;) {
		yield ctx.at('while (s[i])', { i, words }, '', view());
		if (i >= s.length)
			break;
		const start = s[i] !== c && (i === 0 || s[i - 1] === c);
		yield ctx.at('if (s[i] != c && (i == 0 || s[i - 1] == c))', { i, words }, start ? 'Começa uma palavra aqui (não é separador e o anterior era).' : '', view());
		if (start) {
			words++;
			yield ctx.at('words++;', { i, words }, '', view());
		}
		i++;
		yield ctx.at('i++;', { i, words }, '', view());
	}
	yield ctx.at('return (malloc(sizeof(char *) * (words + 1)));', { words }, words + ' palavras + 1 lugar para o NULL final.', view());
};

TRACES.word_len = function* (ctx, input) {
	const [s, iText] = parts(input, 2);
	const c = ' ';
	const i = Number(iText || 0);
	let len = 0;
	const view = () => ({ arrays: [charArray('s', s, { i, 'i+len': i + len })] });
	yield ctx.at('len = 0;', { i, len }, '', view());
	for (;;) {
		const go = i + len < s.length && s[i + len] !== c;
		yield ctx.at('while (s[i + len] && s[i + len] != c)', { i, len }, go ? '' : 'Fim da palavra.', view());
		if (!go)
			break;
		len++;
		yield ctx.at('len++;', { i, len }, '', view());
	}
	yield ctx.at('return (len);', { len }, '', view());
};

TRACES.free_words = function* (ctx, input) {
	const [list, countText] = parts(input, 2);
	const words = list.split(/\s+/).filter(Boolean);
	const count = Number(countText || words.length);
	let i = 0;
	const view = () => ({ arrays: [{ name: 'words', data: words.map((w, k) => (k < i ? '(livre)' : '"' + w + '"')), ptr: { i } }] });
	yield ctx.at('i = 0;', { i, count }, 'Usada quando um malloc falha a meio: só as count primeiras palavras existem.', view());
	for (;;) {
		yield ctx.at('while (i < count)', { i, count }, '', view());
		if (i >= count)
			break;
		i++;
		yield ctx.at('free(words[i++]);', { i }, '', view());
	}
	yield ctx.at('free(words);', {}, '', view());
};

TRACES.ft_split = function* (ctx, input) {
	const s = unescapeText(input);
	const c = ' ';
	const words = allocate_words(s, c);
	let i = 0;
	let count = 0;
	let len = 0;
	const view = () => ({ arrays: [charArray('s', s, { i }), { name: 'words', data: words.map(w => (w === null ? '?' : '"' + w + '"')), ptr: { count } }] });
	yield ctx.at('words = allocate_words(s, c);', { 'lugares': words.length }, 'Primeiro conta as palavras e reserva o array.', view());
	yield ctx.at('if (!words)', {}, '', view());
	yield ctx.at('i = 0;', { i }, '', view());
	yield ctx.at('count = 0;', { count }, '', view());
	for (;;) {
		yield ctx.at('while (s[i])', { i, count }, '', view());
		if (i >= s.length)
			break;
		len = word_len(s, c, i);
		yield ctx.at('len = word_len(s, c, i);', { i, len }, len ? 'Há uma palavra com ' + len + ' letras aqui.' : 'Aqui está um separador.', view());
		yield ctx.at('if (len)', { len }, '', view());
		if (len) {
			words[count] = ft_substr(s, i, len);
			yield ctx.at('words[count] = ft_substr(s, i, len);', { 'words[count]': words[count] }, 'Copia a palavra para memória nova.', view());
			yield ctx.at('if (!words[count])', {}, '', view());
			count++;
			yield ctx.at('count++;', { count }, '', view());
		}
		i += len + (s[i + len] === c ? 1 : 0);
		yield ctx.at('i += len + (s[i + len] == c);', { i }, 'Salta a palavra e (se houver) UM separador. (x == c) vale 1 ou 0.', view());
	}
	words[count] = null;
	yield ctx.at('words[count] = NULL;', { count }, 'O NULL marca o fim do array.', view());
	yield ctx.at('return (words);', {}, '', view());
};

/* ---------------- ft_utils.c ---------------- */

TRACES.ft_strlen = function* (ctx, input) {
	const s = unescapeText(input);
	let i = 0;
	const view = () => ({ arrays: [charArray('s', s, { i })] });
	yield ctx.at('i = 0;', { i }, '', view());
	for (;;) {
		yield ctx.at('while (s[i])', { i }, i < s.length ? '' : "Chegou ao '\\0'.", view());
		if (i >= s.length)
			break;
		i++;
		yield ctx.at('i++;', { i }, '', view());
	}
	yield ctx.at('return (i);', { i }, 'size_t porque um tamanho nunca é negativo.', view());
};

TRACES.ft_substr = function* (ctx, input) {
	const [s, startText, lenText] = parts(input, 3);
	const start = Number(startText || 0);
	let len = Number(lenText || 0);
	let sub = [];
	let i = 0;
	let source_len;
	const view = () => ({ arrays: [charArray('s', s, { 'start+i': start + i }), { name: 'sub', data: sub.map(charLabel), ptr: { i } }] });
	const v = () => ({ start, len, source_len: source_len === undefined ? ctx.raw('?') : source_len, i });
	yield ctx.at('if (!s)', v(), '', view());
	source_len = s.length;
	yield ctx.at('source_len = ft_strlen(s);', v(), '', view());
	yield ctx.at('if ((size_t)start >= source_len)', v(), start >= source_len ? 'start está fora da string: devolve "".' : '', view());
	if (start >= source_len) {
		len = 0;
		yield ctx.at('len = 0;', v(), '', view());
	}
	else {
		yield ctx.at('else if (len > source_len - start)', v(), len > source_len - start ? 'Pede mais do que existe: corta.' : '', view());
		if (len > source_len - start) {
			len = source_len - start;
			yield ctx.at('len = source_len - start;', v(), '', view());
		}
	}
	yield ctx.at('sub = malloc(len + 1);', v(), '', view());
	yield ctx.at('if (!sub)', v(), '', view());
	yield ctx.at('i = 0;', v(), '', view());
	for (;;) {
		yield ctx.at('while (i < len)', v(), '', view());
		if (i >= len)
			break;
		sub[i] = s[start + i];
		yield ctx.at('sub[i] = s[start + i];', v(), '', view());
		i++;
		yield ctx.at('i++;', v(), '', view());
	}
	sub[i] = '\0';
	yield ctx.at("sub[i] = '\\0';", v(), '', view());
	yield ctx.at('return (sub);', { sub: sub.slice(0, i).join('') }, '', view());
};

TRACES.ft_putstr_fd = function* (ctx, input) {
	const [s, fdText] = parts(input, 2);
	const fd = Number(fdText || 1);
	ctx.useIO();
	ft_putstr_fd(unescapeText(s), fd);
	yield ctx.at('write(fd, s, ft_strlen(s));', { s, fd }, 'Um só write com o tamanho todo: mais rápido do que escrever letra a letra. fd 1 = stdout, fd 2 = stderr.');
};

TRACES.ft_putnbr_fd = function* (ctx, input) {
	const [nText, fdText] = parts(input, 2);
	const fd = Number(fdText || 1);
	ctx.useIO();
	const calls = [];
	function* rec(n) {
		calls.push(n);
		const v = () => ({ n, 'chamadas': ctx.raw(calls.map(x => 'ft_putnbr_fd(' + x + ')').join(' → ')) });
		yield ctx.at('if (n < 0)', v(), 'Profundidade da recursão: ' + calls.length + '.');
		if (n < 0) {
			c_write(fd, '-');
			yield ctx.at('write(fd, "-", 1);', v());
			n = -n;
			yield ctx.at('n = -n;', v(), 'n é long long, por isso -INT_MIN não dá overflow.');
		}
		yield ctx.at('if (n >= 10)', v(), n >= 10 ? 'Tem mais dígitos à esquerda: escreve-os primeiro (recursão).' : 'Só um dígito: caso base.');
		if (n >= 10) {
			yield ctx.at('ft_putnbr_fd(n / 10, fd);', v(), 'Chama-se a si própria com ' + Math.floor(n / 10) + '.');
			yield* rec(Math.floor(n / 10));
		}
		const digit = String.fromCharCode(48 + (n % 10));
		yield ctx.at("digit = '0' + n % 10;", Object.assign(v(), { digit: digit }), 'O último dígito em ASCII.');
		c_write(fd, digit);
		yield ctx.at('write(fd, &digit, 1);', v(), 'Os dígitos saem pela ordem certa porque cada chamada escreve DEPOIS da chamada mais interna.');
		calls.pop();
	}
	yield* rec(Number(nText || 0));
};

/* ---------------- bonus: read_op_bonus.c ---------------- */

TRACES.read_line = function* (ctx, input) {
	const data = unescapeText(input);
	const stdin = { data, pos: 0 };
	let len = 0;
	let line = [];
	let r;
	let c = '';
	const view = () => ({ arrays: [charArray('stdin', data, { lido: stdin.pos }), { name: 'line[5]', data: line.map(charLabel).concat(new Array(Math.max(0, 5 - line.length)).fill('')), ptr: { len } }] });
	const v = () => ({ len, r: r === undefined ? ctx.raw('?') : r, c: ctx.raw("'" + charLabel(c) + "'") });
	yield ctx.at('len = 0;', v(), 'Lê UMA linha, byte a byte, com read (não precisa de get_next_line).', view());
	let rd = c_read(stdin);
	r = rd.r;
	c = rd.c;
	yield ctx.at(['r = read(0, &c, 1);', 1], v(), 'read devolve 1 se leu um byte, 0 no fim da entrada.', view());
	for (;;) {
		const go = r === 1 && c !== '\n';
		yield ctx.at("while (r == 1 && c != '", v(), go ? '' : (r === 1 ? "Encontrou o '\\n': fim da linha." : 'Fim da entrada.'), view());
		if (!go)
			break;
		yield ctx.at('if (len == 4)', v(), len === 4 ? 'Já tem 4 letras e ainda não acabou: nenhuma operação tem 5. Erro.' : '', view());
		if (len === 4) {
			yield ctx.at(['return (-1);', 1], v(), 'Também protege o buffer line[5] contra overflow.', view());
			return;
		}
		line[len++] = c;
		yield ctx.at('line[len++] = c;', v(), '', view());
		rd = c_read(stdin);
		r = rd.r;
		c = rd.c;
		yield ctx.at(['r = read(0, &c, 1);', 2], v(), '', view());
	}
	line[len] = '\0';
	yield ctx.at("line[len] = '\\0';", v(), 'Termina a string (sem o \\n).', view());
	const bad = r < 0 || (r === 0 && len > 0);
	yield ctx.at('if (r < 0 || (r == 0 && len > 0))', v(), bad ? 'A última linha não tem \\n (ou erro de read): Error.' : '', view());
	if (bad) {
		yield ctx.at(['return (-1);', 2], v(), '', view());
		return;
	}
	yield ctx.at('if (r == 0)', v(), r === 0 ? 'Entrada acabou de forma limpa.' : '', view());
	if (r === 0) {
		yield ctx.at('return (0);', v(), '', view());
		return;
	}
	yield ctx.at('return (1);', v(), 'Leu uma linha completa.', view());
};

TRACES.same_text = function* (ctx, input) {
	const [left, right] = parts(input, 2);
	yield* traceSameWord(ctx, left, right);
};

TRACES.parse_op = function* (ctx, input) {
	const line = String(input).trim();
	let op = 0;
	yield ctx.at('op = 0;', { line, op });
	for (;;) {
		yield ctx.at('while (op < OP_COUNT)', { line, op });
		if (op >= OP.COUNT)
			break;
		const eq = same_text(line, op_name(op));
		yield ctx.at('if (same_text(line, op_name((t_op)op)))', { line, 'op_name(op)': op_name(op), eq },
			eq ? 'Igual: é esta a operação.' : '');
		if (eq) {
			yield ctx.at('return ((t_op)op);', { resultado: ctx.raw(OP_ENUM[op]) }, 'Reutiliza op_name: o texto aceite é exatamente o que o push_swap escreve.');
			return;
		}
		op++;
		yield ctx.at('op++;', { line, op });
	}
	yield ctx.at('return (OP_NONE);', { resultado: ctx.raw('OP_NONE') }, 'Não é nenhuma das 11: o checker dá Error.');
};

TRACES.apply_op = function* (ctx, input) {
	const [aText, bText, opText] = parts(input, 3);
	const ps = ctx.psFrom(aText + '|' + bText);
	const op = opFromText(opText);
	const v = { op: ctx.raw(OP_ENUM[op]) };
	const rows = [['if (op == OP_SA || op == OP_SS)', 'stack_swap(a);', [OP.SA, OP.SS], () => stack_swap(ps.a)],
		['if (op == OP_SB || op == OP_SS)', 'stack_swap(b);', [OP.SB, OP.SS], () => stack_swap(ps.b)],
		['if (op == OP_PA)', 'stack_send(b, a);', [OP.PA], () => stack_send(ps.b, ps.a)],
		['if (op == OP_PB)', 'stack_send(a, b);', [OP.PB], () => stack_send(ps.a, ps.b)],
		['if (op == OP_RA || op == OP_RR)', 'stack_rotate(a);', [OP.RA, OP.RR], () => stack_rotate(ps.a)],
		['if (op == OP_RB || op == OP_RR)', 'stack_rotate(b);', [OP.RB, OP.RR], () => stack_rotate(ps.b)],
		['if (op == OP_RRA || op == OP_RRR)', 'stack_reverse_rotate(a);', [OP.RRA, OP.RRR], () => stack_reverse_rotate(ps.a)],
		['if (op == OP_RRB || op == OP_RRR)', 'stack_reverse_rotate(b);', [OP.RRB, OP.RRR], () => stack_reverse_rotate(ps.b)]];
	for (const [cond, act, ops, fn] of rows) {
		const hit = ops.includes(op);
		yield ctx.at(cond, v, hit ? 'Sim.' : '');
		if (hit) {
			fn();
			yield ctx.at(act, v, 'Usa as funções de stack diretamente: não escreve nada nem usa o buffer.');
		}
	}
};

TRACES.finish = function* (ctx, input) {
	const [aText, bText, msg, fdText] = parts(input, 4);
	const ps = ctx.psFrom(aText + '|' + bText);
	ctx.useIO();
	const fd = Number(fdText || 1);
	const text = unescapeText(msg || 'OK\\n');
	stack_clear(ps.a);
	yield ctx.at('stack_clear(a);', { msg: text, fd });
	stack_clear(ps.b);
	yield ctx.at('stack_clear(b);', { msg: text, fd }, 'Liberta tudo antes de qualquer saída.');
	ft_putstr_fd(text, fd);
	yield ctx.at('ft_putstr_fd(msg, fd);', { msg: text, fd });
	yield ctx.at('if (fd == 2)', { fd }, fd === 2 ? 'Mensagem de erro: código 1.' : 'OK/KO: código 0.');
	yield ctx.at(fd === 2 ? 'return (1);' : 'return (0);', { resultado: fd === 2 ? 1 : 0 });
};

/* ---------------- bonus: checker_bonus.c ---------------- */

TRACES.run_ops = function* (ctx, input) {
	const [aText, rest] = [String(input).split('|')[0], String(input).split('|').slice(1).join('|')];
	const ps = ctx.psFrom(aText);
	const stdin = { data: unescapeText(rest.trim()), pos: 0 };
	const line = { text: '' };
	const view = () => ({ arrays: [charArray('stdin', stdin.data, { lido: stdin.pos })] });
	let status = read_line(stdin, line);
	yield ctx.at(['status = read_line(line);', 1], { status, line: line.text }, '', view());
	for (;;) {
		yield ctx.at('while (status == 1)', { status }, status === 1 ? 'Há uma linha para tratar.' : '', view());
		if (status !== 1)
			break;
		const op = parse_op(line.text);
		yield ctx.at('op = parse_op(line);', { line: line.text, op: ctx.raw(OP_ENUM[op]) }, '', view());
		yield ctx.at('if (op == OP_NONE)', { op: ctx.raw(OP_ENUM[op]) }, op === OP.NONE ? 'Linha inválida: Error.' : '', view());
		if (op === OP.NONE) {
			yield ctx.at('return (-1);', {}, '', view());
			return;
		}
		apply_op(ps.a, ps.b, op);
		yield ctx.at('apply_op(a, b, op);', { op: ctx.raw(OP_ENUM[op]) }, 'Aplica a operação às stacks.', view());
		status = read_line(stdin, line);
		yield ctx.at(['status = read_line(line);', 2], { status, line: line.text }, '', view());
	}
	yield ctx.at('return (status);', { status }, status === 0 ? 'Fim normal da entrada.' : 'Erro de leitura (linha sem \\n ou longa demais).', view());
};

TRACES.checker_main = function* (ctx, input) {
	const pieces = String(input).split('|');
	const args = shellSplit(pieces[0]);
	const stdinText = unescapeText(pieces.slice(1).join('|').trim());
	const ps = ctx.psFrom('');
	ctx.useIO();
	const a = ps.a;
	const b = ps.b;
	const argc = args.length + 1;
	yield ctx.at('stack_init(&a);', { argc });
	yield ctx.at('stack_init(&b);', { argc });
	yield ctx.at('if (argc < 2)', { argc }, argc < 2 ? 'Sem argumentos: não escreve nada.' : '');
	if (argc < 2) {
		yield ctx.at('return (0);', {});
		return;
	}
	const ok = parse_arguments(a, argc, ['./checker', ...args]);
	yield ctx.at('if (!parse_arguments(&a, argc, argv))', { ok }, ok ? 'Os mesmos números e as mesmas regras do push_swap (reutiliza o parsing).' : 'Números inválidos.');
	if (!ok) {
		finish(a, b, 'Error\n', 2);
		yield ctx.at(['return (finish(&a, &b, "Error', 1], {});
		return;
	}
	const st = run_ops(a, b, { data: stdinText, pos: 0 });
	yield ctx.at('if (run_ops(&a, &b) == -1)', { 'run_ops': st }, st === -1 ? 'Uma linha inválida.' : 'Todas as operações foram aplicadas.');
	if (st === -1) {
		finish(a, b, 'Error\n', 2);
		yield ctx.at(['return (finish(&a, &b, "Error', 2], {});
		return;
	}
	const good = stack_is_sorted(a) && b.size === 0;
	yield ctx.at('if (stack_is_sorted(&a) && b.size == 0)', { 'sorted(A)': stack_is_sorted(a), 'b.size': b.size },
		good ? 'A ordenada e B vazia.' : 'Não está ordenado ou B não está vazia.');
	if (good) {
		finish(a, b, 'OK\n', 1);
		yield ctx.at('return (finish(&a, &b, "OK', {});
		return;
	}
	finish(a, b, 'KO\n', 1);
	yield ctx.at('return (finish(&a, &b, "KO', {});
};
