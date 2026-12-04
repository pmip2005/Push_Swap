/*
 * app.js - the router: reads the address after # and shows that page.
 *   #/inicio  #/estruturas  #/fluxo  #/funcoes  #/f/<id>?in=<input>&step=<n>
 *   #/mapa?sel=<id>  #/lab  #/dificeis
 * Also the language (PT/EN) and theme (light/dark) switches.
 */
'use strict';

(function app() {
	const main = document.getElementById('app');
	const nav = document.getElementById('nav');
	const top = document.querySelector('.top');
	const menuBtn = document.querySelector('.menu');
	const systemDark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
	const NAV = [
		['inicio', 'Início', 'Home'], ['estruturas', 'Estruturas', 'Structures'], ['fluxo', 'Fluxo', 'Flow'],
		['funcoes', 'Funções', 'Functions'], ['mapa', 'Dependências', 'Dependencies'], ['lab', 'Laboratório', 'Lab'],
		['dificeis', 'Partes difíceis', 'Hard parts']
	];

	function parseHash() {
		const hash = location.hash.replace(/^#\/?/, '') || 'inicio';
		const [path, qs] = hash.split('?');
		const query = {};
		for (const pair of (qs || '').split('&').filter(Boolean)) {
			const at = pair.indexOf('=');
			const k = at < 0 ? pair : pair.slice(0, at);
			query[k] = decodeURIComponent(at < 0 ? '' : pair.slice(at + 1));
		}
		const parts = path.split('/');
		return { page: parts[0], id: parts[1], query: query };
	}

	function drawChrome() {
		nav.innerHTML = NAV.map(([id, pt, en]) => '<a href="#/' + id + '" data-page="' + id + '">' + L(pt, en) + '</a>').join('');
		document.querySelectorAll('.lang button').forEach(b => {
			b.classList.toggle('on', b.dataset.lang === LANG);
			b.setAttribute('aria-pressed', b.dataset.lang === LANG);
		});
		const dark = document.documentElement.dataset.theme === 'dark';
		const themeBtn = document.querySelector('.theme');
		themeBtn.textContent = dark ? '☀' : '☾';
		themeBtn.title = dark ? L('Modo claro', 'Light mode') : L('Modo escuro', 'Dark mode');
		themeBtn.setAttribute('aria-label', themeBtn.title);
		document.querySelector('meta[name=theme-color]').content = dark ? '#0a0c19' : '#ffffff';
		menuBtn.title = L('Menu', 'Menu');
		menuBtn.setAttribute('aria-label', menuBtn.title);
		document.querySelector('.foot').innerHTML = L('Corre no browser, sem internet. O código C mostrado é o do projeto (gerado por <code>tools/gerar_fontes.py</code>).',
			'Runs in the browser, no internet needed. The C code shown is the project code (made by <code>tools/gerar_fontes.py</code>).');
		document.querySelector('.skip').textContent = L('Saltar para o conteúdo', 'Skip to content');
	}

	/* The phone menu (the nav is hidden behind the ☰ button). */
	function openMenu(open) {
		top.classList.toggle('open', open);
		menuBtn.setAttribute('aria-expanded', open);
		menuBtn.textContent = open ? '✕' : '☰';
	}

	function show(keepScroll) {
		openMenu(false);
		if (PAGES.stopHandler)
			PAGES.stopHandler();
		PAGES.keyHandler = null;
		PAGES.stopHandler = null;
		PAGES.stateHandler = null;
		const { page, id, query } = parseHash();
		const navPage = page === 'f' ? 'funcoes' : page;
		nav.querySelectorAll('a').forEach(a => {
			const on = a.dataset.page === navPage;
			a.classList.toggle('on', on);
			if (on)
				a.setAttribute('aria-current', 'page');
			else
				a.removeAttribute('aria-current');
		});
		const y = window.scrollY;
		main.innerHTML = '';
		const box = document.createElement('div');
		box.className = 'page page-' + page;
		main.appendChild(box);
		try {
			if (page === 'f')
				PAGES.funcao(box, id, query);
			else if (PAGES[page] && NAV.some(n => n[0] === page))
				PAGES[page](box, id, query);
			else
				PAGES.inicio(box);
		}
		catch (error) {
			box.innerHTML = '<div class="card"><b class="badtxt">' + L('Erro ao mostrar a página:', 'Error showing the page:') + '</b> <pre>' + UI.esc(error.stack || error) + '</pre></div>';
		}
		const title = (box.querySelector('h1') || {}).textContent;
		document.title = (title ? title.trim() + ' · ' : '') + 'push_swap';
		window.scrollTo(0, keepScroll ? y : 0);
	}

	/* Re-draws the page in the new language, keeping the debugger step. */
	function switchLang(lang) {
		if (lang === LANG)
			return;
		const hash = PAGES.stateHandler ? PAGES.stateHandler() : null;
		setLang(lang);
		drawChrome();
		if (hash)
			history.replaceState(null, '', hash);
		show(true);
	}

	/* save = false when the theme comes from the system, not from a click. */
	function setTheme(theme, save) {
		document.documentElement.dataset.theme = theme;
		if (save !== false) {
			try {
				localStorage.setItem('ps-theme', theme);
			}
			catch (error) {
				/* nothing to do: the theme works, it is only not saved */
			}
		}
		drawChrome();
		const { page } = parseHash();
		if (page === 'lab')
			show(true);
	}

	document.querySelectorAll('.lang button').forEach(b => { b.onclick = () => switchLang(b.dataset.lang); });
	document.querySelector('.theme').onclick = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
	/* With no saved choice, follow the system when it changes (e.g. night mode on the phone). */
	if (systemDark && systemDark.addEventListener) {
		systemDark.addEventListener('change', (e) => {
			let saved = null;
			try {
				saved = localStorage.getItem('ps-theme');
			}
			catch (error) {
				saved = null;
			}
			if (!saved)
				setTheme(e.matches ? 'dark' : 'light', false);
		});
	}
	menuBtn.onclick = (e) => { e.stopPropagation(); openMenu(!top.classList.contains('open')); };
	nav.addEventListener('click', (e) => {
		if (e.target.closest('a'))
			openMenu(false);
	});
	document.addEventListener('click', (e) => {
		if (top.classList.contains('open') && !top.contains(e.target))
			openMenu(false);
	});

	document.addEventListener('keydown', (e) => {
		if (e.key === 'Escape' && top.classList.contains('open')) {
			openMenu(false);
			menuBtn.focus();
			return;
		}
		if (PAGES.keyHandler)
			PAGES.keyHandler(e);
	});
	window.addEventListener('hashchange', () => show(false));
	setLang(LANG);
	drawChrome();
	show(false);
})();
