/*
 * lab.js - the lab: runs the whole push_swap (the JS engine, equal to
 * the C program), animates the result, checks it with the checker and
 * compares the strategies.
 */
'use strict';

const LAB = {};

/* Simple random numbers that can be repeated with the same seed. */
LAB.rng = (seed) => () => {
	seed = (seed * 1103515245 + 12345) % 2147483648;
	return seed / 2147483648;
};

/* Makes n distinct numbers with a given shape. */
LAB.generate = (n, shape, seed) => {
	const rnd = LAB.rng(seed || Date.now() % 100000);
	const values = new Set();
	while (values.size < n)
		values.add(Math.floor(rnd() * n * 20) - n * 10);
	let list = [...values].sort((a, b) => a - b);
	const swapRandom = (k) => {
		for (let s = 0; s < k; s++) {
			const i = Math.floor(rnd() * n);
			const j = Math.floor(rnd() * n);
			[list[i], list[j]] = [list[j], list[i]];
		}
	};
	if (shape === 'random') {
		for (let i = n - 1; i > 0; i--) {
			const j = Math.floor(rnd() * (i + 1));
			[list[i], list[j]] = [list[j], list[i]];
		}
	}
	else if (shape === 'near')
		swapRandom(Math.max(1, n / 12));
	else if (shape === 'medium') {
		swapRandom(Math.max(1, Math.floor(n / 5)));
		for (let s = 0; s < n; s++) {
			const i = Math.floor(rnd() * n);
			const j = Math.min(n - 1, i + 1 + Math.floor(rnd() * 3));
			[list[i], list[j]] = [list[j], list[i]];
		}
	}
	else if (shape === 'rotated') {
		const k = 1 + Math.floor(rnd() * Math.max(1, n - 1));
		list = list.slice(k).concat(list.slice(0, k));
	}
	else if (shape === 'reversed')
		list.reverse();
	return list;
};

/* Black or white text, whichever reads better on hsl(hue, 72%, light%). */
LAB.textOn = (hue, light) => {
	const s = 0.72;
	const l = light / 100;
	const k = (n) => (n + hue / 30) % 12;
	const a = s * Math.min(l, 1 - l);
	const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
	const lin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
	const y = 0.2126 * lin(f(0)) + 0.7152 * lin(f(8)) + 0.0722 * lin(f(4));
	return (y + 0.05) / 0.05 > 1.05 / (y + 0.05) ? '#000000' : '#ffffff';
};

/* Grade of the 42 subject for 100 and 500 numbers. */
LAB.rate = (n, ops) => {
	const t = (pt, en) => L(pt, en);
	if (n === 100)
		return ops < 700 ? [t('excelente', 'excellent'), 'good'] : ops < 1500 ? [t('bom', 'good'), 'ok'] : ops < 2000 ? [t('mínimo', 'minimum'), 'ok'] : [t('insuficiente', 'not enough'), 'bad'];
	if (n === 500)
		return ops < 5500 ? [t('excelente', 'excellent'), 'good'] : ops < 8000 ? [t('bom', 'good'), 'ok'] : ops < 12000 ? [t('mínimo', 'minimum'), 'ok'] : [t('insuficiente', 'not enough'), 'bad'];
	if (n <= 3)
		return ops <= 3 ? ['≤ 3 ✓', 'good'] : [t('demais', 'too many'), 'bad'];
	if (n === 5)
		return ops <= 12 ? ['≤ 12 ✓', 'good'] : [t('demais', 'too many'), 'bad'];
	return ['—', ''];
};

/* Applies one operation to two plain arrays (index 0 = top). */
LAB.apply = (A, B, op) => {
	const swap = (s) => { if (s.length > 1) [s[0], s[1]] = [s[1], s[0]]; };
	const rot = (s) => { if (s.length > 1) s.push(s.shift()); };
	const rrot = (s) => { if (s.length > 1) s.unshift(s.pop()); };
	switch (op) {
		case 'sa': swap(A); break;
		case 'sb': swap(B); break;
		case 'ss': swap(A); swap(B); break;
		case 'pa': if (B.length) A.unshift(B.shift()); break;
		case 'pb': if (A.length) B.unshift(A.shift()); break;
		case 'ra': rot(A); break;
		case 'rb': rot(B); break;
		case 'rr': rot(A); rot(B); break;
		case 'rra': rrot(A); break;
		case 'rrb': rrot(B); break;
		case 'rrr': rrot(A); rrot(B); break;
		default: break;
	}
};

LAB.shapes = () => [
	['random', L('aleatória', 'random')],
	['near', L('quase ordenada (pouca desordem)', 'almost sorted (low disorder)')],
	['medium', L('desordem média', 'medium disorder')],
	['rotated', L('ordenada mas rodada', 'sorted but rotated')],
	['reversed', L('invertida', 'reversed')]
];

LAB.state = { n: 100, shape: 'random', strat: '', nums: null };

LAB.mount = (box) => {
	const st = LAB.state;
	box.innerHTML = '<div class="lab">'
		+ '<div class="card lab-in"><div class="row">'
		+ '<label>' + L('Quantos', 'How many') + ' <input type="number" class="n" value="' + st.n + '" min="1" max="1000"></label>'
		+ '<span class="seg sizes">' + [5, 100, 500].map(v => '<button data-n="' + v + '">' + v + '</button>').join('') + '</span>'
		+ '<label>' + L('Forma', 'Shape') + ' <select class="shape">' + LAB.shapes().map(([v, t]) => '<option value="' + v + '"' + (v === st.shape ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'
		+ '<button class="gen">🎲 ' + L('Gerar', 'Generate') + '</button></div><div class="row">'
		+ '<label>' + L('Estratégia', 'Strategy') + ' <select class="strat">'
		+ [['', '--adaptive ' + L('(por omissão)', '(default)')], ['--simple', '--simple'], ['--medium', '--medium'], ['--complex', '--complex']]
			.map(([v, t]) => '<option value="' + v + '"' + (v === st.strat ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'
		+ '<button class="go primary">▶ ' + L('Executar push_swap', 'Run push_swap') + '</button>'
		+ '<button class="cmp">⚖ ' + L('Comparar as 4 estratégias', 'Compare the 4 strategies') + '</button></div>'
		+ '<textarea class="nums" rows="2" spellcheck="false" placeholder="' + L('números separados por espaço', 'numbers separated by spaces') + '"></textarea></div>'
		+ '<div class="lab-out"></div></div>';
	const $ = (s) => box.querySelector(s);
	let anim = null;

	const gen = () => {
		st.n = Math.max(1, Math.min(1000, Number($('.n').value) || 1));
		st.shape = $('.shape').value;
		$('.nums').value = LAB.generate(st.n, st.shape).join(' ');
		st.nums = $('.nums').value;
	};
	$('.gen').onclick = () => { gen(); $('.go').click(); };
	box.querySelectorAll('.sizes button').forEach(b => {
		b.onclick = () => { $('.n').value = b.dataset.n; gen(); $('.go').click(); };
	});
	$('.shape').onchange = () => { gen(); $('.go').click(); };
	$('.strat').onchange = () => { st.strat = $('.strat').value; $('.go').click(); };
	$('.nums').oninput = () => { st.nums = $('.nums').value; };

	const numbers = () => $('.nums').value.trim().split(/\s+/).filter(Boolean);
	const argsFor = (flag) => (flag ? [flag] : []).concat(['--bench']).concat(numbers());
	const countOps = (out) => (out ? out.trim().split('\n').filter(Boolean).length : 0);

	$('.go').onclick = () => {
		if (anim)
			anim.stop();
		const nums = numbers();
		const t0 = performance.now();
		const r = ps_main(['./push_swap', ...argsFor($('.strat').value)]);
		const ms = performance.now() - t0;
		const ops = r.out ? r.out.trim().split('\n').filter(Boolean) : [];
		const check = checker_main(['./checker', ...nums], r.out);
		const [rate, cls] = LAB.rate(nums.length, ops.length);
		const ok = check.out === 'OK\n';
		const out = $('.lab-out');
		out.innerHTML = '<div class="lab-grid">'
			+ '<div class="card stat"><div class="big cu">0</div>' + L('operações', 'operations') + '</div>'
			+ '<div class="card stat ' + cls + '"><div class="big">' + UI.esc(rate) + '</div>' + L('nota para ', 'grade for ') + nums.length + ' ' + L('números', 'numbers') + '</div>'
			+ '<div class="card stat ' + (ok ? 'good' : 'bad') + '"><div class="big">' + UI.esc((check.out || check.err).trim() || '—') + '</div>' + L('checker (bónus)', 'checker (bonus)') + '</div>'
			+ '<div class="card stat"><div class="big cms">0</div>' + L('tempo no browser', 'time in the browser') + '</div></div>'
			+ (r.code !== 0 || !nums.length ? '<div class="card warn">' + L('Saída: código ', 'Exit: code ') + r.code + ' — ' + UI.esc(r.err || L('(nada escrito)', '(nothing written)')) + '</div>' : '')
			+ '<div class="card anim"><div class="anim-ctrl">'
			+ '<button class="ap primary"></button><button class="as icon" title="' + L('uma operação', 'one operation') + ' (→)">▶|</button>'
			+ '<button class="ar icon" title="' + L('recomeçar', 'restart') + '">⏮</button>'
			+ '<input type="range" class="asc" min="0" value="0" aria-label="' + L('operação', 'operation') + '"><span class="ac"></span>'
			+ '<label class="speed">' + L('lento', 'slow') + ' <input type="range" class="asp" min="1" max="100" value="' + (ops.length > 2000 ? 72 : ops.length > 300 ? 58 : 30) + '"> ' + L('rápido', 'fast') + '</label></div>'
			+ '<div class="cv-wrap"><canvas class="cv"></canvas></div><div class="ops-strip"></div></div>'
			+ '<details class="card bench"><summary>stderr (--bench)</summary><pre class="err">' + UI.esc(r.err) + '</pre></details>';
		UI.countUp(out.querySelector('.cu'), ops.length, 700);
		UI.countUp(out.querySelector('.cms'), Number(ms.toFixed(1)), 700, ' ms');
		if (nums.length && r.code === 0)
			anim = LAB.animate(out.querySelector('.anim'), nums.map(Number), ops);
		box.labKeys = anim ? anim.keys : null;
	};

	$('.cmp').onclick = () => {
		if (anim)
			anim.stop();
		box.labKeys = null;
		const nums = numbers();
		const rows = [];
		for (const flag of ['', '--simple', '--medium', '--complex']) {
			const t0 = performance.now();
			const r = ps_main(['./push_swap', ...argsFor(flag)]);
			const ms = performance.now() - t0;
			const chk = checker_main(['./checker', ...nums], r.out);
			rows.push({ flag: flag || '--adaptive', regime: STRATEGY_NAMES[r.regime], n: countOps(r.out), check: (chk.out || chk.err).trim(), ms: ms });
		}
		const best = Math.min(...rows.map(r => r.n));
		const worst = Math.max(1, ...rows.map(r => r.n));
		const disorder = ps_main(['./push_swap', '--bench', ...nums]).err.split('\n')[0];
		$('.lab-out').innerHTML = '<div class="card"><h3>' + L('Comparação para ', 'Comparison for ') + nums.length + ' ' + L('números', 'numbers') + '</h3>'
			+ '<p class="muted">' + UI.esc(disorder) + '</p><div class="cmp-chart">'
			+ rows.map(r => '<div class="cmp-row' + (r.n === best ? ' best' : '') + '"><code>' + r.flag + '</code>'
				+ '<div class="cmp-track"><div class="cmp-bar" data-w="' + (r.n / worst) * 100 + '"></div></div>'
				+ '<b>' + r.n + '</b><span class="muted">' + UI.esc(r.regime) + ' · ' + UI.esc(r.check) + ' · ' + r.ms.toFixed(1) + ' ms</span></div>').join('')
			+ '</div><p class="muted">' + L('Com uma flag forçada não há atalhos (formas fáceis, ≤ 5). O adaptativo escolhe pela desordem: &lt; 20% Simple, &lt; 50% Medium, senão Complex.',
				'With a forced flag there are no shortcuts (easy shapes, ≤ 5). Adaptive chooses by the disorder: &lt; 20% Simple, &lt; 50% Medium, else Complex.') + '</p></div>';
		requestAnimationFrame(() => requestAnimationFrame(() => {
			box.querySelectorAll('.cmp-bar').forEach(b => { b.style.width = b.dataset.w + '%'; });
		}));
	};

	if (st.nums)
		$('.nums').value = st.nums;
	else
		gen();
	$('.go').click();
	box.labStop = () => anim && anim.stop();
};

/* Animation of the operations on a canvas: A on the left, B on the right.
 * With slow speed each operation is a smooth move (tween); with high speed
 * many operations are done per frame. */
LAB.animate = (box, numbers, ops) => {
	const cv = box.querySelector('.cv');
	const g = cv.getContext('2d');
	const n = numbers.length;
	const sorted = [...numbers].sort((a, b) => a - b);
	const rankOf = new Map(sorted.map((v, i) => [v, i]));
	const start = numbers.map(v => rankOf.get(v));
	let A = start.slice();
	let B = [];
	let k = 0;
	let raf = null;
	let tween = null;
	let lastT = 0;
	let carry = 0;
	let doneAt = 0;
	const scrub = box.querySelector('.asc');
	const strip = box.querySelector('.ops-strip');
	const playBtn = box.querySelector('.ap');
	scrub.max = ops.length;

	const css = (name, fallback) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
	let W = 0;
	let H = 0;
	const resize = () => {
		const dpr = window.devicePixelRatio || 1;
		W = cv.clientWidth || 900;
		H = Math.max(260, Math.min(460, Math.round(W * 0.42)));
		cv.style.height = H + 'px';
		cv.width = Math.round(W * dpr);
		cv.height = Math.round(H * dpr);
		g.setTransform(dpr, 0, 0, dpr, 0, 0);
	};

	const opsPerSec = () => 0.7 * Math.pow(1.088, Number(box.querySelector('.asp').value));

	/* Where each rank is: { s: 0 for A / 1 for B, i: row }. */
	const places = (a, b) => {
		const p = new Array(n);
		a.forEach((r, i) => { p[r] = { s: 0, i: i }; });
		b.forEach((r, i) => { p[r] = { s: 1, i: i }; });
		return p;
	};
	const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

	const draw = () => {
		const bg = css('--canvas-bg', '#fbfbff');
		const ink = css('--ink', '#223');
		const line = css('--line', '#dde');
		g.fillStyle = bg;
		g.fillRect(0, 0, W, H);
		const half = W / 2;
		const top = 30;
		const rowH = (H - top - 8) / Math.max(n, 1);
		const maxLen = half - 26;
		g.font = '600 13px system-ui, sans-serif';
		g.fillStyle = ink;
		g.fillText('A  (' + A.length + ')', 12, 19);
		g.fillText('B  (' + B.length + ')', half + 12, 19);
		g.fillStyle = line;
		g.fillRect(half - 1, 8, 2, H - 16);
		let now = places(A, B);
		let from = null;
		let t = 1;
		if (tween) {
			from = tween.from;
			t = ease(Math.min(1, tween.t));
		}
		const gap = rowH > 4 ? 1 : 0;
		for (let r = 0; r < n; r++) {
			const p = now[r];
			let x = (p.s ? half : 0) + 12;
			let y = top + p.i * rowH;
			let moving = false;
			if (from) {
				const q = from[r];
				const x0 = (q.s ? half : 0) + 12;
				const y0 = top + q.i * rowH;
				if (x0 !== x || y0 !== y) {
					moving = true;
					x = x0 + (x - x0) * t;
					y = y0 + (y - y0) * t;
				}
			}
			const len = Math.max(2, ((r + 1) / n) * maxLen);
			const hue = Math.round(255 - (r / Math.max(1, n - 1)) * 225);
			g.fillStyle = 'hsl(' + hue + ',72%,' + (moving ? 62 : 55) + '%)';
			const h = Math.max(1, rowH - gap);
			if (rowH >= 6) {
				g.beginPath();
				g.roundRect(x, y, len, h, Math.min(4, h / 2));
				g.fill();
				if (n <= 40) {
					g.fillStyle = LAB.textOn(hue, moving ? 62 : 55);
					g.font = '600 ' + Math.min(13, Math.floor(h * 0.7)) + 'px ui-monospace, monospace';
					g.fillText(String(sorted[r]), x + 6, y + h * 0.72);
				}
			}
			else
				g.fillRect(x, y, len, h);
			if (moving && rowH >= 3) {
				g.strokeStyle = ink;
				g.lineWidth = 1.5;
				g.strokeRect(x - 0.5, y - 0.5, len + 1, h + 1);
			}
		}
		const lastOp = tween ? tween.op : (k > 0 ? ops[k - 1] : '');
		if (lastOp && (tween || raf)) {
			g.font = '800 34px ui-monospace, monospace';
			g.textAlign = 'right';
			g.fillStyle = css('--accent', '#5b5bd6');
			g.globalAlpha = 0.85;
			g.fillText(lastOp, W - 16, 44);
			g.globalAlpha = 1;
			g.textAlign = 'left';
		}
		if (k === ops.length && B.length === 0 && A.every((v, i) => v === i)) {
			const age = doneAt ? (performance.now() - doneAt) / 900 : 1;
			g.globalAlpha = Math.max(0.15, 1 - age * 0.85);
			g.fillStyle = css('--good', '#1f9d55');
			g.font = '800 22px system-ui, sans-serif';
			g.textAlign = 'right';
			g.fillText('✓ ' + L('ordenado', 'sorted'), W - 16, H - 16);
			g.textAlign = 'left';
			g.globalAlpha = 1;
		}
		box.querySelector('.ac').textContent = k + ' / ' + ops.length;
		scrub.value = k;
		const lo = Math.max(0, k - 14);
		strip.innerHTML = ops.slice(lo, Math.min(ops.length, k + 14)).map((o, i) =>
			'<span class="op' + (lo + i === k - 1 ? ' last' : (lo + i < k ? ' done' : '')) + '">' + o + '</span>').join('');
	};

	const seek = (target) => {
		target = Math.max(0, Math.min(ops.length, target));
		if (target < k) {
			A = start.slice();
			B = [];
			k = 0;
		}
		while (k < target)
			LAB.apply(A, B, ops[k++]);
	};

	const label = () => { playBtn.textContent = raf ? '❚❚ ' + L('pausa', 'pause') : '▶ play'; };
	const stop = () => {
		if (raf)
			cancelAnimationFrame(raf);
		raf = null;
		tween = null;
		label();
		draw();
	};

	const frame = (t) => {
		const dt = Math.min(100, t - (lastT || t));
		lastT = t;
		const speed = opsPerSec();
		if (speed <= 30) {
			if (!tween) {
				if (k >= ops.length)
					return finish();
				const from = places(A, B);
				const op = ops[k];
				LAB.apply(A, B, op);
				k++;
				tween = { from: from, t: 0, op: op };
			}
			tween.t += dt / (1000 / speed);
			if (tween.t >= 1)
				tween = null;
		}
		else {
			carry += speed * dt / 1000;
			const steps = Math.floor(carry);
			carry -= steps;
			seek(k + steps);
			if (k >= ops.length)
				return finish();
		}
		draw();
		raf = requestAnimationFrame(frame);
	};
	const finish = () => {
		raf = null;
		tween = null;
		doneAt = performance.now();
		label();
		const fade = () => {
			draw();
			if (!raf && performance.now() - doneAt < 1000)
				requestAnimationFrame(fade);
		};
		fade();
	};
	const play = () => {
		if (raf)
			return stop();
		if (k >= ops.length)
			seek(0);
		lastT = 0;
		carry = 0;
		raf = requestAnimationFrame(frame);
		label();
	};
	const stepOne = () => {
		stop();
		if (k >= ops.length)
			return;
		const from = places(A, B);
		const op = ops[k];
		LAB.apply(A, B, op);
		k++;
		if (!UI.motion())
			return draw();
		const t0 = performance.now();
		const tick = (t) => {
			tween = { from: from, t: (t - t0) / 380, op: op };
			if (tween.t >= 1)
				tween = null;
			draw();
			if (tween && !raf)
				requestAnimationFrame(tick);
		};
		requestAnimationFrame(tick);
	};
	playBtn.onclick = play;
	box.querySelector('.as').onclick = stepOne;
	box.querySelector('.ar').onclick = () => { stop(); seek(0); draw(); };
	scrub.oninput = () => { stop(); seek(Number(scrub.value)); draw(); };
	const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => { resize(); draw(); }) : null;
	if (observer)
		observer.observe(cv);
	resize();
	draw();
	label();
	const keys = (e) => {
		const tag = e.target.tagName;
		if ((tag === 'INPUT' && e.target.type !== 'range') || tag === 'TEXTAREA' || tag === 'SELECT')
			return;
		if (e.key === ' ') { play(); e.preventDefault(); }
		else if (e.key === 'ArrowRight') { stepOne(); e.preventDefault(); }
	};
	return {
		stop: () => {
			stop();
			if (observer)
				observer.disconnect();
		},
		keys: keys
	};
};

/* A small checker playground: numbers + your own operations. */
LAB.mountChecker = (box) => {
	box.innerHTML = '<div class="chk"><div><label>' + L('Números (argumentos)', 'Numbers (arguments)') + '</label><input class="cn" value="3 2 1" spellcheck="false">'
		+ '<label>' + L('Operações (uma por linha, como no stdin)', 'Operations (one per line, like stdin)') + '</label>'
		+ '<textarea class="co" rows="6" spellcheck="false">sa\nrra\n</textarea>'
		+ '<div class="row"><button class="cr primary">' + L('Correr ./checker', 'Run ./checker') + '</button>'
		+ '<span class="seg">' + OP_NAMES.map(o => '<button class="cop" data-op="' + o + '">' + o + '</button>').join('') + '</span></div></div>'
		+ '<div class="chk-out"></div></div>';
	const $ = (s) => box.querySelector(s);
	const run = () => {
		const args = shellSplit($('.cn').value);
		const input = $('.co').value;
		const r = checker_main(['./checker', ...args], input);
		const text = (r.out + r.err).trim() || L('(nada escrito)', '(nothing written)');
		const A = args.map(Number);
		const B = [];
		const lines = input.split('\n').filter(Boolean);
		if (r.code === 0)
			lines.forEach(o => LAB.apply(A, B, o));
		const pill = (list) => list.map(v => '<span class="op">' + UI.esc(v) + '</span>').join('') || '<span class="muted">' + L('vazia', 'empty') + '</span>';
		$('.chk-out').innerHTML = '<div class="verdict ' + (r.out === 'OK\n' ? 'good' : 'bad') + '">' + UI.esc(text) + '</div>'
			+ '<div class="muted">' + L('código de saída ', 'exit code ') + r.code + '</div>'
			+ (r.code === 0 ? '<div class="chk-st"><b>A</b> ' + pill(A) + '</div><div class="chk-st"><b>B</b> ' + pill(B) + '</div>' : '');
		const v = $('.chk-out .verdict');
		if (UI.motion())
			v.animate([{ transform: 'scale(.85)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
	};
	$('.cr').onclick = run;
	$('.co').oninput = run;
	$('.cn').oninput = run;
	box.querySelectorAll('.cop').forEach(b => {
		b.onclick = () => {
			const t = $('.co');
			t.value = (t.value && !t.value.endsWith('\n') ? t.value + '\n' : t.value) + b.dataset.op + '\n';
			run();
		};
	});
	run();
};
