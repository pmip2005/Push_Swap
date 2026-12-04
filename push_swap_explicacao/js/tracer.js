/*
 * tracer.js - runs a "trace": a step by step copy of one C function.
 *
 * A trace is a generator function in traces_*.js. At each C line it does
 * `yield ctx.at('text of the C line', { variables }, 'note')`. The tracer
 * finds that line in the real C file (SOURCES) and saves a photo of the
 * state (stacks, pointers, output) so the page can go forward and back.
 */
'use strict';

const TRACES = {};
const STEP_LIMIT = 4000;

/* Finds one C function in a file. Returns the lines and where it starts. */
function functionSource(file, name) {
	const text = SOURCES[file];
	if (!text)
		return null;
	const lines = text.split('\n');
	const head = new RegExp('^[a-z_][a-z_ \\t]*[ \\t*]+' + name + '\\(');
	let start = -1;
	for (let i = 0; i < lines.length; i++) {
		if (head.test(lines[i]) && !lines[i].trim().endsWith(';')) {
			start = i;
			break;
		}
	}
	if (start < 0)
		return null;
	let end = start;
	while (end < lines.length && lines[end] !== '}')
		end++;
	let doc = start;
	while (doc > 0 && lines[doc - 1].startsWith('/*'))
		doc--;
	return { file: file, name: name, doc: doc, start: start, end: end, lines: lines };
}

/* Finds the line of a step: ref is 'text' or ['text', n] (n-th time). */
function resolveLine(ref, src) {
	if (!src || ref === null || ref === undefined)
		return -1;
	const text = Array.isArray(ref) ? ref[0] : ref;
	let nth = Array.isArray(ref) ? ref[1] : 1;
	for (let i = src.start; i <= src.end; i++) {
		if (src.lines[i].includes(text) && --nth === 0)
			return i;
	}
	return -1;
}

function isNode(v) {
	return v !== null && typeof v === 'object' && 'value' in v && 'above' in v;
}

function isStack(v) {
	return v !== null && typeof v === 'object' && 'top' in v && 'size' in v;
}

function nodeName(n) {
	if (n === null || n === undefined)
		return 'NULL';
	if (n === '??')
		return L('lixo', 'garbage');
	return L('nó ', 'node ') + n.value;
}

/* Changes any value into the text that the variables table shows. */
function formatValue(v) {
	if (v === null || v === undefined)
		return 'NULL';
	if (typeof v === 'object' && v.__raw !== undefined)
		return v.__raw;
	if (v === '??')
		return L('?? (lixo)', '?? (garbage)');
	if (isNode(v))
		return '→ ' + nodeName(v);
	if (isStack(v))
		return '{ top: ' + nodeName(v.top) + ', bottom: ' + nodeName(v.bottom) + ', size: ' + v.size + ' }';
	if (typeof v === 'string')
		return JSON.stringify(v);
	if (typeof v === 'boolean')
		return v ? '1' : '0';
	if (Array.isArray(v))
		return '[' + v.map(formatValue).join(', ') + ']';
	if (typeof v === 'object' && 'loc' in v && 'size' in v)
		return '{ loc: ' + LOC_NAMES[v.loc] + ', size: ' + v.size + ', lo: ' + v.lo + ' }';
	return String(v);
}

/* A node seen from the page: a small plain copy. */
function nodePhoto(n) {
	return { id: n.id, v: n.value, r: n.index, k: n.keep };
}

function stackPhoto(stack) {
	const list = [];
	let n = stack.top;
	let guard = 0;
	while (n && n !== '??' && guard++ < 1000) {
		list.push(nodePhoto(n));
		n = n.below;
	}
	return list;
}

/* Photo of the pointers: every node we can reach, with above/below. */
function linksPhoto(stacks, vars) {
	const seen = new Map();
	const add = (n) => {
		if (!n || n === '??' || !isNode(n) || seen.has(n.id))
			return;
		seen.set(n.id, n);
		add(n.above);
		add(n.below);
	};
	const out = [];
	for (const name of Object.keys(stacks)) {
		const s = stacks[name];
		add(s.top);
		add(s.bottom);
		out.push({
			name: name, top: s.top === '??' ? '??' : (s.top ? s.top.id : null),
			bottom: s.bottom === '??' ? '??' : (s.bottom ? s.bottom.id : null),
			size: s.size, order: stackPhoto(s).map(p => p.id)
		});
	}
	for (const key of Object.keys(vars || {}))
		if (isNode(vars[key]))
			add(vars[key]);
	const nodes = {};
	for (const [id, n] of seen) {
		const f = (x) => (x === '??' ? '??' : (x ? x.id : null));
		nodes[id] = { id: id, v: n.value, r: n.index, above: f(n.above), below: f(n.below) };
	}
	return { stacks: out, nodes: nodes };
}

/* Makes the "ctx" object that a trace uses. */
function makeCtx() {
	const ctx = { mode: 'plain', ps: null, stacks: null, io: false };

	ctx.raw = (text) => ({ __raw: text });

	/* Use a t_ps: the page shows stacks A and B and the ops buffer. */
	ctx.usePs = (ps) => {
		ctx.mode = 'ps';
		ctx.ps = ps;
		return ps;
	};

	/* Use plain t_stack values: the page shows every pointer. */
	ctx.useStacks = (stacks) => {
		ctx.mode = 'links';
		ctx.stacks = stacks;
		return stacks;
	};

	ctx.useIO = () => {
		ctx.io = true;
		IO = { out: '', err: '' };
	};

	/* Makes a t_ps from "A | B | ops". Ranks go from 0 for the smallest */
	/* value of A and B together, like assign_indices on all numbers.     */
	ctx.psFrom = (text, opts) => {
		opts = opts || {};
		const parts = String(text || '').split('|');
		const ps = new_ps();
		const a = parseNumbers(parts[0]);
		const b = parseNumbers(parts[1]);
		for (const v of a)
			stack_push_bottom(ps.a, node_new(v));
		for (const v of b)
			stack_push_bottom(ps.b, node_new(v));
		if (opts.ranks !== false) {
			const all = [...a, ...b].sort((x, y) => x - y);
			for (const s of [ps.a, ps.b])
				for (let n = s.top; n; n = n.below)
					n.index = all.indexOf(n.value);
		}
		if (opts.ops && parts[2])
			ps.ops = parseOps(parts[2]);
		return ctx.usePs(ps);
	};

	/* Saves one step. */
	ctx.at = (ref, vars, note, extra) => {
		vars = vars || {};
		const step = { ref: ref, note: note || '', vars: [], marks: {}, extra: extra || {} };
		for (const key of Object.keys(vars)) {
			const v = vars[key];
			step.vars.push([key, formatValue(v)]);
			if (isNode(v)) {
				if (!step.marks[v.id])
					step.marks[v.id] = [];
				step.marks[v.id].push(key);
			}
		}
		if (ctx.mode === 'ps' && ctx.ps) {
			step.a = stackPhoto(ctx.ps.a);
			step.b = stackPhoto(ctx.ps.b);
			step.ops = ctx.ps.ops.map(op_name);
		}
		else if (ctx.mode === 'links' && ctx.stacks)
			step.links = linksPhoto(ctx.stacks, vars);
		if (ctx.io)
			step.io = { out: IO.out, err: IO.err };
		return step;
	};
	return ctx;
}

/* Reads numbers from text: "3 1 2" or "3, 1, 2". */
function parseNumbers(text) {
	return String(text || '').trim().split(/[\s,]+/).filter(Boolean).map(Number)
		.filter(n => Number.isFinite(n));
}

/* Reads operation names: "ra pb sa". */
function parseOps(text) {
	return String(text || '').trim().split(/[\s,]+/).filter(Boolean)
		.map(name => OP_NAMES.indexOf(name)).filter(op => op >= 0);
}

/* Splits a command line like the shell: spaces, and "quotes" or 'quotes'. */
function shellSplit(text) {
	const out = [];
	const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
	let m;
	while ((m = re.exec(text)) !== null)
		out.push(m[1] !== undefined ? m[1] : (m[2] !== undefined ? m[2] : m[3]));
	return out;
}

/* Changes \n, \t, \v, \f, \r written as text into the real characters. */
function unescapeText(text) {
	return String(text).replace(/\\([ntvfr0\\])/g, (all, c) =>
		({ n: '\n', t: '\t', v: '\v', f: '\f', r: '\r', '0': '\0', '\\': '\\' })[c]);
}

/* Shows one character in a box: special characters get a name. */
function charLabel(c) {
	if (c === undefined || c === '\0')
		return '\\0';
	const names = { ' ': '␠', '\t': '\\t', '\n': '\\n', '\v': '\\v', '\f': '\\f', '\r': '\\r' };
	return names[c] || c;
}

/* A C string as an array of boxes, with the final '\0'. */
function charArray(name, text, ptr, hl) {
	return { name: name, data: [...text].map(charLabel).concat(['\\0']), ptr: ptr || {}, hl: hl || {} };
}

/* Runs the trace of one function with this input. */
function runTrace(entry, input) {
	const src = functionSource(entry.file, entry.cname || entry.id);
	const ctx = makeCtx();
	const result = { src: src, steps: [], error: null, truncated: false };
	const trace = TRACES[entry.id];
	if (!trace) {
		result.error = L('Sem traço para ', 'No trace for ') + entry.id;
		return result;
	}
	const savedIO = IO;
	try {
		for (const step of trace(ctx, input)) {
			step.line = resolveLine(step.ref, src);
			result.steps.push(step);
			if (result.steps.length >= STEP_LIMIT) {
				result.truncated = true;
				break;
			}
		}
	}
	catch (error) {
		result.error = error && error.message ? error.message : String(error);
	}
	IO = savedIO;
	if (LANG === 'en') {
		for (const step of result.steps) {
			step.note = tr(step.note);
			step.vars = step.vars.map(([k, v]) => [tr(k), tr(v)]);
			for (const id of Object.keys(step.marks))
				step.marks[id] = step.marks[id].map(tr);
			step.extra = trDeep(step.extra);
			if (step.links)
				step.links.stacks.forEach(s => { s.name = tr(s.name); });
		}
	}
	return result;
}
