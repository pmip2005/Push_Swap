/*
 * validar.js - checks that js/engine.js gives exactly the same output as
 * the real C programs (stdout, stderr and exit code).
 *
 * Use:  node tools/validar.js [project folder, default: ..]
 *       (the folder where push_swap and checker were built with make bonus)
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { spawnSync } = require('child_process');

const here = path.join(__dirname, '..');
const project = path.resolve(process.argv[2] || path.join(here, '..'));
const context = vm.createContext({ console });
vm.runInContext(fs.readFileSync(path.join(here, 'js', 'engine.js'), 'utf8'), context,
	{ filename: 'engine.js' });

let seed = 12345;
function random() {
	seed = (seed * 1103515245 + 12345) % 2147483648;
	return seed / 2147483648;
}
function sample(count, low, high) {
	const set = new Set();
	while (set.size < count)
		set.add(Math.floor(low + random() * (high - low)));
	return [...set].map(String);
}

function run_c(binary, args, input) {
	const result = spawnSync(path.join(project, binary), args,
		{ input: input || '', encoding: 'utf8', maxBuffer: 1 << 26 });
	return { code: result.status, out: result.stdout, err: result.stderr };
}

let checked = 0;
let failed = 0;
function compare(what, c, js) {
	checked++;
	if (c.code === js.code && c.out === js.out && c.err === js.err)
		return;
	failed++;
	if (failed <= 5) {
		console.log('DIFFERENT: ' + what);
		console.log('  C : ', JSON.stringify(c).slice(0, 300));
		console.log('  JS: ', JSON.stringify(js).slice(0, 300));
	}
}

function check_push_swap(args) {
	const js = context.ps_main(['./push_swap', ...args]);
	compare('push_swap ' + args.join(' ').slice(0, 80), run_c('push_swap', args),
		{ code: js.code, out: js.out, err: js.err });
}

function check_checker(args, input) {
	const js = context.checker_main(['./checker', ...args], input);
	compare('checker ' + args.join(' ').slice(0, 60) + ' <<< ' + JSON.stringify(input).slice(0, 40),
		run_c('checker', args, input), js);
}

const OPS = ['sa', 'sb', 'ss', 'pa', 'pb', 'ra', 'rb', 'rr', 'rra', 'rrb', 'rrr'];
const flags = [[], ['--simple'], ['--medium'], ['--complex'], ['--adaptive'], ['--bench'],
	['--bench', '--complex'], ['--medium', '--bench']];

/* 1. random inputs, every strategy, many sizes */
for (const size of [1, 2, 3, 4, 5, 6, 7, 10, 20, 50, 100, 500])
	for (const f of flags)
		for (let k = 0; k < (size >= 100 ? 2 : 6); k++)
			check_push_swap([...f, ...sample(size, -1000, 1000)]);

/* 2. special shapes: sorted, reversed, rotated, almost sorted */
for (const size of [6, 10, 100, 500]) {
	const sorted = Array.from({ length: size }, (_, i) => String(i * 3 - 7));
	const shapes = [sorted, [...sorted].reverse(),
		[...sorted.slice(size / 3), ...sorted.slice(0, size / 3)]];
	const near = [...sorted];
	for (let k = 0; k < size / 10; k++) {
		const i = Math.floor(random() * size);
		const j = Math.floor(random() * size);
		[near[i], near[j]] = [near[j], near[i]];
	}
	shapes.push(near);
	for (const shape of shapes)
		for (const f of flags)
			check_push_swap([...f, ...shape]);
}

/* 3. errors and strange arguments */
const strange = [[], [''], [' '], ['1', '1'], ['2147483647', '-2147483648'],
	['2147483648'], ['-2147483649'], ['+5', '-0', '3'], ['1 2', '3'], ['\t4\n5 6'],
	['--simple', '--simple', '1'], ['--bench', '--bench', '2', '1'], ['--fast', '1'],
	['1', '--simple'], ['--complex'], ['--bench'], ['12a'], ['-'], ['+'], ['00012', '3'],
	['99999999999999999999'], ['--medium', '--bench', '3 2 1']];
for (const args of strange)
	check_push_swap(args);

/* 4. checker: output of push_swap, random lines, bad lines */
for (let k = 0; k < 200; k++) {
	const values = sample(1 + Math.floor(random() * 8), 0, 100);
	let input = '';
	const count = Math.floor(random() * 20);
	for (let i = 0; i < count; i++)
		input += OPS[Math.floor(random() * 11)] + '\n';
	check_checker(values, input);
}
for (const size of [3, 10, 100]) {
	const values = sample(size, -500, 500);
	const ops = context.ps_main(['./push_swap', ...values]).out;
	check_checker(values, ops);
	check_checker(values, ops + 'sa\n');
}
for (const input of ['', '\n', 'sa', 'sa\nsa', ' sa\n', 'sa \n', 'rrrr\n', 'SA\n', 'foo\n', 'pb\npa\n'])
	check_checker(['2', '1', '3'], input);
check_checker([], 'sa\n');
check_checker(['1', 'x'], '');

console.log(failed === 0
	? 'OK: ' + checked + ' cases, the JavaScript engine is equal to the C programs.'
	: 'FAILED: ' + failed + ' of ' + checked + ' cases are different.');
process.exit(failed === 0 ? 0 : 1);
