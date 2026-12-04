/*
 * traces_sort.js - step by step copies of the sorting functions:
 * common tools, small cases, shapes, Simple (LIS + insertion),
 * Medium (chunk sort) and Complex (3-way quick sort).
 *
 * Each step shows the state AFTER the highlighted line.
 */
'use strict';

function sizes(ps) {
	return { 'a.size': ps.a.size, 'b.size': ps.b.size, 'ops': ps.ops.length };
}

/* "A | B | value" -> the node with this value (in A, else in B). */
function targetFrom(ps, text) {
	const value = parseNumbers(text)[0];
	return findValue(ps.a, value) || findValue(ps.b, value);
}

/* ---------------- sort_utils.c ---------------- */

TRACES.assign_indices = function* (ctx, input) {
	const ps = ctx.psFrom(input, { ranks: false });
	const a = ps.a;
	let current = a.top;
	let scan = null;
	yield ctx.at('current = a->top;', { current }, 'Para cada nó, conta quantos valores são menores: esse número é o rank.');
	for (;;) {
		yield ctx.at('while (current)', { current });
		if (!current)
			break;
		current.index = 0;
		yield ctx.at('current->index = 0;', { current, 'current->index': 0 });
		scan = a.top;
		yield ctx.at('scan = a->top;', { current, scan });
		for (;;) {
			yield ctx.at('while (scan)', { current, scan });
			if (!scan)
				break;
			const less = scan.value < current.value;
			yield ctx.at('if (scan->value < current->value)', { current, scan }, less ? scan.value + ' < ' + current.value + ': mais um menor.' : '');
			if (less) {
				current.index++;
				yield ctx.at('current->index++;', { current, 'current->index': current.index });
			}
			scan = scan.below;
			yield ctx.at('scan = scan->below;', { current, scan });
		}
		current = current.below;
		yield ctx.at('current = current->below;', { current }, 'Rank fixado. Assim -500, 3, 9000 viram 0, 1, 2: os algoritmos só trabalham com 0..n-1.');
	}
};

TRACES.forward_is_cheaper = function* (ctx, input) {
	const [position, size] = parseNumbers(input);
	const r = position < size - position;
	yield ctx.at('return (position < size - position);', { position, size, 'size - position': size - position, resultado: r },
		'Rodar para cima custa position (ra); para baixo custa size - position (rra). ' + (r ? 'Para cima é mais barato.' : 'Para baixo é mais barato (ou igual).'));
};

TRACES.node_position = function* (ctx, input) {
	const [aText, bText, tText] = parts(input, 3);
	const ps = ctx.psFrom(aText + '|' + bText);
	const target = targetFrom(ps, tText);
	const s = ps.a;
	let pos = 0;
	let scan = s.top;
	yield ctx.at('pos = 0;', { target, pos });
	yield ctx.at('scan = s->top;', { target, scan, pos });
	for (;;) {
		const go = scan && scan !== target;
		yield ctx.at('while (scan && scan != target)', { target, scan, pos }, go ? '' : (scan ? 'Encontrado.' : 'Chegou ao fim (NULL).'));
		if (!go)
			break;
		pos++;
		yield ctx.at('pos++;', { target, scan, pos });
		scan = scan.below;
		yield ctx.at('scan = scan->below;', { target, scan, pos });
	}
	yield ctx.at('if (!scan)', { scan }, scan ? '' : 'target não está nesta stack.');
	if (!scan) {
		yield ctx.at('return (-1);', {});
		return;
	}
	yield ctx.at('return (pos);', { pos }, '0 = topo. Compara ponteiros (scan != target), não valores.');
};

TRACES.bring_to_top = function* (ctx, input) {
	const [aText, bText, tText] = parts(input, 3);
	const ps = ctx.psFrom(aText + '|' + bText);
	const target = targetFrom(ps, tText);
	const stack = findValue(ps.a, target ? target.value : NaN) ? 'a' : 'b';
	let s = ps.a;
	let rotName = '?';
	const v = (e) => Object.assign({ target, stack: ctx.raw("'" + stack + "'"), rotate: ctx.raw(rotName) }, e || {});
	yield ctx.at('s = &ps->a;', v(), 'Ponteiro para a stack certa: o mesmo código serve para A e B.');
	yield ctx.at(["if (stack == 'b')", 1], v());
	if (stack === 'b') {
		s = ps.b;
		yield ctx.at('s = &ps->b;', v());
	}
	const pos = node_position(s, target);
	yield ctx.at('pos = node_position(s, target);', v({ pos, 's->size': s.size }));
	yield ctx.at('if (pos < 0)', v({ pos }), pos < 0 ? 'Não está nesta stack: não faz nada.' : '');
	if (pos < 0) {
		yield ctx.at('return ;', v());
		return;
	}
	let rotate = op_rra;
	rotName = 'op_rra';
	yield ctx.at('rotate = op_rra;', v({ pos }), 'rotate é um PONTEIRO PARA FUNÇÃO: guardamos qual operação usar e chamamo-la no ciclo.');
	yield ctx.at(["if (stack == 'b')", 2], v({ pos }));
	if (stack === 'b') {
		rotate = op_rrb;
		rotName = 'op_rrb';
		yield ctx.at('rotate = op_rrb;', v({ pos }));
	}
	const fwd = forward_is_cheaper(pos, s.size);
	yield ctx.at("if (forward_is_cheaper(pos, s->size) && stack == 'a')", v({ pos, 'forward_is_cheaper': fwd }));
	if (fwd && stack === 'a') {
		rotate = op_ra;
		rotName = 'op_ra';
		yield ctx.at('rotate = op_ra;', v({ pos }), 'Para cima é mais curto.');
	}
	else {
		yield ctx.at('else if (forward_is_cheaper(pos, s->size))', v({ pos }));
		if (fwd) {
			rotate = op_rb;
			rotName = 'op_rb';
			yield ctx.at('rotate = op_rb;', v({ pos }));
		}
	}
	for (;;) {
		yield ctx.at('while (s->top != target)', v(), s.top !== target ? '' : 'target chegou ao topo.');
		if (s.top === target)
			break;
		rotate(ps);
		yield ctx.at('rotate(ps);', v(), 'Chama a função guardada em rotate.');
	}
};

/* ---------------- sort_small.c ---------------- */

TRACES.sort_three = function* (ctx, input) {
	const ps = ctx.psFrom(input);
	let largest = ps.a.top;
	let scan = ps.a.top;
	yield ctx.at('largest = ps->a.top;', { largest }, 'Ideia: pôr o maior no fundo e depois, se preciso, trocar os dois de cima.');
	yield ctx.at('scan = ps->a.top;', { largest, scan });
	for (;;) {
		yield ctx.at('while (scan)', { largest, scan });
		if (!scan)
			break;
		const bigger = scan.value > largest.value;
		yield ctx.at('if (scan->value > largest->value)', { largest, scan });
		if (bigger) {
			largest = scan;
			yield ctx.at('largest = scan;', { largest, scan });
		}
		scan = scan.below;
		yield ctx.at('scan = scan->below;', { largest, scan });
	}
	yield ctx.at('if (largest == ps->a.top)', { largest }, largest === ps.a.top ? 'O maior está no topo: ra manda-o para o fundo.' : '');
	if (largest === ps.a.top) {
		op_ra(ps);
		yield ctx.at('op_ra(ps);', { largest });
	}
	else {
		yield ctx.at('else if (largest != ps->a.bottom)', { largest }, largest !== ps.a.bottom ? 'O maior está no meio: rra manda-o para o fundo.' : 'O maior já está no fundo.');
		if (largest !== ps.a.bottom) {
			op_rra(ps);
			yield ctx.at('op_rra(ps);', { largest });
		}
	}
	const swap = ps.a.top.value > ps.a.top.below.value;
	yield ctx.at('if (ps->a.top->value > ps->a.top->below->value)', {}, swap ? 'Os dois de cima estão trocados.' : 'Já está ordenada.');
	if (swap) {
		op_sa(ps);
		yield ctx.at('op_sa(ps);', {}, 'No máximo 2 operações para qualquer ordem de 3 números.');
	}
};

TRACES.sort_small = function* (ctx, input) {
	const ps = ctx.psFrom(input);
	const sorted = stack_is_sorted(ps.a);
	yield ctx.at('if (stack_is_sorted(&ps->a))', sizes(ps), sorted ? 'Já ordenada.' : '');
	if (sorted) {
		yield ctx.at('return ;', sizes(ps));
		return;
	}
	yield ctx.at('if (ps->a.size == 2)', sizes(ps));
	if (ps.a.size === 2) {
		op_sa(ps);
		yield ctx.at('op_sa(ps);', sizes(ps), '2 elementos fora de ordem: uma troca chega.');
		return;
	}
	yield ctx.at('else if (ps->a.size == 3)', sizes(ps));
	if (ps.a.size === 3) {
		sort_three(ps);
		yield ctx.at('sort_three(ps);', sizes(ps));
	}
};

TRACES.find_min = function* (ctx, input) {
	const ps = ctx.psFrom(input);
	let smallest = ps.a.top;
	let scan = ps.a.top;
	yield ctx.at('smallest = a->top;', { smallest });
	yield ctx.at('scan = a->top;', { smallest, scan });
	for (;;) {
		yield ctx.at('while (scan)', { smallest, scan });
		if (!scan)
			break;
		yield ctx.at('if (scan->value < smallest->value)', { smallest, scan });
		if (scan.value < smallest.value) {
			smallest = scan;
			yield ctx.at('smallest = scan;', { smallest, scan });
		}
		scan = scan.below;
		yield ctx.at('scan = scan->below;', { smallest, scan });
	}
	yield ctx.at('return (smallest);', { smallest }, 'Devolve o NÓ (ponteiro), não o valor: bring_to_top precisa do nó.');
};

TRACES.sort_five = function* (ctx, input) {
	const ps = ctx.psFrom(input);
	for (;;) {
		const go = ps.a.size > 3 && !stack_is_sorted(ps.a);
		yield ctx.at('while (ps->a.size > 3 && !stack_is_sorted(&ps->a))', sizes(ps),
			go ? 'Mais de 3 e desordenada: tira o mínimo.' : 'Restam 3 (ou A já está ordenada).');
		if (!go)
			break;
		const min = find_min(ps.a);
		bring_to_top(ps, min, 'a');
		yield ctx.at("bring_to_top(ps, find_min(&ps->a), 'a');", Object.assign({ 'mínimo': ctx.raw(String(min.value)) }, sizes(ps)), 'O mínimo vem ao topo pelo caminho mais curto.');
		op_pb(ps);
		yield ctx.at('op_pb(ps);', sizes(ps), 'E vai para B.');
	}
	sort_small(ps);
	yield ctx.at('sort_small(ps);', sizes(ps), 'Ordena os 3 (ou menos) que sobram.');
	for (;;) {
		yield ctx.at('while (ps->b.size)', sizes(ps));
		if (!ps.b.size)
			break;
		op_pa(ps);
		yield ctx.at('op_pa(ps);', sizes(ps), 'Os mínimos voltam: B tem o mais pequeno por baixo, por isso a ordem fica certa.');
	}
};

/* ---------------- shapes.c ---------------- */

TRACES.rotation_start = function* (ctx, input) {
	const ps = ctx.psFrom(input);
	const a = ps.a;
	let start = null;
	let scan = a.top;
	yield ctx.at('start = NULL;', { start }, 'Procura uma lista ordenada que foi "rodada": só pode ter UMA descida.');
	yield ctx.at('scan = a->top;', { start, scan });
	for (;;) {
		yield ctx.at('while (scan->below)', { start, scan });
		if (!scan.below)
			break;
		const down = scan.value > scan.below.value;
		yield ctx.at('if (scan->value > scan->below->value)', { start, scan }, down ? 'Descida: ' + scan.value + ' > ' + scan.below.value + '.' : '');
		if (down) {
			yield ctx.at('if (start)', { start }, start ? 'Já havia uma descida: não é uma lista rodada.' : '');
			if (start) {
				yield ctx.at(['return (NULL);', 1], {});
				return;
			}
			start = scan.below;
			yield ctx.at('start = scan->below;', { start, scan }, 'A ordem recomeça aqui (é o mínimo).');
		}
		scan = scan.below;
		yield ctx.at('scan = scan->below;', { start, scan });
	}
	const bad = start && a.bottom.value > a.top.value;
	yield ctx.at('if (start && a->bottom->value > a->top->value)', { start }, bad ? 'O fundo é maior do que o topo: não fecha o círculo.' : '');
	if (bad) {
		yield ctx.at(['return (NULL);', 2], {});
		return;
	}
	yield ctx.at('return (start);', { start }, start ? 'É uma lista rodada: basta trazer start ao topo.' : 'Sem descidas (já ordenada) → NULL.');
};

TRACES.is_reversed = function* (ctx, input) {
	const ps = ctx.psFrom(input);
	let scan = ps.a.top;
	yield ctx.at('scan = a->top;', { scan });
	for (;;) {
		yield ctx.at('while (scan->below)', { scan });
		if (!scan.below)
			break;
		const up = scan.value < scan.below.value;
		yield ctx.at('if (scan->value < scan->below->value)', { scan }, up ? 'Subida: não é decrescente.' : '');
		if (up) {
			yield ctx.at('return (0);', {});
			return;
		}
		scan = scan.below;
		yield ctx.at('scan = scan->below;', { scan });
	}
	yield ctx.at('return (1);', {}, 'Do maior (topo) para o menor (fundo).');
};

TRACES.sort_reversed = function* (ctx, input) {
	const ps = ctx.psFrom(input);
	for (;;) {
		yield ctx.at('while (ps->a.size)', sizes(ps));
		if (!ps.a.size)
			break;
		op_rra(ps);
		yield ctx.at('op_rra(ps);', sizes(ps), 'O menor de A está no fundo: rra trá-lo ao topo.');
		op_pb(ps);
		yield ctx.at('op_pb(ps);', sizes(ps), 'E vai para B. B fica com o maior no topo.');
	}
	for (;;) {
		yield ctx.at('while (ps->b.size)', sizes(ps));
		if (!ps.b.size)
			break;
		op_pa(ps);
		yield ctx.at('op_pa(ps);', sizes(ps), 'pa devolve do maior para o menor: A fica ordenada. Total ~3n.');
	}
};

TRACES.sort_shape = function* (ctx, input) {
	const ps = ctx.psFrom(input);
	const start = rotation_start(ps.a);
	yield ctx.at('start = rotation_start(&ps->a);', { start });
	yield ctx.at('if (start)', { start });
	if (start) {
		bring_to_top(ps, start, 'a');
		yield ctx.at("bring_to_top(ps, start, 'a');", sizes(ps), 'Só rotações, pelo lado mais curto: no máximo n/2 operações.');
		yield ctx.at(['return (1);', 1], {});
		return;
	}
	const rev = is_reversed(ps.a);
	yield ctx.at('if (is_reversed(&ps->a))', { rev });
	if (rev) {
		sort_reversed(ps);
		yield ctx.at('sort_reversed(ps);', sizes(ps));
		yield ctx.at(['return (1);', 2], {});
		return;
	}
	yield ctx.at('return (0);', {}, 'Não é forma fácil: o sort_stack escolhe o regime normal.');
};

/* ---------------- lis.c ---------------- */

function lisView(rank, len, prev, ptr, hl) {
	return { arrays: [{ name: 'rank[]', data: rank.slice(), ptr: ptr || {}, hl: hl || {} },
		{ name: 'len[]', data: len.map(x => (x === undefined ? '?' : x)), ptr: ptr || {}, hl: hl || {} },
		{ name: 'prev[]', data: prev.map(x => (x === undefined ? '?' : x)), ptr: ptr || {}, hl: hl || {} }] };
}

TRACES.lis_lengths = function* (ctx, input) {
	const rank = parseNumbers(input);
	const n = rank.length;
	const len = new Array(n);
	const prev = new Array(n);
	let i = -1;
	let j;
	yield ctx.at('i = -1;', { n }, 'len[i] = tamanho da maior subsequência crescente que ACABA em i.', lisView(rank, len, prev));
	for (;;) {
		++i;
		yield ctx.at('while (++i < n)', { i }, i < n ? '' : 'Tabela completa.', lisView(rank, len, prev, { i }));
		if (i >= n)
			break;
		len[i] = 1;
		yield ctx.at('len[i] = 1;', { i }, 'No mínimo, i sozinho é uma subsequência de tamanho 1.', lisView(rank, len, prev, { i }));
		prev[i] = -1;
		yield ctx.at('prev[i] = -1;', { i }, '-1 = não há anterior.', lisView(rank, len, prev, { i }));
		j = -1;
		yield ctx.at('j = -1;', { i }, '', lisView(rank, len, prev, { i }));
		for (;;) {
			++j;
			yield ctx.at('while (++j < i)', { i, j }, j < i ? 'Tenta pôr i depois de j.' : '', lisView(rank, len, prev, { i, j }));
			if (j >= i)
				break;
			const better = rank[j] < rank[i] && len[j] + 1 > len[i];
			yield ctx.at('if (rank[j] < rank[i] && len[j] + 1 > len[i])', { i, j, 'rank[j]': rank[j], 'rank[i]': rank[i], 'len[j] + 1': len[j] + 1, 'len[i]': len[i] },
				better ? 'rank[j] < rank[i] e dá uma lista maior: melhora!' : (rank[j] < rank[i] ? 'Cresce, mas não melhora.' : 'rank[j] > rank[i]: não pode vir antes.'),
				lisView(rank, len, prev, { i, j }));
			if (better) {
				len[i] = len[j] + 1;
				yield ctx.at('len[i] = len[j] + 1;', { i, j }, '', lisView(rank, len, prev, { i, j }));
				prev[i] = j;
				yield ctx.at('prev[i] = j;', { i, j }, 'Guarda de onde veio, para reconstruir a lista depois.', lisView(rank, len, prev, { i, j }));
			}
		}
	}
};

TRACES.copy_ranks = function* (ctx, input) {
	const ps = ctx.psFrom(input);
	const rank = new Array(ps.a.size).fill('?');
	let i = 0;
	let node = ps.a.top;
	const view = () => ({ arrays: [{ name: 'rank[]', data: rank.slice(), ptr: { i } }] });
	yield ctx.at('i = 0;', { i }, '', view());
	yield ctx.at('node = a->top;', { node }, '', view());
	for (;;) {
		yield ctx.at('while (node)', { node }, '', view());
		if (!node)
			break;
		rank[i++] = node.index;
		yield ctx.at('rank[i++] = node->index;', { node, i }, 'Um array é mais rápido de percorrer do que a lista ligada.', view());
		node = node.below;
		yield ctx.at('node = node->below;', { node }, '', view());
	}
};

TRACES.mark_nodes = function* (ctx, input) {
	const ps = ctx.psFrom(input);
	const n = ps.a.size;
	const rank = [];
	copy_ranks(ps.a, rank);
	const len = new Array(n);
	const prev = new Array(n);
	lis_lengths(rank, len, prev, n);
	let last = 0;
	for (let k = 0; k < n; k++)
		if (len[k] > len[last])
			last = k;
	const view = (p) => lisView(rank, len, prev, p);
	for (;;) {
		yield ctx.at('while (last != -1)', { last }, last !== -1 ? 'Segue a cadeia prev[] de trás para a frente.' : 'Chegou ao início da subsequência.', view({ last }));
		if (last === -1)
			break;
		len[last] = 0;
		yield ctx.at('len[last] = 0;', { last }, 'Marca esta posição com 0 (reutiliza o array len, sem malloc extra).', view({ last }));
		last = prev[last];
		yield ctx.at('last = prev[last];', { last }, '', view({ last }));
	}
	let i = 0;
	let node = ps.a.top;
	yield ctx.at('i = 0;', { i }, '', view({ i }));
	yield ctx.at('node = a->top;', { node }, '', view({ i }));
	for (;;) {
		yield ctx.at('while (node)', { node }, '', view({ i }));
		if (!node)
			break;
		node.keep = (len[i++] === 0) ? 1 : 0;
		yield ctx.at('node->keep = (len[i++] == 0);', { node, 'node->keep': node.keep }, node.keep ? 'Faz parte da LIS: fica em A (★).' : 'Não faz parte: vai para B.', view({ i }));
		node = node.below;
		yield ctx.at('node = node->below;', { node }, '', view({ i }));
	}
};

TRACES.mark_lis = function* (ctx, input) {
	const ps = ctx.psFrom(input);
	const n = ps.a.size;
	const rank = new Array(n).fill('?');
	const len = new Array(n);
	const prev = new Array(n);
	const view = (p) => lisView(rank, len, prev, p);
	yield ctx.at('n = ps->a.size;', { n }, '', view());
	yield ctx.at('buf = malloc(sizeof(int) * 3 * n);', { n }, 'UM malloc para 3 arrays: rank = buf, len = buf + n, prev = buf + 2n. Um só free no fim.', view());
	yield ctx.at('if (!buf)', {}, 'Sem memória: exit_error.', view());
	copy_ranks(ps.a, rank);
	yield ctx.at('copy_ranks(&ps->a, buf);', {}, '', view());
	lis_lengths(rank, len, prev, n);
	yield ctx.at('lis_lengths(buf, buf + n, buf + 2 * n, n);', {}, 'Aritmética de ponteiros: buf + n é o início do segundo array.', view());
	let last = 0;
	yield ctx.at('last = 0;', { last }, '', view({ last }));
	let i = -1;
	yield ctx.at('i = -1;', { last }, '', view({ last }));
	for (;;) {
		++i;
		yield ctx.at('while (++i < n)', { i, last }, '', view({ i, last }));
		if (i >= n)
			break;
		yield ctx.at('if (buf[n + i] > buf[n + last])', { i, last, 'len[i]': len[i], 'len[last]': len[last] }, 'buf[n + i] é len[i].', view({ i, last }));
		if (len[i] > len[last]) {
			last = i;
			yield ctx.at('last = i;', { last }, 'Onde acaba a maior subsequência até agora.', view({ i, last }));
		}
	}
	const best = len[last];
	yield ctx.at('best = buf[n + last];', { best, last }, 'Tamanho da LIS: estes elementos nunca saem de A.', view({ last }));
	mark_nodes(ps.a, len, prev, last);
	yield ctx.at('mark_nodes(&ps->a, buf + n, buf + 2 * n, last);', { best }, 'Os nós da LIS ficam com keep = 1 (★).', view());
	yield ctx.at('free(buf);', { best }, '', view());
	yield ctx.at('return (best);', { best }, 'O(n²) comparações, ZERO operações nas stacks.', view());
};

/* ---------------- insert_cost.c ---------------- */

TRACES.rotation = function* (ctx, input) {
	const [pos, size] = parseNumbers(input);
	const up = pos <= Math.floor(size / 2);
	yield ctx.at('if (pos <= size / 2)', { pos, size, 'size / 2': Math.floor(size / 2) }, up ? 'Na metade de cima: rodar para cima.' : 'Na metade de baixo: rodar para baixo.');
	if (up) {
		yield ctx.at('return (pos);', { resultado: pos }, 'Positivo = ' + pos + ' × ra/rb.');
		return;
	}
	yield ctx.at('return (pos - size);', { resultado: pos - size }, 'Negativo = ' + (size - pos) + ' × rra/rrb. O sinal guarda a direção!');
};

TRACES.insert_target = function* (ctx, input) {
	const ps = ctx.psFrom(input);
	const a = ps.a;
	const rank = ps.b.top ? ps.b.top.index : 0;
	let best = null;
	let smallest = a.top;
	let scan = a.top;
	const v = () => ({ rank, scan, best, smallest });
	yield ctx.at('best = NULL;', v(), 'Procura em A o menor rank MAIOR do que rank (o topo de B): é quem tem de estar no topo de A antes do pa.');
	yield ctx.at('smallest = a->top;', v());
	yield ctx.at('scan = a->top;', v());
	for (;;) {
		yield ctx.at('while (scan)', v());
		if (!scan)
			break;
		const cand = scan.index > rank && (!best || scan.index < best.index);
		yield ctx.at('if (scan->index > rank && (!best || scan->index < best->index))', v(), cand ? 'Candidato melhor.' : '');
		if (cand) {
			best = scan;
			yield ctx.at('best = scan;', v());
		}
		yield ctx.at('if (scan->index < smallest->index)', v());
		if (scan.index < smallest.index) {
			smallest = scan;
			yield ctx.at('smallest = scan;', v());
		}
		scan = scan.below;
		yield ctx.at('scan = scan->below;', v());
	}
	yield ctx.at('if (!best)', v(), best ? '' : 'rank é maior do que todos: vai para depois do maior, ou seja, antes do menor.');
	if (!best) {
		yield ctx.at('return (smallest);', v(), 'A está ordenada "em círculo": o menor vem logo a seguir ao maior.');
		return;
	}
	yield ctx.at('return (best);', v());
};

TRACES.total_cost = function* (ctx, input) {
	let [rot_a, rot_b] = parseNumbers(input);
	yield ctx.at('if (rot_a < 0)', { rot_a, rot_b });
	if (rot_a < 0) {
		rot_a = -rot_a;
		yield ctx.at('rot_a = -rot_a;', { rot_a, rot_b }, 'Valor absoluto: rra também custa 1 operação.');
	}
	yield ctx.at('if (rot_b < 0)', { rot_a, rot_b });
	if (rot_b < 0) {
		rot_b = -rot_b;
		yield ctx.at('rot_b = -rot_b;', { rot_a, rot_b });
	}
	yield ctx.at('return (rot_a + rot_b);', { resultado: rot_a + rot_b }, 'Estimativa simples (não desconta o rr/rrr): fácil de explicar e já dá muito bons resultados.');
};

TRACES.cheapest_insert = function* (ctx, input) {
	const ps = ctx.psFrom(input);
	let best = -1;
	let pos = 0;
	let scan = ps.b.top;
	const rot = { a: '?', b: '?' };
	const rows = [];
	const view = () => ({ table: { head: ['nó de B', 'pos', 'rot_a', 'rot_b', 'custo'], rows: rows.map(r => r.slice()), hl: rows.length - 1 } });
	const v = (e) => Object.assign({ best, pos, scan, '*rot_a': rot.a, '*rot_b': rot.b }, e || {});
	yield ctx.at('best = -1;', v(), 'Testa TODOS os nós de B e guarda o mais barato de inserir.', view());
	yield ctx.at('pos = 0;', v(), '', view());
	yield ctx.at('scan = ps->b.top;', v(), '', view());
	for (;;) {
		yield ctx.at('while (scan)', v(), '', view());
		if (!scan)
			break;
		const target = insert_target(ps.a, scan.index);
		yield ctx.at('target = insert_target(&ps->a, scan->index);', v({ target }), 'target tem de estar no topo de A quando fizermos pa.', view());
		const ca = rotation(node_position(ps.a, target), ps.a.size);
		yield ctx.at('ca = rotation(node_position(&ps->a, target), ps->a.size);', v({ target, ca }), 'Rotações em A (com sinal).', view());
		const rb = rotation(pos, ps.b.size);
		const cost = total_cost(ca, rb);
		rows.push([String(scan.value), String(pos), String(ca), String(rb), String(cost)]);
		const better = best < 0 || cost < best;
		yield ctx.at('if (best < 0 || total_cost(ca, rotation(pos, ps->b.size)) < best)', v({ ca, 'rot em B': rb, custo: cost }),
			better ? 'Mais barato do que o melhor até agora.' : 'Não é melhor.', view());
		if (better) {
			best = cost;
			yield ctx.at('best = total_cost(ca, rotation(pos, ps->b.size));', v(), '', view());
			rot.a = ca;
			yield ctx.at('*rot_a = ca;', v(), 'Escreve no int do chamador (ponteiro).', view());
			rot.b = rb;
			yield ctx.at('*rot_b = rotation(pos, ps->b.size);', v(), '', view());
		}
		scan = scan.below;
		yield ctx.at('scan = scan->below;', v(), '', view());
		pos++;
		yield ctx.at('pos++;', v(), '', view());
	}
};

/* ---------------- insert_sort.c ---------------- */

TRACES.rotate_stack = function* (ctx, input) {
	const [aText, bText, cmd] = parts(input, 3);
	const ps = ctx.psFrom(aText + '|' + bText);
	const words = cmd.split(/\s+/);
	const stack = words[0] === 'b' ? 'b' : 'a';
	let times = Number(words[1] || 0);
	const v = () => ({ stack: ctx.raw("'" + stack + "'"), times });
	for (;;) {
		yield ctx.at('while (times > 0)', v());
		if (times <= 0)
			break;
		yield ctx.at(["if (stack == 'a')", 1], v());
		if (stack === 'a') {
			op_ra(ps);
			yield ctx.at('op_ra(ps);', v());
		}
		else {
			op_rb(ps);
			yield ctx.at('op_rb(ps);', v());
		}
		times--;
		yield ctx.at('times--;', v());
	}
	for (;;) {
		yield ctx.at('while (times < 0)', v(), times < 0 ? 'Negativo: rodar para baixo.' : '');
		if (times >= 0)
			break;
		yield ctx.at(["if (stack == 'a')", 2], v());
		if (stack === 'a') {
			op_rra(ps);
			yield ctx.at('op_rra(ps);', v());
		}
		else {
			op_rrb(ps);
			yield ctx.at('op_rrb(ps);', v());
		}
		times++;
		yield ctx.at('times++;', v());
	}
};

TRACES.insert_one = function* (ctx, input) {
	const [aText, bText, rText] = parts(input, 3);
	const ps = ctx.psFrom(aText + '|' + bText);
	let [rot_a, rot_b] = parseNumbers(rText);
	rot_a = rot_a || 0;
	rot_b = rot_b || 0;
	const v = () => Object.assign({ rot_a, rot_b }, sizes(ps));
	for (;;) {
		const go = rot_a > 0 && rot_b > 0;
		yield ctx.at('while (rot_a > 0 && rot_b > 0)', v(), go ? 'As duas sobem: rr faz as duas com UMA operação.' : '');
		if (!go)
			break;
		op_rr(ps);
		yield ctx.at('op_rr(ps);', v());
		rot_a--;
		yield ctx.at('rot_a--;', v());
		rot_b--;
		yield ctx.at('rot_b--;', v());
	}
	for (;;) {
		const go = rot_a < 0 && rot_b < 0;
		yield ctx.at('while (rot_a < 0 && rot_b < 0)', v(), go ? 'As duas descem: rrr.' : '');
		if (!go)
			break;
		op_rrr(ps);
		yield ctx.at('op_rrr(ps);', v());
		rot_a++;
		yield ctx.at('rot_a++;', v());
		rot_b++;
		yield ctx.at('rot_b++;', v());
	}
	rotate_stack(ps, 'a', rot_a);
	yield ctx.at("rotate_stack(ps, 'a', rot_a);", v(), 'O que sobra em A.');
	rotate_stack(ps, 'b', rot_b);
	yield ctx.at("rotate_stack(ps, 'b', rot_b);", v(), 'O que sobra em B.');
	op_pa(ps);
	yield ctx.at('op_pa(ps);', v(), 'O nó entra em A no sítio certo.');
};

TRACES.find_smallest = function* (ctx, input) {
	const ps = ctx.psFrom(input);
	let smallest = ps.a.top;
	let scan = ps.a.top;
	yield ctx.at('smallest = a->top;', { smallest }, 'Igual a find_min, mas compara ranks (index).');
	yield ctx.at('scan = a->top;', { smallest, scan });
	for (;;) {
		yield ctx.at('while (scan)', { smallest, scan });
		if (!scan)
			break;
		yield ctx.at('if (scan->index < smallest->index)', { smallest, scan });
		if (scan.index < smallest.index) {
			smallest = scan;
			yield ctx.at('smallest = scan;', { smallest, scan });
		}
		scan = scan.below;
		yield ctx.at('scan = scan->below;', { smallest, scan });
	}
	yield ctx.at('return (smallest);', { smallest });
};

TRACES.push_unkept = function* (ctx, input) {
	const ps = ctx.psFrom(input);
	let to_push = ps.a.size - mark_lis(ps);
	const v = () => Object.assign({ to_push }, sizes(ps));
	yield ctx.at('push_unkept(t_ps', v(), 'Entrada: mark_lis já marcou com ★ os nós que ficam. to_push = n - tamanho da LIS.');
	for (;;) {
		yield ctx.at('while (to_push > 0)', v(), to_push > 0 ? '' : 'Todos os não marcados já estão em B. Pára cedo (não dá a volta inteira).');
		if (to_push <= 0)
			break;
		const keep = ps.a.top.keep;
		yield ctx.at('if (ps->a.top->keep)', Object.assign(v(), { 'a.top': ps.a.top }), keep ? '★: fica em A.' : 'Não marcado: vai para B.');
		if (keep) {
			op_ra(ps);
			yield ctx.at('op_ra(ps);', v());
		}
		else {
			op_pb(ps);
			yield ctx.at('op_pb(ps);', v());
			to_push--;
			yield ctx.at('to_push--;', v());
		}
	}
};

TRACES.simple_sort = function* (ctx, input) {
	const ps = ctx.psFrom(input, { ranks: false });
	yield ctx.at('if (ps->a.size <= 5)', sizes(ps), ps.a.size <= 5 ? 'Poucos números: usa o caso pequeno.' : 'Mais de 5 números: insertion sort com LIS.');
	if (ps.a.size <= 5) {
		sort_five(ps);
		yield ctx.at('sort_five(ps);', sizes(ps), 'Com 5 ou menos, a extração do mínimo é melhor.');
		yield ctx.at('return ;', sizes(ps));
		return;
	}
	assign_indices(ps.a);
	yield ctx.at('assign_indices(&ps->a);', sizes(ps), 'Ranks 0..n-1 (o r pequeno em cada caixa).');
	const keep = mark_lis(ps);
	const to_push = ps.a.size - keep;
	yield ctx.at('push_unkept(ps, ps->a.size - mark_lis(ps));', Object.assign({ 'LIS': keep, to_push }, sizes(ps)),
		'Primeiro corre mark_lis (★ = fica em A). A seguir vamos empurrar os outros.');
	push_unkept(ps, to_push);
	yield ctx.at('push_unkept(ps, ps->a.size - mark_lis(ps));', sizes(ps), 'Agora A tem só a LIS: está ordenada "em círculo".');
	const rot = { a: 0, b: 0 };
	for (;;) {
		yield ctx.at('while (ps->b.size)', sizes(ps));
		if (!ps.b.size)
			break;
		cheapest_insert(ps, rot);
		yield ctx.at('cheapest_insert(ps, &rot_a, &rot_b);', Object.assign({ rot_a: rot.a, rot_b: rot.b }, sizes(ps)), 'O nó de B mais barato de inserir.');
		insert_one(ps, rot.a, rot.b);
		yield ctx.at('insert_one(ps, rot_a, rot_b);', sizes(ps), 'Rodou (com rr/rrr quando dá) e fez pa.');
	}
	bring_to_top(ps, find_smallest(ps.a), 'a');
	yield ctx.at("bring_to_top(ps, find_smallest(&ps->a), 'a');", sizes(ps), 'Último passo: o menor ao topo. Ordenado!');
};

/* ---------------- chunk_sort.c ---------------- */

TRACES.window_width = function* (ctx, input) {
	const size = parseNumbers(input)[0] || 0;
	let root = 1;
	yield ctx.at('root = 1;', { size, root }, 'Raiz quadrada inteira sem math.h (não é permitida).');
	for (;;) {
		yield ctx.at('while ((long long)root * root < size)', { size, root, 'root*root': root * root });
		if (root * root >= size)
			break;
		root++;
		yield ctx.at('root++;', { size, root });
	}
	yield ctx.at('return (root + root / 2);', { root, resultado: root + Math.floor(root / 2) }, '≈ 1.5 × √n. O 1.5 foi escolhido medindo com 100 e 500 números.');
};

function chunkColors(ps, pushed, width) {
	const color = {};
	for (const s of [ps.a, ps.b])
		for (let n = s.top; n; n = n.below)
			color[n.id] = n.index <= pushed ? 'small' : (n.index <= pushed + width ? 'mid' : 'big');
	return color;
}

TRACES.push_window = function* (ctx, input) {
	const [aText, wText] = parts(input, 2);
	const ps = ctx.psFrom(aText);
	const width = Number(wText) || window_width(ps.a.size);
	let pushed = 0;
	const v = () => Object.assign({ pushed, width, 'janela': ctx.raw('ranks ≤ ' + pushed + ' | ≤ ' + (pushed + width)) }, sizes(ps));
	const ex = () => ({ color: chunkColors(ps, pushed, width), legend: { small: 'rank ≤ pushed (vai para o fundo de B)', mid: 'na janela', big: 'ainda cedo (ra)' } });
	yield ctx.at('pushed = 0;', v(), 'Janela deslizante: cada pb faz a janela andar uma casa.', ex());
	for (;;) {
		yield ctx.at('while (ps->a.size)', v(), '', ex());
		if (!ps.a.size)
			break;
		const r = ps.a.top.index;
		yield ctx.at('if (ps->a.top->index <= pushed)', Object.assign(v(), { 'a.top->index': r }), r <= pushed ? 'Pequeno: pb + rb (vai para o fundo de B).' : '', ex());
		if (r <= pushed) {
			op_pb(ps);
			yield ctx.at(['op_pb(ps);', 1], v(), '', ex());
			op_rb(ps);
			yield ctx.at('op_rb(ps);', v(), 'Os pequenos ficam no fundo de B, os da janela no topo: B fica quase ordenada.', ex());
			pushed++;
			yield ctx.at(['pushed++;', 1], v(), '', ex());
			continue;
		}
		yield ctx.at('else if (ps->a.top->index <= pushed + width)', Object.assign(v(), { 'a.top->index': r }), r <= pushed + width ? 'Dentro da janela: pb.' : 'Grande demais por agora: ra.', ex());
		if (r <= pushed + width) {
			op_pb(ps);
			yield ctx.at(['op_pb(ps);', 2], v(), '', ex());
			pushed++;
			yield ctx.at(['pushed++;', 2], v(), '', ex());
		}
		else {
			op_ra(ps);
			yield ctx.at('op_ra(ps);', v(), '', ex());
		}
	}
};

TRACES.chunk_sort = function* (ctx, input) {
	const ps = ctx.psFrom(input, { ranks: false });
	yield ctx.at('if (ps->a.size <= 3)', sizes(ps));
	if (ps.a.size <= 3) {
		sort_small(ps);
		yield ctx.at('sort_small(ps);', sizes(ps));
		yield ctx.at('return ;', sizes(ps));
		return;
	}
	assign_indices(ps.a);
	yield ctx.at('assign_indices(&ps->a);', sizes(ps));
	const w = window_width(ps.a.size);
	push_window(ps, w);
	yield ctx.at('push_window(ps, window_width(ps->a.size));', Object.assign({ width: w }, sizes(ps)), 'Fase 1: tudo em B, quase ordenado (maiores perto do topo).');
	for (;;) {
		yield ctx.at('while (ps->b.size)', sizes(ps));
		if (!ps.b.size)
			break;
		pull_max(ps);
		yield ctx.at('pull_max(ps);', sizes(ps), 'Fase 2: o maior de B volta para A. A cresce ordenada de baixo para cima.');
	}
};

/* ---------------- chunk_pull.c ---------------- */

TRACES.find_rank = function* (ctx, input) {
	const [aText, bText, rText] = parts(input, 3);
	const ps = ctx.psFrom(aText + '|' + bText);
	const rank = parseNumbers(rText)[0];
	let scan = ps.b.top;
	yield ctx.at('scan = b->top;', { rank, scan });
	for (;;) {
		const go = scan && scan.index !== rank;
		yield ctx.at('while (scan && scan->index != rank)', { rank, scan }, go ? '' : (scan ? 'Encontrado.' : 'Não existe em B.'));
		if (!go)
			break;
		scan = scan.below;
		yield ctx.at('scan = scan->below;', { rank, scan });
	}
	yield ctx.at('return (scan);', { scan });
};

TRACES.cost_of = function* (ctx, input) {
	const [aText, bText, tText] = parts(input, 3);
	const ps = ctx.psFrom(aText + '|' + bText);
	const target = findValue(ps.b, parseNumbers(tText)[0]) || ps.b.top;
	let pos = 0;
	let scan = ps.b.top;
	yield ctx.at('pos = 0;', { target, pos });
	yield ctx.at('scan = b->top;', { target, scan });
	for (;;) {
		yield ctx.at('while (scan != target)', { target, scan, pos });
		if (scan === target)
			break;
		scan = scan.below;
		yield ctx.at('scan = scan->below;', { target, scan, pos });
		pos++;
		yield ctx.at('pos++;', { pos });
	}
	const fwd = forward_is_cheaper(pos, ps.b.size);
	yield ctx.at('if (forward_is_cheaper(pos, b->size))', { pos, 'b->size': ps.b.size, fwd });
	if (fwd) {
		yield ctx.at('return (pos);', { resultado: pos }, pos + ' × rb.');
		return;
	}
	yield ctx.at('return (b->size - pos);', { resultado: ps.b.size - pos }, (ps.b.size - pos) + ' × rrb.');
};

TRACES.pull_max = function* (ctx, input) {
	const ps = ctx.psFrom(input);
	let big = null;
	let second = null;
	yield ctx.at('if (!ps->b.size)', sizes(ps));
	if (!ps.b.size) {
		yield ctx.at(['return ;', 1], {});
		return;
	}
	let top_rank = ps.a.size + ps.b.size - 1;
	const v = () => Object.assign({ top_rank, big, second }, sizes(ps));
	yield ctx.at('top_rank = ps->a.size + ps->b.size - 1;', v(), 'O maior rank possível (n - 1).');
	const fix = ps.a.size && ps.a.top.index <= top_rank;
	yield ctx.at('if (ps->a.size && ps->a.top->index <= top_rank)', v(), fix ? 'A já tem os maiores: queremos o que vem logo abaixo do topo de A.' : '');
	if (fix) {
		top_rank = ps.a.top.index - 1;
		yield ctx.at('top_rank = ps->a.top->index - 1;', v());
	}
	big = find_rank(ps.b, top_rank);
	yield ctx.at('big = find_rank(&ps->b, top_rank);', v(), 'O próximo que A precisa.');
	second = find_rank(ps.b, top_rank - 1);
	yield ctx.at('second = find_rank(&ps->b, top_rank - 1);', v(), 'E o seguinte.');
	const cs = big && second ? cost_of(ps.b, second) : null;
	const cb = big ? cost_of(ps.b, big) : null;
	const trick = big && second && cs + 1 < cb;
	yield ctx.at('if (big && second', Object.assign(v(), { 'cost_of(second)': cs, 'cost_of(big)': cb }), '');
	yield ctx.at('&& cost_of(&ps->b, second) + 1 < cost_of(&ps->b, big))', Object.assign(v(), { 'cost_of(second)': cs, 'cost_of(big)': cb }),
		trick ? 'O segundo está muito mais perto: vale a pena trazê-lo primeiro e corrigir com sa (+1 operação).' : 'Caminho normal: só o maior.');
	if (trick) {
		bring_to_top(ps, second, 'b');
		yield ctx.at("bring_to_top(ps, second, 'b');", v());
		op_pa(ps);
		yield ctx.at(['op_pa(ps);', 1], v());
		bring_to_top(ps, big, 'b');
		yield ctx.at(["bring_to_top(ps, big, 'b');", 1], v(), 'Pelo caminho, B já rodou um bocado: o maior ficou mais perto.');
		op_pa(ps);
		yield ctx.at(['op_pa(ps);', 2], v());
		op_sa(ps);
		yield ctx.at('op_sa(ps);', v(), 'Os dois estavam trocados no topo de A: sa corrige.');
		yield ctx.at(['return ;', 2], v());
		return;
	}
	bring_to_top(ps, big, 'b');
	yield ctx.at(["bring_to_top(ps, big, 'b');", 2], v());
	op_pa(ps);
	yield ctx.at(['op_pa(ps);', 3], v());
};

/* ---------------- quick_move.c ---------------- */

TRACES.node_at = function* (ctx, input) {
	const [aText, bText, locText] = parts(input, 3);
	const ps = ctx.psFrom(aText + '|' + bText);
	const loc = locFromText(locText);
	const v = { loc: ctx.raw(LOC_NAMES[loc]) };
	const list = [['if (loc == TOP_A)', 'return (ps->a.top);', LOC.TOP_A, ps.a.top], ['if (loc == BOTTOM_A)', 'return (ps->a.bottom);', LOC.BOTTOM_A, ps.a.bottom],
		['if (loc == TOP_B)', 'return (ps->b.top);', LOC.TOP_B, ps.b.top]];
	for (const [cond, ret, l, n] of list) {
		yield ctx.at(cond, v);
		if (loc === l) {
			yield ctx.at(ret, Object.assign({ resultado: n }, v), 'O quick sort só olha para os 4 extremos: topo/fundo de A/B.');
			return;
		}
	}
	yield ctx.at('return (ps->b.bottom);', Object.assign({ resultado: ps.b.bottom }, v));
};

TRACES.move_node = function* (ctx, input) {
	const [aText, bText, mText] = parts(input, 3);
	const ps = ctx.psFrom(aText + '|' + bText);
	const [fromText, toText] = mText.split(/\s+/);
	const from = locFromText(fromText);
	const to = locFromText(toText || 'TOP_B');
	const from_a = from === LOC.TOP_A || from === LOC.BOTTOM_A;
	const to_a = to === LOC.TOP_A || to === LOC.BOTTOM_A;
	const v = () => Object.assign({ from: ctx.raw(LOC_NAMES[from]), to: ctx.raw(LOC_NAMES[to]) }, sizes(ps));
	yield ctx.at('from_a = (from == TOP_A || from == BOTTOM_A);', Object.assign(v(), { from_a }));
	yield ctx.at('to_a = (to == TOP_A || to == BOTTOM_A);', Object.assign(v(), { to_a }), 'Passo 1: se está num fundo, sobe ao topo da sua stack.');
	yield ctx.at('if (from == BOTTOM_A)', v());
	if (from === LOC.BOTTOM_A) {
		op_rra(ps);
		yield ctx.at('op_rra(ps);', v());
	}
	else {
		yield ctx.at('else if (from == BOTTOM_B)', v());
		if (from === LOC.BOTTOM_B) {
			op_rrb(ps);
			yield ctx.at('op_rrb(ps);', v());
		}
	}
	yield ctx.at('if (from_a && !to_a)', v(), 'Passo 2: se muda de stack, push.');
	if (from_a && !to_a) {
		op_pb(ps);
		yield ctx.at('op_pb(ps);', v());
	}
	else {
		yield ctx.at('else if (!from_a && to_a)', v());
		if (!from_a && to_a) {
			op_pa(ps);
			yield ctx.at('op_pa(ps);', v());
		}
	}
	yield ctx.at('if (to == BOTTOM_A)', v(), 'Passo 3: se o destino é um fundo, rotate.');
	if (to === LOC.BOTTOM_A) {
		op_ra(ps);
		yield ctx.at('op_ra(ps);', v());
	}
	else {
		yield ctx.at('else if (to == BOTTOM_B)', v());
		if (to === LOC.BOTTOM_B) {
			op_rb(ps);
			yield ctx.at('op_rb(ps);', v(), 'No máximo 3 operações por movimento.');
		}
	}
};

/* ---------------- quick_split.c ---------------- */

TRACES.destinations = function* (ctx, input) {
	const loc = locFromText(input);
	const dest = ['?', '?', '?'];
	const v = () => ({ loc: ctx.raw(LOC_NAMES[loc]), 'dest[0] (maiores)': ctx.raw(dest[0]), 'dest[1] (meio)': ctx.raw(dest[1]), 'dest[2] (menores)': ctx.raw(dest[2]) });
	dest[0] = 'TOP_A';
	yield ctx.at('dest[0] = TOP_A;', v(), 'Os maiores vão sempre para A (estão mais perto do sítio final).');
	yield ctx.at(['if (loc == TOP_A)', 1], v());
	if (loc === LOC.TOP_A) {
		dest[0] = 'BOTTOM_A';
		yield ctx.at('dest[0] = BOTTOM_A;', v(), 'O destino tem de ser diferente da origem.');
	}
	dest[1] = 'BOTTOM_A';
	yield ctx.at('dest[1] = BOTTOM_A;', v());
	yield ctx.at('if (loc == TOP_A || loc == BOTTOM_A)', v());
	if (loc === LOC.TOP_A || loc === LOC.BOTTOM_A) {
		dest[1] = 'TOP_B';
		yield ctx.at('dest[1] = TOP_B;', v());
	}
	dest[2] = 'BOTTOM_B';
	yield ctx.at('dest[2] = BOTTOM_B;', v(), 'Os menores vão sempre para B: serão os últimos a voltar.');
	yield ctx.at('if (loc == BOTTOM_B)', v());
	if (loc === LOC.BOTTOM_B) {
		dest[2] = 'TOP_B';
		yield ctx.at('dest[2] = TOP_B;', v());
	}
};

TRACES.init_part = function* (ctx, input) {
	const [locText, loText] = String(input).trim().split(/\s+/);
	const part = { loc: '?', size: '?', lo: '?' };
	const v = () => ({ part: ctx.raw('{ loc: ' + part.loc + ', size: ' + part.size + ', lo: ' + part.lo + ' }') });
	part.loc = LOC_NAMES[locFromText(locText)];
	yield ctx.at('part->loc = loc;', v());
	part.size = 0;
	yield ctx.at('part->size = 0;', v(), 'Começa vazia; split_chunk soma 1 por cada nó que lá põe.');
	part.lo = Number(loText || 0);
	yield ctx.at('part->lo = lo;', v(), 'O menor rank desta parte.');
};

function partColors(ps, lo, low, high, end) {
	const color = {};
	for (const s of [ps.a, ps.b])
		for (let n = s.top; n; n = n.below)
			if (n.index >= lo && n.index < end)
				color[n.id] = n.index >= high ? 'big' : (n.index >= low ? 'mid' : 'small');
	return color;
}

const PART_LEGEND = { big: 'maiores → parts[0]', mid: 'meio → parts[1]', small: 'menores → parts[2]' };

TRACES.split_chunk = function* (ctx, input) {
	const ps = ctx.psFrom(input);
	const chunk = { loc: LOC.TOP_A, size: ps.a.size, lo: 0 };
	const dest = [0, 0, 0];
	destinations(chunk.loc, dest);
	const p = [{}, {}, {}];
	const v = (e) => Object.assign({ chunk }, e || {});
	yield ctx.at('destinations(chunk->loc, dest);', v({ dest: ctx.raw(dest.map(d => LOC_NAMES[d]).join(', ')) }), 'Bloco inteiro no topo de A.');
	const low = chunk.lo + Math.floor(chunk.size / 3);
	yield ctx.at('low = chunk->lo + chunk->size / 3;', v({ low }), 'Pivô 1: rank a 1/3. Como os ranks são 0..n-1, o pivô é exato (não há pivô mau).');
	const high = chunk.lo + Math.floor(2 * chunk.size / 3);
	const ex = () => ({ color: partColors(ps, chunk.lo, low, high, chunk.lo + chunk.size), legend: PART_LEGEND });
	yield ctx.at('high = chunk->lo + 2 * chunk->size / 3;', v({ low, high }), 'Pivô 2: rank a 2/3.', ex());
	init_part(p[0], dest[0], high);
	yield ctx.at('init_part(&parts[0], dest[0], high);', v({ 'parts[0]': p[0] }), '', ex());
	init_part(p[1], dest[1], low);
	yield ctx.at('init_part(&parts[1], dest[1], low);', v({ 'parts[1]': p[1] }), '', ex());
	init_part(p[2], dest[2], chunk.lo);
	yield ctx.at('init_part(&parts[2], dest[2], chunk->lo);', v({ 'parts[2]': p[2] }), '', ex());
	let i = 0;
	yield ctx.at('i = 0;', v({ i }), '', ex());
	for (;;) {
		const go = i++ < chunk.size;
		yield ctx.at('while (i++ < chunk->size)', v({ i }), go ? '' : 'Cada nó do bloco foi visto exatamente uma vez: O(tamanho).', ex());
		if (!go)
			break;
		let part = 2;
		const node = node_at(ps, chunk.loc);
		yield ctx.at('part = 2;', v({ part, 'nó': node }), '', ex());
		yield ctx.at('if (node_at(ps, chunk->loc)->index >= high)', v({ 'nó': node, 'index': node.index, high }), '', ex());
		if (node.index >= high) {
			part = 0;
			yield ctx.at('part = 0;', v({ part }), 'Maior: vai para ' + LOC_NAMES[dest[0]] + '.', ex());
		}
		else {
			yield ctx.at('else if (node_at(ps, chunk->loc)->index >= low)', v({ index: node.index, low }), '', ex());
			if (node.index >= low) {
				part = 1;
				yield ctx.at('part = 1;', v({ part }), 'Meio: vai para ' + LOC_NAMES[dest[1]] + '.', ex());
			}
		}
		move_node(ps, chunk.loc, dest[part]);
		yield ctx.at('move_node(ps, chunk->loc, dest[part]);', v({ part }), '', ex());
		p[part].size++;
		yield ctx.at('parts[part].size++;', v({ 'parts[0]': p[0], 'parts[1]': p[1], 'parts[2]': p[2] }), '', ex());
	}
};

/* ---------------- quick_sort.c ---------------- */

/* "A | B | LOC size": a chunk with the smallest ranks of that place. */
function chunkFrom(ps, text) {
	const [locText, sizeText] = String(text || '').trim().split(/\s+/);
	const loc = locFromText(locText);
	const size = Number(sizeText || 0);
	const nodes = [];
	const s = loc === LOC.TOP_A || loc === LOC.BOTTOM_A ? ps.a : ps.b;
	const fromTop = loc === LOC.TOP_A || loc === LOC.TOP_B;
	for (let n = fromTop ? s.top : s.bottom, k = 0; n && k < size; n = fromTop ? n.below : n.above, k++)
		nodes.push(n.index);
	return { loc: loc, size: size, lo: nodes.length ? Math.min(...nodes) : 0 };
}

TRACES.normalize = function* (ctx, input) {
	const [aText, bText, cText] = parts(input, 3);
	const ps = ctx.psFrom(aText + '|' + bText);
	const chunk = chunkFrom(ps, cText);
	const c1 = chunk.loc === LOC.BOTTOM_A && ps.a.size === chunk.size;
	yield ctx.at('if (chunk->loc == BOTTOM_A && ps->a.size == chunk->size)', { chunk, 'a.size': ps.a.size },
		c1 ? 'A só tem este bloco: o fundo É o topo!' : '');
	if (c1) {
		chunk.loc = LOC.TOP_A;
		yield ctx.at('chunk->loc = TOP_A;', { chunk }, 'Ler do topo poupa um rra por cada nó.');
		return;
	}
	const c2 = chunk.loc === LOC.BOTTOM_B && ps.b.size === chunk.size;
	yield ctx.at('else if (chunk->loc == BOTTOM_B && ps->b.size == chunk->size)', { chunk, 'b.size': ps.b.size }, c2 ? 'B só tem este bloco.' : 'Nada a mudar.');
	if (c2) {
		chunk.loc = LOC.TOP_B;
		yield ctx.at('chunk->loc = TOP_B;', { chunk });
	}
};

TRACES.sort_tiny = function* (ctx, input) {
	const [aText, bText, cText] = parts(input, 3);
	const ps = ctx.psFrom(aText + '|' + bText);
	const chunk = chunkFrom(ps, cText);
	let i = 0;
	yield ctx.at('i = 0;', { chunk, i });
	for (;;) {
		const go = chunk.loc !== LOC.TOP_A && i++ < chunk.size;
		yield ctx.at('while (chunk->loc != TOP_A && i++ < chunk->size)', Object.assign({ chunk, i }, sizes(ps)), go ? 'Traz mais um nó para o topo de A.' : '');
		if (!go)
			break;
		move_node(ps, chunk.loc, LOC.TOP_A);
		yield ctx.at('move_node(ps, chunk->loc, TOP_A);', sizes(ps));
	}
	const swap = chunk.size === 2 && ps.a.top.index > ps.a.top.below.index;
	yield ctx.at('if (chunk->size == 2 && ps->a.top->index > ps->a.top->below->index)', {}, swap ? 'Os dois estão trocados.' : 'Caso base resolvido.');
	if (swap) {
		op_sa(ps);
		yield ctx.at('op_sa(ps);', sizes(ps));
	}
};

TRACES.sort_chunk = function* (ctx, input) {
	const ps = ctx.psFrom(input);
	const frames = [];
	const show = (chunk) => {
		const color = {};
		for (const s of [ps.a, ps.b])
			for (let n = s.top; n; n = n.below)
				if (n.index >= chunk.lo && n.index < chunk.lo + chunk.size)
					color[n.id] = 'mid';
		return { color: color, legend: { mid: 'bloco atual' } };
	};
	function* rec(chunk) {
		frames.push(chunk);
		const v = () => Object.assign({ chunk, 'profundidade': frames.length,
			'pilha': ctx.raw(frames.map(f => LOC_NAMES[f.loc] + '[' + f.lo + '..' + (f.lo + f.size - 1) + ']').join(' → ')) }, sizes(ps));
		const parts3 = [{}, {}, {}];
		normalize(ps, chunk);
		yield ctx.at('normalize(ps, chunk);', v(), 'Bloco com os ranks ' + chunk.lo + '..' + (chunk.lo + chunk.size - 1) + '.', show(chunk));
		yield ctx.at('if (chunk->size <= 2)', v(), chunk.size <= 2 ? 'Caso base.' : 'Grande: divide em 3.', show(chunk));
		if (chunk.size <= 2) {
			sort_tiny(ps, chunk);
			yield ctx.at('sort_tiny(ps, chunk);', v(), 'Fica ordenado no topo de A, por cima dos maiores já ordenados.', show(chunk));
			yield ctx.at('return ;', v(), '', show(chunk));
			frames.pop();
			return;
		}
		split_chunk(ps, chunk, parts3);
		yield ctx.at('split_chunk(ps, chunk, parts);', Object.assign(v(), { 'parts[0]': parts3[0], 'parts[1]': parts3[1], 'parts[2]': parts3[2] }),
			'Maiores, meio e menores foram para 3 sítios diferentes.', show(chunk));
		yield ctx.at('sort_chunk(ps, &parts[0]);', v(), 'Recursão: primeiro os MAIORES (ficam por baixo do resto em A).', show(parts3[0]));
		yield* rec(parts3[0]);
		yield ctx.at('sort_chunk(ps, &parts[1]);', v(), 'Depois o meio, por cima dos maiores.', show(parts3[1]));
		yield* rec(parts3[1]);
		yield ctx.at('sort_chunk(ps, &parts[2]);', v(), 'Por fim os menores, no topo.', show(parts3[2]));
		yield* rec(parts3[2]);
		frames.pop();
	}
	assign_indices(ps.a);
	yield* rec({ loc: LOC.TOP_A, size: ps.a.size, lo: 0 });
};

TRACES.quick_sort = function* (ctx, input) {
	const ps = ctx.psFrom(input, { ranks: false });
	yield ctx.at('if (ps->a.size <= 3)', sizes(ps));
	if (ps.a.size <= 3) {
		sort_small(ps);
		yield ctx.at('sort_small(ps);', sizes(ps));
		return;
	}
	assign_indices(ps.a);
	yield ctx.at('assign_indices(&ps->a);', sizes(ps));
	const all = { loc: '?', size: '?', lo: '?' };
	const v = () => ({ all: ctx.raw('{ loc: ' + all.loc + ', size: ' + all.size + ', lo: ' + all.lo + ' }') });
	all.loc = 'TOP_A';
	yield ctx.at('all.loc = TOP_A;', v());
	all.size = ps.a.size;
	yield ctx.at('all.size = ps->a.size;', v());
	all.lo = 0;
	yield ctx.at('all.lo = 0;', v(), 'O bloco inicial é A inteira: ranks 0..n-1 no topo de A.');
	sort_chunk(ps, { loc: LOC.TOP_A, size: ps.a.size, lo: 0 });
	yield ctx.at('sort_chunk(ps, &all);', sizes(ps), 'Recursão completa: A ordenada. Abre sort_chunk para ver cada nível.');
};
