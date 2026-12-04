/*
 * views.js - small pieces of the page: C code with colors, the stacks,
 * the pointer view, arrays, tables, animations and the step by step
 * debugger.
 */
'use strict';

const UI = {};

UI.esc = (text) => String(text === undefined || text === null ? '' : text)
	.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

UI.el = (html) => {
	const t = document.createElement('template');
	t.innerHTML = html.trim();
	return t.content.firstElementChild;
};

/* Engine name -> page id (main of main.c is ps_main in the engine). */
UI.pageId = (name) => (name === 'ps_main' ? 'main' : name);

UI.fnName = (entry) => (entry.id === 'checker_main' ? 'main (checker)' : (entry.cname || entry.id));

UI.link = (id, label) => {
	const entry = CATALOG_BY_ID[id];
	return '<a class="fnlink" href="#/f/' + id + '" title="' + UI.esc(entry ? entry.file : '') + '">'
		+ UI.esc(label || (entry ? UI.fnName(entry) : id)) + '</a>';
};

/* ---------------- motion ---------------- */

UI.motion = () => !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

/* Positions of every element with data-key inside root. */
UI.snapshot = (root) => {
	const map = new Map();
	if (root)
		root.querySelectorAll('[data-key]').forEach(el => map.set(el.dataset.key, el.getBoundingClientRect()));
	return map;
};

/* FLIP: each element starts where it was before and slides to its new place. */
UI.flip = (root, before, ms) => {
	if (!root || !before || !before.size || !UI.motion() || !ms)
		return;
	root.querySelectorAll('[data-key]').forEach(el => {
		const old = before.get(el.dataset.key);
		const now = el.getBoundingClientRect();
		if (!old) {
			el.animate([{ opacity: 0, transform: 'scale(.8)' }, { opacity: 1, transform: 'none' }],
				{ duration: ms, easing: 'cubic-bezier(.2,.8,.2,1)' });
			return;
		}
		const dx = old.left - now.left;
		const dy = old.top - now.top;
		if (Math.abs(dx) < 1 && Math.abs(dy) < 1)
			return;
		const far = Math.abs(dx) > 40;
		el.animate([
			{ transform: 'translate(' + dx + 'px,' + dy + 'px)', zIndex: 5 },
			{ transform: 'translate(' + dx / 2 + 'px,' + (dy / 2 - (far ? 18 : 0)) + 'px) scale(' + (far ? 1.06 : 1) + ')', zIndex: 5, offset: 0.5 },
			{ transform: 'none', zIndex: 5 }
		], { duration: ms, easing: 'cubic-bezier(.3,.7,.2,1)' });
	});
};

/* A short message at the bottom of the screen. */
UI.toast = (text) => {
	let t = document.querySelector('.toast');
	if (!t) {
		t = document.createElement('div');
		t.className = 'toast';
		t.setAttribute('role', 'status');
		document.body.appendChild(t);
	}
	t.textContent = text;
	t.classList.remove('show');
	void t.offsetWidth;
	t.classList.add('show');
	clearTimeout(UI.toastTimer);
	UI.toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
};

/* Counts a number up from 0 (for the result cards). */
UI.countUp = (el, to, ms, suffix) => {
	suffix = suffix || '';
	if (!UI.motion() || !Number.isFinite(to)) {
		el.textContent = to + suffix;
		return;
	}
	const t0 = performance.now();
	const decimals = Number.isInteger(to) ? 0 : 1;
	const tick = (t) => {
		const k = Math.min(1, (t - t0) / ms);
		el.textContent = (to * (1 - Math.pow(1 - k, 3))).toFixed(decimals) + suffix;
		if (k < 1)
			requestAnimationFrame(tick);
	};
	requestAnimationFrame(tick);
};

/* ---------------- C code with colors ---------------- */

const C_KEYWORDS = new Set(['if', 'else', 'while', 'return', 'static', 'const', 'typedef', 'struct',
	'enum', 'void', 'int', 'char', 'long', 'size_t', 'sizeof', 'unsigned', 'for', 'include', 'define',
	'ifndef', 'endif']);
const C_FUNCS = new Set();
const C_TOKEN = /(\/\*.*?\*\/|\/\*.*$|^\s*\*.*$)|("(?:[^"\\]|\\.)*")|('(?:[^'\\]|\\.)*')|\b(\d+)\b|\b([A-Za-z_]\w*)\b/g;

UI.highlightC = (line) => {
	if (!C_FUNCS.size)
		for (const e of CATALOG)
			C_FUNCS.add(e.cname || e.id);
	let out = '';
	let last = 0;
	line.replace(C_TOKEN, (all, comment, str, chr, num, word, offset) => {
		out += UI.esc(line.slice(last, offset));
		last = offset + all.length;
		if (comment)
			out += '<span class="c-com">' + UI.esc(all) + '</span>';
		else if (str || chr)
			out += '<span class="c-str">' + UI.esc(all) + '</span>';
		else if (num)
			out += '<span class="c-num">' + all + '</span>';
		else if (C_KEYWORDS.has(word))
			out += '<span class="c-kw">' + word + '</span>';
		else if (/^t_\w+$/.test(word))
			out += '<span class="c-type">' + word + '</span>';
		else if (C_FUNCS.has(word) && word !== 'main')
			out += '<a class="c-fn" href="#/f/' + word + '">' + word + '</a>';
		else if (/^[A-Z][A-Z_0-9]+$/.test(word))
			out += '<span class="c-const">' + word + '</span>';
		else
			out += UI.esc(word);
		return all;
	});
	out += UI.esc(line.slice(last));
	return out;
};

/* A whole block of C code (lines from..to of a file). */
UI.codeBlock = (file, from, to, opts) => {
	opts = opts || {};
	const lines = SOURCES[file].split('\n');
	let html = '<div class="code">';
	for (let i = from; i <= to && i < lines.length; i++) {
		const cls = (opts.current === i ? ' cur' : '') + (opts.seen && opts.seen.has(i) ? ' seen' : '');
		html += '<div class="ln' + cls + '" data-line="' + i + '"><span class="no">' + (i + 1) + '</span><span class="tx">'
			+ UI.highlightC(lines[i]) + '</span></div>';
	}
	return html + '</div>';
};

/* ---------------- stacks (t_ps view) ---------------- */

UI.cell = (node, marks, color, total) => {
	const width = total ? Math.round(((node.r + 1) / total) * 100) : 0;
	const tags = (marks || []).map(m => '<span class="mark">' + UI.esc(m) + '</span>').join('');
	return '<div class="cell ' + (color || '') + (node.k ? ' keep' : '') + '" data-key="n' + node.id + '">'
		+ '<div class="marks">' + tags + '</div>'
		+ '<div class="box"><span class="bar" style="width:' + width + '%"></span><b>' + UI.esc(node.v) + '</b>'
		+ (node.r >= 0 ? '<i>r' + node.r + '</i>' : '') + (node.k ? '<em>★</em>' : '') + '</div></div>';
};

UI.stacksView = (step, prev) => {
	const total = step.a.length + step.b.length;
	const color = step.extra.color || {};
	const col = (name, list) => {
		let html = '<div class="stack"><div class="stack-title">' + name + ' <small>size ' + list.length + '</small></div>'
			+ '<div class="cells"><div class="stack-cap">' + L('topo', 'top') + '</div>';
		if (!list.length)
			html += '<div class="empty">' + L('vazia', 'empty') + '</div>';
		list.forEach(n => { html += UI.cell(n, step.marks[n.id], color[n.id], total); });
		return html + '<div class="stack-cap">' + L('fundo', 'bottom') + '</div></div></div>';
	};
	let html = '<div class="stacks">' + col('A', step.a) + col('B', step.b) + '</div>';
	if (step.extra.legend)
		html += UI.legend(step.extra.legend);
	if (step.ops) {
		const shown = step.ops.slice(-36);
		const grew = prev && prev.ops && step.ops.length > prev.ops.length;
		const lost = prev && prev.ops && step.ops.length < prev.ops.length ? prev.ops.length - step.ops.length : 0;
		html += '<div class="opsbuf"><span class="lbl">buffer ps-&gt;ops (' + step.ops.length + ')</span>'
			+ (step.ops.length > shown.length ? '<span class="op more">…</span>' : '')
			+ shown.map((o, i) => '<span class="op' + (i === shown.length - 1 ? ' last' + (grew ? ' pop' : '') : '') + '">' + o + '</span>').join('')
			+ (lost ? '<span class="op gone">−' + lost + '</span>' : '')
			+ '</div>';
	}
	return html;
};

UI.legend = (legend) => '<div class="legend">' + Object.keys(legend)
	.map(k => '<span><i class="sw ' + k + '"></i>' + UI.esc(legend[k]) + '</span>').join('') + '</div>';

/* ---------------- pointers (t_stack with above/below) ---------------- */

UI.ptr = (id, nodes) => {
	if (id === null || id === undefined)
		return '<span class="null">NULL</span>';
	if (id === '??')
		return '<span class="trash">' + L('lixo', 'garbage') + '</span>';
	return '<span class="pt">' + L('nó ', 'node ') + UI.esc(nodes[id] ? nodes[id].v : '?') + '</span>';
};

UI.linksView = (step) => {
	const links = step.links;
	const used = new Set();
	let html = '<div class="links">';
	for (const s of links.stacks) {
		html += '<div class="lstack"><div class="lhead"><b>' + UI.esc(s.name) + '</b> (t_stack) &nbsp; top → '
			+ UI.ptr(s.top, links.nodes) + ' &nbsp; bottom → ' + UI.ptr(s.bottom, links.nodes) + ' &nbsp; size = '
			+ UI.esc(s.size === '??' ? L('lixo', 'garbage') : s.size) + '</div><div class="lrow">';
		if (!s.order.length)
			html += '<div class="empty">' + L('sem nós', 'no nodes') + '</div>';
		s.order.forEach((id, i) => {
			used.add(id);
			html += (i ? '<div class="arrow">⇄</div>' : '') + UI.lnode(links.nodes[id], step.marks[id], links.nodes);
		});
		html += '</div></div>';
	}
	const loose = Object.keys(links.nodes).filter(id => !used.has(Number(id)));
	if (loose.length) {
		html += '<div class="lstack loose"><div class="lhead">' + L('nós fora da stack (soltos ou a meio de uma mudança)', 'nodes outside the stack (loose or in the middle of a change)') + '</div><div class="lrow">'
			+ loose.map(id => UI.lnode(links.nodes[id], step.marks[id], links.nodes)).join('') + '</div></div>';
	}
	return html + '</div>';
};

UI.lnode = (n, marks, nodes) => '<div class="lnode" data-key="l' + n.id + '">'
	+ '<div class="marks">' + (marks || []).map(m => '<span class="mark">' + UI.esc(m) + '</span>').join('') + '</div>'
	+ '<div class="lval">' + UI.esc(n.v) + '</div>'
	+ '<div class="lf">above: ' + UI.ptr(n.above, nodes) + '</div>'
	+ '<div class="lf">below: ' + UI.ptr(n.below, nodes) + '</div></div>';

/* ---------------- arrays and tables ---------------- */

UI.arraysView = (arrays) => arrays.map(arr => {
	const ptrAt = {};
	for (const name of Object.keys(arr.ptr || {})) {
		const i = arr.ptr[name];
		(ptrAt[i] = ptrAt[i] || []).push(name);
	}
	let html = '<div class="arr"><div class="arr-name">' + UI.esc(arr.name) + '</div><div class="arr-row">';
	const len = Math.max(arr.data.length, ...Object.keys(ptrAt).map(Number).filter(n => n >= 0).map(n => n + 1), 0);
	for (let i = 0; i < len; i++) {
		const v = i < arr.data.length ? arr.data[i] : '';
		const hl = (arr.hl && arr.hl[i]) || '';
		html += '<div class="acell ' + hl + (ptrAt[i] ? ' pointed' : '') + '">'
			+ '<div class="aidx">' + UI.esc(arr.labels ? arr.labels[i] : i) + '</div>'
			+ '<div class="aval">' + UI.esc(v) + '</div>'
			+ '<div class="aptr">' + (ptrAt[i] || []).map(p => '<span class="mark" data-key="p' + UI.esc(arr.name + '.' + p) + '">' + UI.esc(p) + '</span>').join('') + '</div></div>';
	}
	return html + '</div></div>';
}).join('');

UI.tableView = (t) => '<table class="tbl"><tr>' + t.head.map(h => '<th>' + UI.esc(h) + '</th>').join('') + '</tr>'
	+ t.rows.map((r, i) => '<tr' + (i === t.hl ? ' class="hl"' : '') + '>' + r.map(c => '<td>' + UI.esc(c) + '</td>').join('') + '</tr>').join('')
	+ '</table>';

/* Output boxes; the text added in this step is marked. */
UI.ioView = (io, prev) => {
	const added = (now, before) => {
		const old = before && now.startsWith(before) ? before : '';
		return UI.esc(old) + (now.length > old.length ? '<mark>' + UI.esc(now.slice(old.length)) + '</mark>' : '');
	};
	return '<div class="io"><div><span class="lbl">stdout (fd 1)</span><pre>' + added(io.out, prev && prev.out) + '</pre></div>'
		+ '<div><span class="lbl err">stderr (fd 2)</span><pre class="err">' + added(io.err, prev && prev.err) + '</pre></div></div>';
};

/* ---------------- the step by step debugger ---------------- */

/* Puts a debugger for one catalog entry inside box. */
UI.mountDebugger = (box, entry, startInput, startStep) => {
	const presets = [entry.input, ...(entry.presets || [])];
	box.innerHTML = '<div class="dbg">'
		+ '<div class="dbg-input"><label>' + L('Entrada', 'Input') + '</label><input class="inp" spellcheck="false" value="' + UI.esc(startInput !== undefined ? startInput : entry.input) + '">'
		+ '<select class="pre"><option value="">' + L('exemplos…', 'examples…') + '</option>'
		+ presets.map(p => '<option value="' + UI.esc(p) + '">' + UI.esc(p === '' ? L('(vazio)', '(empty)') : p) + '</option>').join('') + '</select>'
		+ '<button class="run primary">▶ ' + L('Executar', 'Run') + '</button></div>'
		+ '<div class="help">' + UI.esc(entry.help || '') + '</div>'
		+ '<div class="dbg-ctrl">'
		+ '<button class="first icon" title="' + L('Início', 'Start') + ' (Home)">⏮</button>'
		+ '<button class="back icon" title="' + L('Passo anterior', 'Previous step') + ' (←)">◀</button>'
		+ '<button class="play primary" title="Play / ' + L('pausa', 'pause') + '"></button>'
		+ '<button class="next icon" title="' + L('Próximo passo', 'Next step') + ' (→)">▶</button>'
		+ '<button class="last icon" title="' + L('Fim', 'End') + ' (End)">⏭</button>'
		+ '<input class="scrub" type="range" min="0" max="0" value="0" aria-label="' + L('passo', 'step') + '"><span class="count">0 / 0</span>'
		+ '<label class="speed" title="' + L('velocidade', 'speed') + '">' + L('lento', 'slow') + ' <input class="spd" type="range" min="1" max="10" value="5"> ' + L('rápido', 'fast') + '</label>'
		+ '<button class="share icon" title="' + L('Copiar link deste passo', 'Copy link to this step') + '">🔗</button></div>'
		+ '<div class="dbg-progress"><i></i></div>'
		+ '<div class="keys"><kbd>←</kbd> <kbd>→</kbd> ' + L('passo', 'step') + ' · <kbd>' + L('espaço', 'space') + '</kbd> play · <kbd>Home</kbd> <kbd>End</kbd></div>'
		+ '<div class="touch-hint">' + L('Desliza o dedo ← → sobre o estado para mudar de passo.', 'Swipe ← → over the state to change the step.') + '</div>'
		+ '<div class="dbg-main"><div class="dbg-code"></div><div class="dbg-side">'
		+ '<div class="note"></div><div class="calls"></div><div class="vars"></div><div class="visual"></div><div class="iobox"></div>'
		+ '</div></div></div>';
	const $ = (sel) => box.querySelector(sel);
	let result = null;
	let cur = 0;
	let timer = null;
	const playLabel = (on) => { $('.play').textContent = on ? '❚❚ ' + L('pausa', 'pause') : '▶ play'; };
	playLabel(false);

	const stop = () => {
		if (timer)
			clearInterval(timer);
		timer = null;
		playLabel(false);
	};
	const speed = () => 1300 - Number($('.spd').value) * 120;

	const render = (animate) => {
		if (!result)
			return;
		const steps = result.steps;
		const step = steps[cur];
		const prev = cur > 0 ? steps[cur - 1] : null;
		$('.scrub').max = Math.max(0, steps.length - 1);
		$('.scrub').value = cur;
		$('.count').textContent = (steps.length ? cur + 1 : 0) + ' / ' + steps.length + (result.truncated ? '+' : '');
		$('.dbg-progress i').style.width = (steps.length > 1 ? (cur / (steps.length - 1)) * 100 : 100) + '%';
		const src = result.src;
		const seen = new Set();
		for (let i = 0; i < cur; i++)
			seen.add(steps[i].line);
		if (src) {
			const c = $('.dbg-code');
			c.innerHTML = UI.codeBlock(src.file, src.doc, src.end, { current: step ? step.line : -1, seen: seen });
			const line = c.querySelector('.cur');
			if (line) {
				const top = Math.max(0, line.offsetTop - c.clientHeight / 2 + line.offsetHeight / 2);
				const near = Math.abs(c.scrollTop - top) < c.clientHeight;
				c.scrollTo({ top: top, behavior: animate && near && UI.motion() ? 'smooth' : 'auto' });
			}
		}
		const note = $('.note');
		if (result.error)
			note.innerHTML = '<b class="badtxt">' + L('Erro na demonstração:', 'Error in the demo:') + '</b> ' + UI.esc(result.error);
		else if (!step) {
			note.textContent = L('Sem passos.', 'No steps.');
			return;
		}
		else
			note.innerHTML = '<span class="stepno">' + L('passo ', 'step ') + (cur + 1) + '</span> ' + UI.esc(step.note || '—');
		if (animate && UI.motion())
			note.animate([{ opacity: 0.3, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'ease-out' });
		if (!step)
			return;
		const lineText = src ? src.lines[step.line] || '' : '';
		const called = [];
		lineText.replace(/\b([a-z_][a-z_0-9]*)\s*\(/g, (all, name) => {
			if (CATALOG_BY_ID[name] && name !== entry.id && !called.includes(name))
				called.push(name);
		});
		if (lineText.includes('rotate(ps)'))
			called.push('op_ra', 'op_rra', 'op_rb', 'op_rrb');
		$('.calls').innerHTML = called.length ? L('Esta linha chama: ', 'This line calls: ') + called.map(n => UI.link(n)).join(' ')
			+ ' <small class="muted">' + L('(clica para ver passo a passo)', '(click to see it step by step)') + '</small>' : '';
		const before = {};
		if (prev)
			prev.vars.forEach(([k, v]) => { before[k] = v; });
		$('.vars').innerHTML = step.vars.length ? '<table class="vt"><tr><th>' + L('variável', 'variable') + '</th><th>' + L('valor', 'value') + '</th></tr>'
			+ step.vars.map(([k, v]) => '<tr' + (animate && prev && before[k] !== v ? ' class="chg"' : '') + '><td>' + UI.esc(k) + '</td><td>' + UI.esc(v) + '</td></tr>').join('') + '</table>' : '';
		let vis = '';
		if (step.a)
			vis += UI.stacksView(step, prev);
		if (step.links)
			vis += UI.linksView(step);
		if (step.extra.arrays)
			vis += UI.arraysView(step.extra.arrays);
		if (step.extra.table)
			vis += UI.tableView(step.extra.table);
		if (step.extra.legend && !step.a)
			vis += UI.legend(step.extra.legend);
		const visual = $('.visual');
		const shot = animate ? UI.snapshot(visual) : null;
		visual.innerHTML = vis;
		UI.flip(visual, shot, timer ? Math.min(520, speed() * 0.75) : 460);
		$('.iobox').innerHTML = step.io ? UI.ioView(step.io, prev && prev.io) : '';
	};

	const go = (i, animate) => {
		if (!result)
			return;
		cur = Math.max(0, Math.min(result.steps.length - 1, i));
		render(animate !== false);
	};

	const run = () => {
		stop();
		result = runTrace(entry, $('.inp').value);
		cur = 0;
		render(false);
	};

	$('.run').onclick = run;
	$('.inp').onkeydown = (e) => {
		if (e.key === 'Enter')
			run();
	};
	$('.pre').onchange = () => {
		if ($('.pre').selectedIndex > 0) {
			$('.inp').value = $('.pre').value;
			run();
		}
		$('.pre').selectedIndex = 0;
	};
	$('.first').onclick = () => { stop(); go(0, false); };
	$('.back').onclick = () => { stop(); go(cur - 1); };
	$('.next').onclick = () => { stop(); go(cur + 1); };
	$('.last').onclick = () => { stop(); go(Infinity, false); };
	$('.scrub').oninput = () => { stop(); go(Number($('.scrub').value), false); };
	$('.play').onclick = () => {
		if (timer)
			return stop();
		if (result && cur >= result.steps.length - 1)
			go(0, false);
		playLabel(true);
		timer = setInterval(() => {
			if (!result || cur >= result.steps.length - 1)
				return stop();
			go(cur + 1);
		}, speed());
	};
	$('.spd').oninput = () => {
		if (timer) {
			stop();
			$('.play').click();
		}
	};
	box.dbgState = () => ({ input: $('.inp').value, step: cur + 1 });
	$('.share').onclick = () => {
		const st = box.dbgState();
		const url = location.href.split('#')[0] + '#/f/' + entry.id + '?in=' + encodeURIComponent(st.input) + '&step=' + st.step;
		history.replaceState(null, '', url);
		const fallback = () => UI.toast(L('Link na barra de endereço', 'The link is in the address bar'));
		if (navigator.clipboard && window.isSecureContext)
			navigator.clipboard.writeText(url).then(() => UI.toast(L('Link copiado', 'Link copied')), fallback);
		else
			fallback();
	};
	box.dbgKeys = (e) => {
		const tag = e.target.tagName;
		if ((tag === 'INPUT' && e.target.type !== 'range') || tag === 'TEXTAREA' || tag === 'SELECT')
			return;
		if (e.key === 'ArrowRight') { stop(); go(cur + 1); e.preventDefault(); }
		else if (e.key === 'ArrowLeft') { stop(); go(cur - 1); e.preventDefault(); }
		else if (e.key === 'Home') { stop(); go(0, false); e.preventDefault(); }
		else if (e.key === 'End') { stop(); go(Infinity, false); e.preventDefault(); }
		else if (e.key === ' ') { $('.play').click(); e.preventDefault(); }
	};
	box.dbgStop = stop;
	/* Touch: swipe left = next step, swipe right = previous step.
	 * Not on the code, because the code scrolls to the side. */
	let touch = null;
	$('.dbg-main').addEventListener('touchstart', (e) => {
		touch = e.touches.length === 1 && !e.target.closest('.dbg-code') ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
	}, { passive: true });
	$('.dbg-main').addEventListener('touchend', (e) => {
		if (!touch)
			return;
		const dx = e.changedTouches[0].clientX - touch.x;
		const dy = e.changedTouches[0].clientY - touch.y;
		touch = null;
		if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) {
			stop();
			go(cur + (dx < 0 ? 1 : -1));
		}
	}, { passive: true });
	run();
	if (startStep)
		go(Number(startStep) - 1, false);
};
