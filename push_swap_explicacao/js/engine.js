/*
 * engine.js - the push_swap C code, written again in JavaScript.
 *
 * Every function has the same name and does the same steps as in C, so
 * you can read both side by side. tools/validar.js checks that this
 * engine prints exactly the same output as the real ./push_swap.
 *
 * Small differences, only because JavaScript has no pointers:
 *   - an "out" parameter (int *value) is a box object: { v: ... };
 *   - free() does nothing (the garbage collector frees memory);
 *   - write() adds text to IO.out (fd 1) or IO.err (fd 2);
 *   - exit() throws an ExitCalled error.
 */
'use strict';

const OP_NAMES = ['sa', 'sb', 'ss', 'pa', 'pb', 'ra', 'rb', 'rr', 'rra', 'rrb', 'rrr'];
const OP = {
	SA: 0, SB: 1, SS: 2, PA: 3, PB: 4, RA: 5, RB: 6, RR: 7,
	RRA: 8, RRB: 9, RRR: 10, COUNT: 11, NONE: 12
};
const OP_ENUM = ['OP_SA', 'OP_SB', 'OP_SS', 'OP_PA', 'OP_PB', 'OP_RA', 'OP_RB',
	'OP_RR', 'OP_RRA', 'OP_RRB', 'OP_RRR', 'OP_COUNT', 'OP_NONE'];
const STRATEGY = { ADAPTIVE: 0, SIMPLE: 1, MEDIUM: 2, COMPLEX: 3 };
const STRATEGY_NAMES = ['ADAPTIVE', 'SIMPLE', 'MEDIUM', 'COMPLEX'];
const LOC = { TOP_A: 0, BOTTOM_A: 1, TOP_B: 2, BOTTOM_B: 3 };
const LOC_NAMES = ['TOP_A', 'BOTTOM_A', 'TOP_B', 'BOTTOM_B'];
const INT_MAX = 2147483647;
const INT_MIN = -2147483648;

/* HOOK lets the page see every call (for the call tree). */
const HOOK = { on: false, enter: null, exit: null };
/* The two outputs: stdout (fd 1) and stderr (fd 2). */
let IO = { out: '', err: '' };
let NODE_ID = 0;

class ExitCalled extends Error {
	constructor(code) {
		super('exit(' + code + ')');
		this.code = code;
	}
}

function c_write(fd, text) {
	if (fd === 1)
		IO.out += text;
	else
		IO.err += text;
}

function c_exit(code) {
	throw new ExitCalled(code);
}

/* ---------------- stack_basic.c ---------------- */

function new_stack() {
	const stack = {};
	stack_init(stack);
	return stack;
}

function stack_init(stack) {
	stack.top = null;
	stack.bottom = null;
	stack.size = 0;
}

function stack_push(stack, node) {
	node.below = stack.top;
	node.above = null;
	if (stack.top)
		stack.top.above = node;
	else
		stack.bottom = node;
	stack.top = node;
	stack.size++;
}

function stack_pop(stack) {
	if (stack.size === 0)
		return null;
	const popped = stack.top;
	stack.top = stack.top.below;
	if (stack.top)
		stack.top.above = null;
	else
		stack.bottom = null;
	stack.size--;
	popped.above = null;
	popped.below = null;
	return popped;
}

function stack_send(source, destination) {
	const to_send = stack_pop(source);
	if (!to_send)
		return;
	stack_push(destination, to_send);
}

function stack_swap(stack) {
	if (stack.size < 2)
		return;
	const first = stack_pop(stack);
	const second = stack_pop(stack);
	stack_push(stack, first);
	stack_push(stack, second);
}

/* ---------------- stack_extra.c ---------------- */

function stack_push_bottom(stack, node) {
	node.below = null;
	node.above = stack.bottom;
	if (stack.bottom)
		stack.bottom.below = node;
	else
		stack.top = node;
	stack.bottom = node;
	stack.size++;
}

function stack_pop_bottom(stack) {
	if (stack.size === 0)
		return null;
	const popped = stack.bottom;
	stack.bottom = stack.bottom.above;
	if (stack.bottom)
		stack.bottom.below = null;
	else
		stack.top = null;
	stack.size--;
	popped.above = null;
	popped.below = null;
	return popped;
}

function stack_rotate(stack) {
	if (stack.size < 2)
		return;
	stack_push_bottom(stack, stack_pop(stack));
}

function stack_reverse_rotate(stack) {
	if (stack.size < 2)
		return;
	stack_push(stack, stack_pop_bottom(stack));
}

function stack_clear(stack) {
	while (stack.size)
		stack_pop(stack);
}

/* ---------------- stack_checks.c ---------------- */

function stack_is_sorted(stack) {
	if (stack.size <= 1)
		return 1;
	let current = stack.top;
	while (current.below) {
		if (current.value > current.below.value)
			return 0;
		current = current.below;
	}
	return 1;
}

function stack_contains(stack, value) {
	let current = stack.top;
	while (current) {
		if (current.value === value)
			return 1;
		current = current.below;
	}
	return 0;
}

function node_new(value) {
	return { id: ++NODE_ID, value: value, index: -1, keep: 0, above: null, below: null };
}

/* ---------------- ops_buffer.c ---------------- */

function new_ps() {
	const ps = {
		a: new_stack(),
		b: new_stack(),
		stats: { mistakes: 0, pairs: 0, count: new Array(OP.COUNT).fill(0) },
		strategy: STRATEGY.ADAPTIVE,
		regime: STRATEGY.ADAPTIVE,
		bench: 0,
		ops: [],
		ops_cap: 0
	};
	return ps;
}

function inverse_of(op) {
	if (op === OP.PA) return OP.PB;
	if (op === OP.PB) return OP.PA;
	if (op === OP.RA) return OP.RRA;
	if (op === OP.RRA) return OP.RA;
	if (op === OP.RB) return OP.RRB;
	if (op === OP.RRB) return OP.RB;
	if (op === OP.RR) return OP.RRR;
	if (op === OP.RRR) return OP.RR;
	return op;
}

function merge_of(x, y) {
	if ((x === OP.RA && y === OP.RB) || (x === OP.RB && y === OP.RA))
		return OP.RR;
	if ((x === OP.RRA && y === OP.RRB) || (x === OP.RRB && y === OP.RRA))
		return OP.RRR;
	if ((x === OP.SA && y === OP.SB) || (x === OP.SB && y === OP.SA))
		return OP.SS;
	return OP.NONE;
}

function grow(ps) {
	if (ps.ops_cap === 0)
		ps.ops_cap = 1024;
	else
		ps.ops_cap *= 2;
}

function record_op(ps, op) {
	if (ps.ops.length > 0) {
		const last = ps.ops[ps.ops.length - 1];
		if (inverse_of(last) === op) {
			ps.ops.pop();
			return;
		}
		if (merge_of(last, op) !== OP.NONE) {
			ps.ops[ps.ops.length - 1] = merge_of(last, op);
			return;
		}
	}
	if (ps.ops.length === ps.ops_cap)
		grow(ps);
	ps.ops.push(op);
}

/* ---------------- ops_output.c ---------------- */

function op_name(op) {
	if (op >= 0 && op < OP.RRR)
		return OP_NAMES[op];
	return 'rrr';
}

function flush_ops(ps) {
	let i = 0;
	while (i < ps.ops.length) {
		ft_putstr_fd(op_name(ps.ops[i]), 1);
		ft_putstr_fd('\n', 1);
		ps.stats.count[ps.ops[i]]++;
		i++;
	}
}

function exit_error(ps) {
	free_all(ps);
	ft_putstr_fd('Error\n', 2);
	c_exit(1);
}

function free_all(ps) {
	stack_clear(ps.a);
	stack_clear(ps.b);
	ps.ops = [];
	ps.ops_cap = 0;
}

/* ---------------- op_*.c (the 11 operations) ---------------- */

function op_sa(ps) { if (ps.a.size < 2) return; stack_swap(ps.a); record_op(ps, OP.SA); }
function op_sb(ps) { if (ps.b.size < 2) return; stack_swap(ps.b); record_op(ps, OP.SB); }
function op_ss(ps) {
	if (ps.a.size < 2 && ps.b.size < 2) return;
	stack_swap(ps.a); stack_swap(ps.b); record_op(ps, OP.SS);
}
function op_pa(ps) { if (!ps.b.size) return; stack_send(ps.b, ps.a); record_op(ps, OP.PA); }
function op_pb(ps) { if (!ps.a.size) return; stack_send(ps.a, ps.b); record_op(ps, OP.PB); }
function op_ra(ps) { if (ps.a.size < 2) return; stack_rotate(ps.a); record_op(ps, OP.RA); }
function op_rb(ps) { if (ps.b.size < 2) return; stack_rotate(ps.b); record_op(ps, OP.RB); }
function op_rr(ps) {
	if (ps.a.size < 2 && ps.b.size < 2) return;
	stack_rotate(ps.a); stack_rotate(ps.b); record_op(ps, OP.RR);
}
function op_rra(ps) { if (ps.a.size < 2) return; stack_reverse_rotate(ps.a); record_op(ps, OP.RRA); }
function op_rrb(ps) { if (ps.b.size < 2) return; stack_reverse_rotate(ps.b); record_op(ps, OP.RRB); }
function op_rrr(ps) {
	if (ps.a.size < 2 && ps.b.size < 2) return;
	stack_reverse_rotate(ps.a); stack_reverse_rotate(ps.b); record_op(ps, OP.RRR);
}

/* ---------------- ft_utils.c ---------------- */

function ft_strlen(s) {
	let i = 0;
	while (i < s.length)
		i++;
	return i;
}

function ft_substr(s, start, len) {
	if (s === null || s === undefined)
		return null;
	const source_len = ft_strlen(s);
	if (start >= source_len)
		len = 0;
	else if (len > source_len - start)
		len = source_len - start;
	let sub = '';
	let i = 0;
	while (i < len) {
		sub += s[start + i];
		i++;
	}
	return sub;
}

function ft_putstr_fd(s, fd) {
	c_write(fd, s);
}

function ft_putnbr_fd(n, fd) {
	if (n < 0) {
		c_write(fd, '-');
		n = -n;
	}
	if (n >= 10)
		ft_putnbr_fd(Math.floor(n / 10), fd);
	c_write(fd, String.fromCharCode(48 + (n % 10)));
}

/* ---------------- ft_split.c ---------------- */

function allocate_words(s, c) {
	if (s === null || s === undefined)
		return null;
	let words = 0;
	let i = 0;
	while (i < s.length) {
		if (s[i] !== c && (i === 0 || s[i - 1] === c))
			words++;
		i++;
	}
	return new Array(words + 1).fill(null);
}

function word_len(s, c, i) {
	let len = 0;
	while (i + len < s.length && s[i + len] !== c)
		len++;
	return len;
}

function free_words(words, count) {
	/* free() is not needed in JavaScript */
}

function ft_split(s, c) {
	const words = allocate_words(s, c);
	if (!words)
		return null;
	let i = 0;
	let count = 0;
	while (i < s.length) {
		const len = word_len(s, c, i);
		if (len) {
			words[count] = ft_substr(s, i, len);
			count++;
		}
		i += len + (s[i + len] === c ? 1 : 0);
	}
	words[count] = null;
	return words;
}

/* ---------------- split_whitespace.c ---------------- */

function free_tokens(tokens) {
	/* free() is not needed in JavaScript */
}

function split_whitespace(text) {
	if (text === null || text === undefined)
		return null;
	let copy = '';
	let i = 0;
	while (i < text.length) {
		const code = text.charCodeAt(i);
		copy += (code >= 9 && code <= 13) ? ' ' : text[i];
		i++;
	}
	const tokens = ft_split(copy, ' ');
	return tokens;
}

/* ---------------- parse_int.c ---------------- */

function parse_magnitude(text, limit, acc) {
	acc.v = 0;
	if (text.length === 0)
		return 0;
	let k = 0;
	while (k < text.length) {
		if (text[k] < '0' || text[k] > '9')
			return 0;
		const digit = text.charCodeAt(k) - 48;
		if (acc.v > Math.floor((limit - digit) / 10))
			return 0;
		acc.v = acc.v * 10 + digit;
		k++;
	}
	return 1;
}

function parse_int(text, value) {
	if (text === null || text === undefined || !value)
		return 0;
	let sign = 1;
	if (text[0] === '-' || text[0] === '+') {
		if (text[0] === '-')
			sign = -1;
		text = text.slice(1);
	}
	let limit = INT_MAX;
	if (sign === -1)
		limit = -INT_MIN;
	const acc = { v: 0 };
	if (!parse_magnitude(text, limit, acc))
		return 0;
	value.v = acc.v * sign;
	return 1;
}

/* ---------------- parse_args.c ---------------- */

function append_token(a, text) {
	const parsed_value = { v: 0 };
	if (!parse_int(text, parsed_value))
		return 0;
	if (stack_contains(a, parsed_value.v))
		return 0;
	const node = node_new(parsed_value.v);
	if (!node)
		return 0;
	stack_push_bottom(a, node);
	return 1;
}

function append_argument(a, argument) {
	const tokens = split_whitespace(argument);
	if (!tokens)
		return 0;
	if (!tokens[0])
		return (free_tokens(tokens), 0);
	let i = 0;
	while (tokens[i]) {
		if (!append_token(a, tokens[i]))
			return (free_tokens(tokens), 0);
		i++;
	}
	return (free_tokens(tokens), 1);
}

function parse_arguments(a, argc, argv) {
	let i = 1;
	while (i < argc) {
		if (!append_argument(a, argv[i]))
			return (stack_clear(a), 0);
		i++;
	}
	return 1;
}

/* ---------------- flags.c ---------------- */

function same_word(left, right) {
	let i = 0;
	while (i < left.length && left[i] === right[i])
		i++;
	return (left[i] || '\0') === (right[i] || '\0') ? 1 : 0;
}

function strategy_value(flag) {
	if (same_word(flag, '--simple')) return STRATEGY.SIMPLE;
	if (same_word(flag, '--medium')) return STRATEGY.MEDIUM;
	if (same_word(flag, '--complex')) return STRATEGY.COMPLEX;
	if (same_word(flag, '--adaptive')) return STRATEGY.ADAPTIVE;
	return -1;
}

/* args = { argc, argv }: the same as int *argc and char ***argv in C. */
function read_flags(args, ps) {
	let has_strategy = 0;
	while (args.argc > 1) {
		const value = strategy_value(args.argv[1]);
		if (same_word(args.argv[1], '--bench') && !ps.bench)
			ps.bench = 1;
		else if (value >= 0 && !has_strategy) {
			ps.strategy = value;
			has_strategy = 1;
		}
		else
			return;
		args.argc--;
		args.argv = args.argv.slice(1);
	}
}

/* ---------------- disorder.c ---------------- */

function count_mistakes(a) {
	let mistakes = 0;
	let first = a.top;
	while (first) {
		let second = first.below;
		while (second) {
			mistakes += (first.value > second.value) ? 1 : 0;
			second = second.below;
		}
		first = first.below;
	}
	return mistakes;
}

function measure_disorder(ps) {
	ps.stats.mistakes = count_mistakes(ps.a);
	ps.stats.pairs = ps.a.size * (ps.a.size - 1) / 2;
}

/* ---------------- strategy.c ---------------- */

function disorder_regime(stats) {
	if (stats.mistakes === 0 || stats.mistakes * 5 < stats.pairs)
		return STRATEGY.SIMPLE;
	if (stats.mistakes * 2 < stats.pairs)
		return STRATEGY.MEDIUM;
	return STRATEGY.COMPLEX;
}

function sort_stack(ps) {
	ps.regime = ps.strategy;
	if (ps.strategy === STRATEGY.ADAPTIVE)
		ps.regime = disorder_regime(ps.stats);
	if (stack_is_sorted(ps.a))
		return;
	if (ps.strategy === STRATEGY.ADAPTIVE && ps.a.size <= 5)
		sort_five(ps);
	else if (ps.strategy === STRATEGY.ADAPTIVE && sort_shape(ps))
		return;
	else if (ps.regime === STRATEGY.SIMPLE)
		simple_sort(ps);
	else if (ps.regime === STRATEGY.MEDIUM)
		chunk_sort(ps);
	else
		quick_sort(ps);
}

/* ---------------- bench.c ---------------- */

function strategy_name(strategy) {
	if (strategy === STRATEGY.SIMPLE) return 'Simple';
	if (strategy === STRATEGY.MEDIUM) return 'Medium';
	if (strategy === STRATEGY.COMPLEX) return 'Complex';
	return 'Adaptive';
}

function regime_complexity(regime) {
	if (regime === STRATEGY.SIMPLE) return 'O(n^2)';
	if (regime === STRATEGY.MEDIUM) return 'O(n√n)';
	return 'O(n log n)';
}

function print_disorder(stats) {
	let hundredths = 0;
	if (stats.pairs)
		hundredths = Math.floor((stats.mistakes * 20000 + stats.pairs) / (2 * stats.pairs));
	ft_putnbr_fd(Math.floor(hundredths / 100), 2);
	ft_putstr_fd('.', 2);
	if (hundredths % 100 < 10)
		ft_putstr_fd('0', 2);
	ft_putnbr_fd(hundredths % 100, 2);
	ft_putstr_fd('%\n', 2);
}

function total_ops(stats) {
	let total = 0;
	let op = 0;
	while (op < OP.COUNT)
		total += stats.count[op++];
	return total;
}

function print_bench(ps) {
	ft_putstr_fd('[bench] disorder: ', 2);
	print_disorder(ps.stats);
	ft_putstr_fd('[bench] strategy: ', 2);
	ft_putstr_fd(strategy_name(ps.strategy), 2);
	ft_putstr_fd(' / ', 2);
	ft_putstr_fd(regime_complexity(ps.regime), 2);
	ft_putstr_fd('\n[bench] total_ops: ', 2);
	ft_putnbr_fd(total_ops(ps.stats), 2);
	let op = 0;
	while (op < OP.COUNT) {
		if (op === OP.SA || op === OP.RA)
			ft_putstr_fd('\n[bench]', 2);
		ft_putstr_fd(' ', 2);
		ft_putstr_fd(op_name(op), 2);
		ft_putstr_fd(': ', 2);
		ft_putnbr_fd(ps.stats.count[op], 2);
		op++;
	}
	ft_putstr_fd('\n', 2);
}

/* ---------------- sort_utils.c ---------------- */

function assign_indices(a) {
	let current = a.top;
	while (current) {
		current.index = 0;
		let scan = a.top;
		while (scan) {
			if (scan.value < current.value)
				current.index++;
			scan = scan.below;
		}
		current = current.below;
	}
}

function forward_is_cheaper(position, size) {
	return position < size - position ? 1 : 0;
}

function node_position(s, target) {
	let pos = 0;
	let scan = s.top;
	while (scan && scan !== target) {
		pos++;
		scan = scan.below;
	}
	if (!scan)
		return -1;
	return pos;
}

function bring_to_top(ps, target, stack) {
	let s = ps.a;
	if (stack === 'b')
		s = ps.b;
	const pos = node_position(s, target);
	if (pos < 0)
		return;
	let rotate = op_rra;
	if (stack === 'b')
		rotate = op_rrb;
	if (forward_is_cheaper(pos, s.size) && stack === 'a')
		rotate = op_ra;
	else if (forward_is_cheaper(pos, s.size))
		rotate = op_rb;
	while (s.top !== target)
		rotate(ps);
}

/* ---------------- sort_small.c ---------------- */

function sort_three(ps) {
	let largest = ps.a.top;
	let scan = ps.a.top;
	while (scan) {
		if (scan.value > largest.value)
			largest = scan;
		scan = scan.below;
	}
	if (largest === ps.a.top)
		op_ra(ps);
	else if (largest !== ps.a.bottom)
		op_rra(ps);
	if (ps.a.top.value > ps.a.top.below.value)
		op_sa(ps);
}

function sort_small(ps) {
	if (stack_is_sorted(ps.a))
		return;
	if (ps.a.size === 2)
		op_sa(ps);
	else if (ps.a.size === 3)
		sort_three(ps);
}

function find_min(a) {
	let smallest = a.top;
	let scan = a.top;
	while (scan) {
		if (scan.value < smallest.value)
			smallest = scan;
		scan = scan.below;
	}
	return smallest;
}

function sort_five(ps) {
	while (ps.a.size > 3 && !stack_is_sorted(ps.a)) {
		bring_to_top(ps, find_min(ps.a), 'a');
		op_pb(ps);
	}
	sort_small(ps);
	while (ps.b.size)
		op_pa(ps);
}

/* ---------------- shapes.c ---------------- */

function rotation_start(a) {
	let start = null;
	let scan = a.top;
	while (scan.below) {
		if (scan.value > scan.below.value) {
			if (start)
				return null;
			start = scan.below;
		}
		scan = scan.below;
	}
	if (start && a.bottom.value > a.top.value)
		return null;
	return start;
}

function is_reversed(a) {
	let scan = a.top;
	while (scan.below) {
		if (scan.value < scan.below.value)
			return 0;
		scan = scan.below;
	}
	return 1;
}

function sort_reversed(ps) {
	while (ps.a.size) {
		op_rra(ps);
		op_pb(ps);
	}
	while (ps.b.size)
		op_pa(ps);
}

function sort_shape(ps) {
	const start = rotation_start(ps.a);
	if (start) {
		bring_to_top(ps, start, 'a');
		return 1;
	}
	if (is_reversed(ps.a)) {
		sort_reversed(ps);
		return 1;
	}
	return 0;
}

/* ---------------- lis.c ---------------- */

function lis_lengths(rank, len, prev, n) {
	let i = -1;
	while (++i < n) {
		len[i] = 1;
		prev[i] = -1;
		let j = -1;
		while (++j < i) {
			if (rank[j] < rank[i] && len[j] + 1 > len[i]) {
				len[i] = len[j] + 1;
				prev[i] = j;
			}
		}
	}
}

function copy_ranks(a, rank) {
	let i = 0;
	let node = a.top;
	while (node) {
		rank[i++] = node.index;
		node = node.below;
	}
}

function mark_nodes(a, len, prev, last) {
	while (last !== -1) {
		len[last] = 0;
		last = prev[last];
	}
	let i = 0;
	let node = a.top;
	while (node) {
		node.keep = (len[i++] === 0) ? 1 : 0;
		node = node.below;
	}
}

/* In C, buf is one malloc of 3n ints: rank = buf, len = buf + n,  */
/* prev = buf + 2n. Here they are three arrays with the same data. */
function mark_lis(ps) {
	const n = ps.a.size;
	const rank = new Array(n).fill(0);
	const len = new Array(n).fill(0);
	const prev = new Array(n).fill(0);
	copy_ranks(ps.a, rank);
	lis_lengths(rank, len, prev, n);
	let last = 0;
	let i = -1;
	while (++i < n)
		if (len[i] > len[last])
			last = i;
	const best = len[last];
	mark_nodes(ps.a, len, prev, last);
	return best;
}

/* ---------------- insert_cost.c ---------------- */

function rotation(pos, size) {
	if (pos <= Math.floor(size / 2))
		return pos;
	return pos - size;
}

function insert_target(a, rank) {
	let best = null;
	let smallest = a.top;
	let scan = a.top;
	while (scan) {
		if (scan.index > rank && (!best || scan.index < best.index))
			best = scan;
		if (scan.index < smallest.index)
			smallest = scan;
		scan = scan.below;
	}
	if (!best)
		return smallest;
	return best;
}

function total_cost(rot_a, rot_b) {
	if (rot_a < 0)
		rot_a = -rot_a;
	if (rot_b < 0)
		rot_b = -rot_b;
	return rot_a + rot_b;
}

/* rot = { a, b }: the same as int *rot_a and int *rot_b in C. */
function cheapest_insert(ps, rot) {
	let best = -1;
	let pos = 0;
	let scan = ps.b.top;
	while (scan) {
		const target = insert_target(ps.a, scan.index);
		const ca = rotation(node_position(ps.a, target), ps.a.size);
		if (best < 0 || total_cost(ca, rotation(pos, ps.b.size)) < best) {
			best = total_cost(ca, rotation(pos, ps.b.size));
			rot.a = ca;
			rot.b = rotation(pos, ps.b.size);
		}
		scan = scan.below;
		pos++;
	}
}

/* ---------------- insert_sort.c ---------------- */

function rotate_stack(ps, stack, times) {
	while (times > 0) {
		if (stack === 'a')
			op_ra(ps);
		else
			op_rb(ps);
		times--;
	}
	while (times < 0) {
		if (stack === 'a')
			op_rra(ps);
		else
			op_rrb(ps);
		times++;
	}
}

function insert_one(ps, rot_a, rot_b) {
	while (rot_a > 0 && rot_b > 0) {
		op_rr(ps);
		rot_a--;
		rot_b--;
	}
	while (rot_a < 0 && rot_b < 0) {
		op_rrr(ps);
		rot_a++;
		rot_b++;
	}
	rotate_stack(ps, 'a', rot_a);
	rotate_stack(ps, 'b', rot_b);
	op_pa(ps);
}

function find_smallest(a) {
	let smallest = a.top;
	let scan = a.top;
	while (scan) {
		if (scan.index < smallest.index)
			smallest = scan;
		scan = scan.below;
	}
	return smallest;
}

function push_unkept(ps, to_push) {
	while (to_push > 0) {
		if (ps.a.top.keep)
			op_ra(ps);
		else {
			op_pb(ps);
			to_push--;
		}
	}
}

function simple_sort(ps) {
	if (ps.a.size <= 5) {
		sort_five(ps);
		return;
	}
	assign_indices(ps.a);
	push_unkept(ps, ps.a.size - mark_lis(ps));
	const rot = { a: 0, b: 0 };
	while (ps.b.size) {
		cheapest_insert(ps, rot);
		insert_one(ps, rot.a, rot.b);
	}
	bring_to_top(ps, find_smallest(ps.a), 'a');
}

/* ---------------- chunk_sort.c ---------------- */

function window_width(size) {
	let root = 1;
	while (root * root < size)
		root++;
	return root + Math.floor(root / 2);
}

function push_window(ps, width) {
	let pushed = 0;
	while (ps.a.size) {
		if (ps.a.top.index <= pushed) {
			op_pb(ps);
			op_rb(ps);
			pushed++;
		}
		else if (ps.a.top.index <= pushed + width) {
			op_pb(ps);
			pushed++;
		}
		else
			op_ra(ps);
	}
}

function chunk_sort(ps) {
	if (ps.a.size <= 3) {
		sort_small(ps);
		return;
	}
	assign_indices(ps.a);
	push_window(ps, window_width(ps.a.size));
	while (ps.b.size)
		pull_max(ps);
}

/* ---------------- chunk_pull.c ---------------- */

function find_rank(b, rank) {
	let scan = b.top;
	while (scan && scan.index !== rank)
		scan = scan.below;
	return scan;
}

function cost_of(b, target) {
	let pos = 0;
	let scan = b.top;
	while (scan !== target) {
		scan = scan.below;
		pos++;
	}
	if (forward_is_cheaper(pos, b.size))
		return pos;
	return b.size - pos;
}

function pull_max(ps) {
	if (!ps.b.size)
		return;
	let top_rank = ps.a.size + ps.b.size - 1;
	if (ps.a.size && ps.a.top.index <= top_rank)
		top_rank = ps.a.top.index - 1;
	const big = find_rank(ps.b, top_rank);
	const second = find_rank(ps.b, top_rank - 1);
	if (big && second && cost_of(ps.b, second) + 1 < cost_of(ps.b, big)) {
		bring_to_top(ps, second, 'b');
		op_pa(ps);
		bring_to_top(ps, big, 'b');
		op_pa(ps);
		op_sa(ps);
		return;
	}
	bring_to_top(ps, big, 'b');
	op_pa(ps);
}

/* ---------------- quick_move.c ---------------- */

function node_at(ps, loc) {
	if (loc === LOC.TOP_A) return ps.a.top;
	if (loc === LOC.BOTTOM_A) return ps.a.bottom;
	if (loc === LOC.TOP_B) return ps.b.top;
	return ps.b.bottom;
}

function move_node(ps, from, to) {
	const from_a = (from === LOC.TOP_A || from === LOC.BOTTOM_A);
	const to_a = (to === LOC.TOP_A || to === LOC.BOTTOM_A);
	if (from === LOC.BOTTOM_A)
		op_rra(ps);
	else if (from === LOC.BOTTOM_B)
		op_rrb(ps);
	if (from_a && !to_a)
		op_pb(ps);
	else if (!from_a && to_a)
		op_pa(ps);
	if (to === LOC.BOTTOM_A)
		op_ra(ps);
	else if (to === LOC.BOTTOM_B)
		op_rb(ps);
}

/* ---------------- quick_split.c ---------------- */

function destinations(loc, dest) {
	dest[0] = LOC.TOP_A;
	if (loc === LOC.TOP_A)
		dest[0] = LOC.BOTTOM_A;
	dest[1] = LOC.BOTTOM_A;
	if (loc === LOC.TOP_A || loc === LOC.BOTTOM_A)
		dest[1] = LOC.TOP_B;
	dest[2] = LOC.BOTTOM_B;
	if (loc === LOC.BOTTOM_B)
		dest[2] = LOC.TOP_B;
}

function init_part(part, loc, lo) {
	part.loc = loc;
	part.size = 0;
	part.lo = lo;
}

function split_chunk(ps, chunk, parts) {
	const dest = [0, 0, 0];
	destinations(chunk.loc, dest);
	const low = chunk.lo + Math.floor(chunk.size / 3);
	const high = chunk.lo + Math.floor(2 * chunk.size / 3);
	init_part(parts[0], dest[0], high);
	init_part(parts[1], dest[1], low);
	init_part(parts[2], dest[2], chunk.lo);
	let i = 0;
	while (i++ < chunk.size) {
		let part = 2;
		if (node_at(ps, chunk.loc).index >= high)
			part = 0;
		else if (node_at(ps, chunk.loc).index >= low)
			part = 1;
		move_node(ps, chunk.loc, dest[part]);
		parts[part].size++;
	}
}

/* ---------------- quick_sort.c ---------------- */

function normalize(ps, chunk) {
	if (chunk.loc === LOC.BOTTOM_A && ps.a.size === chunk.size)
		chunk.loc = LOC.TOP_A;
	else if (chunk.loc === LOC.BOTTOM_B && ps.b.size === chunk.size)
		chunk.loc = LOC.TOP_B;
}

function sort_tiny(ps, chunk) {
	let i = 0;
	while (chunk.loc !== LOC.TOP_A && i++ < chunk.size)
		move_node(ps, chunk.loc, LOC.TOP_A);
	if (chunk.size === 2 && ps.a.top.index > ps.a.top.below.index)
		op_sa(ps);
}

function sort_chunk(ps, chunk) {
	const parts = [{}, {}, {}];
	normalize(ps, chunk);
	if (chunk.size <= 2) {
		sort_tiny(ps, chunk);
		return;
	}
	split_chunk(ps, chunk, parts);
	sort_chunk(ps, parts[0]);
	sort_chunk(ps, parts[1]);
	sort_chunk(ps, parts[2]);
}

function quick_sort(ps) {
	if (ps.a.size <= 3)
		sort_small(ps);
	else {
		assign_indices(ps.a);
		const all = { loc: LOC.TOP_A, size: ps.a.size, lo: 0 };
		sort_chunk(ps, all);
	}
}

/* ---------------- main.c ---------------- */

/* Runs push_swap like the shell does: argv[0] is the program name. */
/* Returns { code, out, err, ops, stats, strategy, regime }.        */
function ps_main(argv) {
	IO = { out: '', err: '' };
	const ps = new_ps();
	let ops = [];
	const result = (code) => ({
		code: code, out: IO.out, err: IO.err, ops: ops,
		stats: ps.stats, strategy: ps.strategy, regime: ps.regime
	});
	try {
		stack_init(ps.a);
		stack_init(ps.b);
		ps.strategy = STRATEGY.ADAPTIVE;
		const args = { argc: argv.length, argv: argv };
		read_flags(args, ps);
		if (!parse_arguments(ps.a, args.argc, args.argv)) {
			ft_putstr_fd('Error\n', 2);
			return result(1);
		}
		if (ps.a.size === 0)
			return result(0);
		measure_disorder(ps);
		sort_stack(ps);
		ops = ps.ops.slice();
		flush_ops(ps);
		if (ps.bench)
			print_bench(ps);
		free_all(ps);
		return result(0);
	}
	catch (error) {
		if (error instanceof ExitCalled)
			return result(error.code);
		throw error;
	}
}

/* ---------------- bonus: read_op_bonus.c ---------------- */

/* stdin = { data, pos }: what the program can read with read(0, ...). */
function c_read(stdin) {
	if (stdin.pos < stdin.data.length)
		return { r: 1, c: stdin.data[stdin.pos++] };
	return { r: 0, c: '' };
}

/* line = { text }: the same as the char line[5] buffer in C. */
function read_line(stdin, line) {
	let len = 0;
	let text = '';
	let rd = c_read(stdin);
	while (rd.r === 1 && rd.c !== '\n') {
		if (len === 4)
			return -1;
		text += rd.c;
		len++;
		rd = c_read(stdin);
	}
	line.text = text;
	if (rd.r < 0 || (rd.r === 0 && len > 0))
		return -1;
	if (rd.r === 0)
		return 0;
	return 1;
}

function same_text(left, right) {
	return same_word(left, right);
}

function parse_op(line) {
	let op = 0;
	while (op < OP.COUNT) {
		if (same_text(line, op_name(op)))
			return op;
		op++;
	}
	return OP.NONE;
}

/* ---------------- bonus: apply_op_bonus.c ---------------- */

function apply_op(a, b, op) {
	if (op === OP.SA || op === OP.SS) stack_swap(a);
	if (op === OP.SB || op === OP.SS) stack_swap(b);
	if (op === OP.PA) stack_send(b, a);
	if (op === OP.PB) stack_send(a, b);
	if (op === OP.RA || op === OP.RR) stack_rotate(a);
	if (op === OP.RB || op === OP.RR) stack_rotate(b);
	if (op === OP.RRA || op === OP.RRR) stack_reverse_rotate(a);
	if (op === OP.RRB || op === OP.RRR) stack_reverse_rotate(b);
}

/* ---------------- bonus: checker_bonus.c ---------------- */

function finish(a, b, msg, fd) {
	stack_clear(a);
	stack_clear(b);
	ft_putstr_fd(msg, fd);
	if (fd === 2)
		return 1;
	return 0;
}

function run_ops(a, b, stdin) {
	const line = { text: '' };
	let status = read_line(stdin, line);
	while (status === 1) {
		const op = parse_op(line.text);
		if (op === OP.NONE)
			return -1;
		apply_op(a, b, op);
		status = read_line(stdin, line);
	}
	return status;
}

/* Runs the checker: argv like the shell, stdin_text like the pipe. */
function checker_main(argv, stdin_text) {
	IO = { out: '', err: '' };
	const a = new_stack();
	const b = new_stack();
	const stdin = { data: stdin_text, pos: 0 };
	const done = (code) => ({ code: code, out: IO.out, err: IO.err });
	stack_init(a);
	stack_init(b);
	if (argv.length < 2)
		return done(0);
	if (!parse_arguments(a, argv.length, argv))
		return done(finish(a, b, 'Error\n', 2));
	if (run_ops(a, b, stdin) === -1)
		return done(finish(a, b, 'Error\n', 2));
	if (stack_is_sorted(a) && b.size === 0)
		return done(finish(a, b, 'OK\n', 1));
	return done(finish(a, b, 'KO\n', 1));
}

/* ---------------- call hook ---------------- */

/* Names of all C functions of the engine. ps_main is main in main.c  */
/* and checker_main is main in checker_bonus.c.                       */
const ENGINE_FUNCTIONS = [
	'ps_main', 'read_flags', 'same_word', 'strategy_value', 'count_mistakes',
	'measure_disorder', 'disorder_regime', 'sort_stack', 'strategy_name',
	'regime_complexity', 'print_disorder', 'total_ops', 'print_bench',
	'inverse_of', 'merge_of', 'grow', 'record_op', 'op_name', 'flush_ops',
	'exit_error', 'free_all', 'stack_init', 'stack_push', 'stack_pop',
	'stack_send', 'stack_swap', 'stack_push_bottom', 'stack_pop_bottom',
	'stack_rotate', 'stack_reverse_rotate', 'stack_clear', 'stack_is_sorted',
	'stack_contains', 'node_new', 'op_sa', 'op_sb', 'op_ss', 'op_pa', 'op_pb',
	'op_ra', 'op_rb', 'op_rr', 'op_rra', 'op_rrb', 'op_rrr', 'parse_magnitude',
	'parse_int', 'append_token', 'append_argument', 'parse_arguments',
	'free_tokens', 'split_whitespace', 'allocate_words', 'word_len',
	'free_words', 'ft_split', 'ft_strlen', 'ft_substr', 'ft_putstr_fd',
	'ft_putnbr_fd', 'sort_three', 'sort_small', 'find_min', 'sort_five',
	'rotation_start', 'is_reversed', 'sort_reversed', 'sort_shape',
	'rotate_stack', 'insert_one', 'find_smallest', 'push_unkept', 'simple_sort',
	'rotation', 'insert_target', 'total_cost', 'cheapest_insert', 'lis_lengths',
	'copy_ranks', 'mark_nodes', 'mark_lis', 'assign_indices',
	'forward_is_cheaper', 'node_position', 'bring_to_top', 'window_width',
	'push_window', 'chunk_sort', 'find_rank', 'cost_of', 'pull_max', 'normalize',
	'sort_tiny', 'sort_chunk', 'quick_sort', 'destinations', 'init_part',
	'split_chunk', 'node_at', 'move_node', 'read_line', 'same_text', 'parse_op',
	'apply_op', 'finish', 'run_ops', 'checker_main'
];

/* Wraps every function: when HOOK.on is true, each call is reported. */
/* Global function names are properties of globalThis, so the inner   */
/* calls also go through the wrapper.                                 */
(function wrap_all() {
	for (const name of ENGINE_FUNCTIONS) {
		const fn = globalThis[name];
		if (typeof fn !== 'function')
			throw new Error('engine: missing function ' + name);
		globalThis[name] = function (a, b, c, d) {
			if (!HOOK.on)
				return fn(a, b, c, d);
			HOOK.enter(name, [a, b, c, d]);
			try {
				return fn(a, b, c, d);
			}
			finally {
				HOOK.exit(name);
			}
		};
	}
})();
