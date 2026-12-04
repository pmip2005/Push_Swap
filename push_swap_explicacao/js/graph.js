/*
 * graph.js - who calls who. The calls are read from the real C code:
 * for each function body we look for the names of the other functions.
 */
'use strict';

const GRAPH = { calls: {}, callers: {}, depth: {} };

(function buildGraph() {
	/* Removes comments and strings, so "--bench" or a comment is not a call. */
	const clean = (text) => text.replace(/\/\*.*?\*\//g, ' ').replace(/"(?:[^"\\]|\\.)*"/g, '""')
		.replace(/'(?:[^'\\]|\\.)*'/g, "''");
	const byName = {};
	for (const e of CATALOG)
		if ((e.cname || e.id) !== 'main')
			byName[e.cname || e.id] = e.id;
	for (const e of CATALOG) {
		GRAPH.calls[e.id] = [];
		GRAPH.callers[e.id] = GRAPH.callers[e.id] || [];
	}
	for (const e of CATALOG) {
		const src = functionSource(e.file, e.cname || e.id);
		if (!src)
			continue;
		const body = clean(src.lines.slice(src.start + 1, src.end + 1).join('\n'));
		for (const name of Object.keys(byName)) {
			const id = byName[name];
			if (new RegExp('\\b' + name + '\\b').test(body) && !GRAPH.calls[e.id].includes(id)) {
				GRAPH.calls[e.id].push(id);
				if (id !== e.id)
					GRAPH.callers[id].push(e.id);
			}
		}
	}
	/* Depth = longest path from main (or checker main). Self calls ignored. */
	const memo = {};
	const depthFrom = (id, seen) => {
		if (memo[id] !== undefined)
			return memo[id];
		let best = 0;
		for (const c of GRAPH.callers[id]) {
			if (c === id || seen.has(c))
				continue;
			seen.add(c);
			best = Math.max(best, depthFrom(c, seen) + 1);
			seen.delete(c);
		}
		memo[id] = best;
		return best;
	};
	for (const e of CATALOG)
		GRAPH.depth[e.id] = depthFrom(e.id, new Set([e.id]));
})();

/* All functions reached from id (dir = 'calls') or that reach id ('callers'). */
function graphClosure(id, dir) {
	const out = new Set();
	const stack = [id];
	while (stack.length) {
		const x = stack.pop();
		for (const y of GRAPH[dir][x] || [])
			if (y !== id && !out.has(y)) {
				out.add(y);
				stack.push(y);
			}
	}
	return out;
}

/* Draws the map inside box. */
function drawGraph(box) {
	const hidden = new Set(JSON.parse(localStorage.getItem('ps-hidden-groups') || '[]'));
	box.innerHTML = '<div class="map-tools"><span>' + L('Grupos (clica para esconder/mostrar):', 'Groups (click to hide/show):') + '</span><span class="chips"></span>'
		+ '<label><input type="checkbox" class="trans"> ' + L('incluir chamadas indiretas', 'include indirect calls') + '</label>'
		+ '<input class="find" placeholder="' + L('procurar função…', 'search function…') + '"></div>'
		+ '<div class="map-wrap"><div class="map-scroll"></div><aside class="map-side">'
		+ '<p class="muted">' + L('Clica numa função para ver quem ela <b class="callee-c">chama</b> e quem <b class="caller-c">a chama</b>. Duplo clique abre a página da função.', 'Click a function to see what it <b class="callee-c">calls</b> and who <b class="caller-c">calls it</b>. Double click opens the function page.') + '</p></aside></div>';
	const chips = box.querySelector('.chips');
	for (const g of GROUPS) {
		const chip = UI.el('<button class="chip g-' + g.id + (hidden.has(g.id) ? ' off' : '') + '">' + g.icon + ' ' + UI.esc(g.title) + '</button>');
		chip.onclick = () => {
			if (hidden.has(g.id))
				hidden.delete(g.id);
			else
				hidden.add(g.id);
			localStorage.setItem('ps-hidden-groups', JSON.stringify([...hidden]));
			drawGraph(box);
		};
		chips.appendChild(chip);
	}
	const nodes = CATALOG.filter(e => !hidden.has(e.group));
	const groupIndex = {};
	GROUPS.forEach((g, i) => { groupIndex[g.id] = i; });
	const columns = {};
	for (const e of nodes)
		(columns[GRAPH.depth[e.id]] = columns[GRAPH.depth[e.id]] || []).push(e);
	const W = 200;
	const GAP = 70;
	const H = 24;
	const pos = {};
	let maxY = 0;
	const depths = Object.keys(columns).map(Number).sort((a, b) => a - b);
	depths.forEach((d, col) => {
		columns[d].sort((x, y) => groupIndex[x.group] - groupIndex[y.group] || x.id.localeCompare(y.id));
		columns[d].forEach((e, row) => {
			pos[e.id] = { x: 20 + col * (W + GAP), y: 40 + row * (H + 8) };
			maxY = Math.max(maxY, pos[e.id].y + H);
		});
	});
	const width = 40 + depths.length * (W + GAP);
	let svg = '<svg class="map" width="' + width + '" height="' + (maxY + 30) + '" xmlns="http://www.w3.org/2000/svg">';
	depths.forEach((d, col) => {
		svg += '<text class="colhead" x="' + (20 + col * (W + GAP)) + '" y="22">' + L('nível ', 'level ') + d + '</text>';
	});
	for (const e of nodes)
		for (const c of GRAPH.calls[e.id]) {
			if (!pos[c] || c === e.id)
				continue;
			const a = pos[e.id];
			const b = pos[c];
			const x1 = a.x + W;
			const y1 = a.y + H / 2;
			const x2 = b.x;
			const y2 = b.y + H / 2;
			const mx = (x1 + x2) / 2;
			svg += '<path class="edge" data-from="' + e.id + '" data-to="' + c + '" d="M' + x1 + ',' + y1 + ' C' + mx + ',' + y1 + ' ' + mx + ',' + y2 + ' ' + x2 + ',' + y2 + '"/>';
		}
	for (const e of nodes) {
		const p = pos[e.id];
		const self = GRAPH.calls[e.id].includes(e.id) ? ' ↻' : '';
		svg += '<g class="gnode g-' + e.group + '" data-id="' + e.id + '" transform="translate(' + p.x + ',' + p.y + ')">'
			+ '<rect width="' + W + '" height="' + H + '" rx="6"/><text x="8" y="16">' + UI.esc(UI.fnName(e)) + self + '</text></g>';
	}
	svg += '</svg>';
	const scroll = box.querySelector('.map-scroll');
	scroll.innerHTML = svg;
	const side = box.querySelector('.map-side');
	let selected = null;

	const select = (id) => {
		selected = id;
		const trans = box.querySelector('.trans').checked;
		const callees = trans ? graphClosure(id, 'calls') : new Set(GRAPH.calls[id].filter(x => x !== id));
		const callers = trans ? graphClosure(id, 'callers') : new Set(GRAPH.callers[id]);
		scroll.querySelectorAll('.gnode').forEach(g => {
			const gid = g.dataset.id;
			g.classList.toggle('sel', gid === id);
			g.classList.toggle('callee', callees.has(gid));
			g.classList.toggle('caller', callers.has(gid));
			g.classList.toggle('dim', gid !== id && !callees.has(gid) && !callers.has(gid));
		});
		scroll.querySelectorAll('.edge').forEach(p => {
			const f = p.dataset.from;
			const t = p.dataset.to;
			const out = (f === id || (trans && callees.has(f))) && callees.has(t);
			const inn = (t === id || (trans && callers.has(t))) && callers.has(f);
			p.classList.toggle('out', out);
			p.classList.toggle('in', inn);
			p.classList.toggle('dim', !out && !inn);
		});
		const e = CATALOG_BY_ID[id];
		const list = (set) => (set.size ? [...set].map(x => UI.link(x)).join(' ') : '<span class="muted">' + L('nenhuma', 'none') + '</span>');
		const indirect = trans ? L(' (direta ou indiretamente)', ' (directly or not)') : '';
		side.innerHTML = '<h3>' + UI.esc(UI.fnName(e)) + '</h3><div class="muted">' + UI.esc(e.file) + ' · ' + L('nível ', 'level ') + GRAPH.depth[id] + '</div>'
			+ '<p>' + UI.esc(e.tech) + '</p>'
			+ '<h4 class="callee-c">' + L('Chama', 'Calls') + indirect + '</h4><div class="links-list">' + list(callees) + '</div>'
			+ '<h4 class="caller-c">' + L('É chamada por', 'Called by') + indirect + '</h4><div class="links-list">' + list(callers) + '</div>'
			+ '<p><a class="button" href="#/f/' + id + '">' + L('Abrir a página e o depurador →', 'Open the page and the debugger →') + '</a></p>';
	};

	scroll.querySelectorAll('.gnode').forEach(g => {
		g.onclick = () => select(g.dataset.id);
		g.ondblclick = () => { location.hash = '#/f/' + g.dataset.id; };
	});
	box.querySelector('.trans').onchange = () => {
		if (selected)
			select(selected);
	};
	box.querySelector('.find').oninput = (ev) => {
		const q = ev.target.value.trim().toLowerCase();
		const hit = CATALOG.find(e => !hidden.has(e.group) && (e.cname || e.id).toLowerCase().includes(q));
		if (q && hit) {
			select(hit.id);
			const p = pos[hit.id];
			scroll.scrollTo({ left: Math.max(0, p.x - 200), top: Math.max(0, p.y - 200), behavior: 'smooth' });
		}
	};
	select('main');
}
