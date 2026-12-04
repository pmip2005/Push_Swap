/*
 * testar_tracos.js - runs every trace with its default input and all its
 * presets, and checks that:
 *   - every C function of the project has a page (catalog entry);
 *   - every step points to a real line of its C function;
 *   - no trace throws an error.
 *
 * Use:  node tools/testar_tracos.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const here = path.join(__dirname, '..');
const context = vm.createContext({ console });
for (const file of ['i18n.js', 'i18n_traces.js', 'sources.js', 'engine.js', 'tracer.js', 'traces_core.js', 'traces_sort.js', 'catalog.js', 'catalog_en.js'])
	vm.runInContext(fs.readFileSync(path.join(here, 'js', file), 'utf8'), context, { filename: file });

const result = vm.runInContext(`(() => {
	const problems = [];
	let steps = 0;
	let runs = 0;
	/* 1. every function definition of every .c file must have an entry */
	for (const file of Object.keys(SOURCES)) {
		if (!file.endsWith('.c'))
			continue;
		for (const line of SOURCES[file].split('\\n')) {
			const m = /^[a-z_][a-z_ \\t]*[ \\t*]+([a-z_0-9]+)\\(/.exec(line);
			if (!m || line.trim().endsWith(';'))
				continue;
			const found = CATALOG.some(e => e.file === file && (e.cname || e.id) === m[1]);
			if (!found)
				problems.push('no page for ' + file + ': ' + m[1]);
		}
	}
	/* 2. run every trace with every input */
	for (const entry of CATALOG) {
		if (!functionSource(entry.file, entry.cname || entry.id))
			problems.push(entry.id + ': C function not found in ' + entry.file);
		for (const input of [entry.input, ...(entry.presets || [])]) {
			const r = runTrace(entry, input);
			runs++;
			if (r.error)
				problems.push(entry.id + ' [' + JSON.stringify(input) + ']: ' + r.error);
			if (!r.steps.length)
				problems.push(entry.id + ' [' + JSON.stringify(input) + ']: no steps');
			for (const s of r.steps) {
				steps++;
				if (s.line < 0) {
					problems.push(entry.id + ': line not found: ' + JSON.stringify(s.ref));
					break;
				}
			}
		}
	}
	/* 3. English: every entry has English text and no trace text stays in Portuguese */
	setLang('en');
	const pt = /[ãõçáéíóúâêôà]|\b(não|para|com|uma|que|dos|das|já|mais|menos|fica|vai|está|ainda|nós|nó|tem|sem)\b/i;
	const left = new Set();
	for (const entry of CATALOG) {
		for (const f of ['help', 'tech', 'hard'])
			if (!CATALOG_EN[entry.id] || !CATALOG_EN[entry.id][f])
				problems.push(entry.id + ': no English ' + f);
		for (const input of [entry.input, ...(entry.presets || [])]) {
			const r = runTrace(entry, input);
			for (const s of r.steps) {
				const texts = [s.note, ...s.vars.flat(), ...Object.values(s.marks).flat(), JSON.stringify(s.extra.legend || ''),
					JSON.stringify(s.extra.table ? s.extra.table.head : ''), ...(s.extra.arrays || []).map(a => a.name)];
				for (const t of texts)
					if (typeof t === 'string' && pt.test(t) && !/"[^"]*[ãõçéíóú][^"]*"/.test(t))
						left.add(entry.id + ': ' + t);
			}
		}
	}
	for (const t of left)
		problems.push('not translated: ' + t);
	setLang('pt');
	return { problems, steps, runs, functions: CATALOG.length };
})()`, context);

for (const p of result.problems.slice(0, 120))
	console.log('PROBLEM: ' + p);
console.log(result.functions + ' functions, ' + result.runs + ' runs, ' + result.steps + ' steps, '
	+ result.problems.length + ' problems.');
process.exit(result.problems.length ? 1 : 0);
