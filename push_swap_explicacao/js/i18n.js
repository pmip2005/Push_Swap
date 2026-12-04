/*
 * i18n.js - two languages: Portuguese (pt) and English (en).
 *   L('texto', 'text')  gives the text of the current language.
 *   tr(text)            changes known Portuguese pieces of the traces
 *                       into English (TR is filled by i18n_traces.js).
 */
'use strict';

let LANG = (() => {
	try {
		const saved = localStorage.getItem('ps-lang');
		if (saved === 'pt' || saved === 'en')
			return saved;
	}
	catch (error) {
		/* no localStorage (file:// in some browsers): use the default */
	}
	return /^pt/i.test((typeof navigator !== 'undefined' && navigator.language) || 'pt') ? 'pt' : 'en';
})();

function L(pt, en) {
	return LANG === 'en' ? en : pt;
}

const TR = {};
let TR_RE = null;

function tr(text) {
	if (LANG !== 'en' || typeof text !== 'string' || !text)
		return text;
	if (!TR_RE) {
		const keys = Object.keys(TR).filter(k => TR[k] !== k).sort((a, b) => b.length - a.length)
			.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
		TR_RE = new RegExp(keys.join('|'), 'g');
	}
	return text.replace(TR_RE, (m) => TR[m]);
}

/* Translates every string inside a value (arrays and plain objects too). */
function trDeep(value) {
	if (typeof value === 'string')
		return tr(value);
	if (Array.isArray(value))
		return value.map(trDeep);
	if (value && typeof value === 'object') {
		const out = {};
		for (const key of Object.keys(value))
			out[key] = trDeep(value[key]);
		return out;
	}
	return value;
}

function setLang(lang) {
	LANG = lang === 'en' ? 'en' : 'pt';
	try {
		localStorage.setItem('ps-lang', LANG);
	}
	catch (error) {
		/* nothing to do */
	}
	if (typeof applyCatalogLang === 'function')
		applyCatalogLang();
	if (typeof document !== 'undefined')
		document.documentElement.lang = LANG === 'en' ? 'en' : 'pt';
}
