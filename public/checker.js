// "O meu site está bom?": asks Google PageSpeed to test an address as a phone would see it.
import { KEY } from './key.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lang = document.documentElement.lang === 'pt' ? 'pt' : 'en';
const PATIENCE = 60_000, EXAMPLE = 41;

const decimal = (n, digits) => n.toLocaleString(lang === 'pt' ? 'pt-PT' : 'en-GB', { maximumFractionDigits: digits });
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const size = (bytes) => { const kb = bytes / 1024; return kb < 1000 ? `${Math.round(kb)} KB` : `${decimal(kb / 1024, 1)} MB`; };
const time = (ms, one, many) => { const s = decimal(ms / 1000, ms < 9950 ? 1 : 0); return `${s} ${s === '1' ? one : many}`; };

const TEXT = {
	pt: {
		running: 'O Google está a abrir o site. Pode demorar meio minuto.',
		result: (address, score) => `${address}: ${score} em 100 em velocidade no telemóvel.`,
		example: 'Exemplo', testing: (address) => `A testar ${address}`, button: ['Testar', 'A testar…'],
		done: (address) => `Teste terminado: ${address}`,
		// slow, average, fast: a short verdict and what it means for visitors
		verdicts: [
			['Abre devagar no telemóvel', 'Quem o visita fica à espera, e há quem desista antes de o ver.'],
			['Podia abrir mais depressa no telemóvel', 'Funciona, mas faz esperar quem tem rede fraca ou um telemóvel mais antigo.'],
			['Abre depressa no telemóvel', 'Quem o visita quase não espera. É uma boa nota.']
		],
		waiting: ['O Google está a abrir o site', 'Costuma demorar entre 10 e 30 segundos. O resultado aparece aqui.'],
		first: 'O que corrigir primeiro', polish: 'Para ficar ainda melhor',
		message: (address, score) => `Olá, testei o site ${address} e teve ${score} em 100. Podem ajudar?`,
		badAddress: 'Escreva um endereço, por exemplo oseunegocio.pt.',
		nothing: ['Nada de urgente', 'O Google não encontrou nada importante a corrigir.'],
		// the problem, and what it means
		fixes: {
			hidden: ['O site está escondido do Google', 'O site pede para não aparecer nas pesquisas. Quem o procura não o encontra.'],
			images: ['As fotografias são demasiado pesadas', 'Demoram a descarregar. Podem ficar mais leves sem se notar.'],
			blocking: ['O início aparece mais tarde do que podia', 'O telemóvel tem de descarregar outros ficheiros antes de mostrar a página.'],
			script: ['Há código a mais a atrasar a página', 'O telemóvel perde tempo com código antigo, repetido ou que não usa.'],
			server: ['O alojamento demora a responder', 'O computador onde o site está guardado leva tempo a enviar a página.'],
			title: ['O Google não sabe o nome da página', 'Sem título, escolhe um por si.'],
			jumps: ['A página salta enquanto abre', 'Os textos e os botões mudam de sítio, e é fácil tocar no errado.'],
			outside: ['Serviços de outras empresas atrasam a página', 'Por exemplo mapas, vídeos, chats ou estatísticas.'],
			zoom: ['Não se consegue aumentar o texto', 'Quem vê mal não consegue ampliar a página com os dedos.'],
			tap: ['Os botões são difíceis de acertar com o dedo', 'São pequenos ou estão muito juntos.'],
			names: ['Há botões ou campos sem nome', 'Quem usa um leitor de ecrã não sabe para que servem.'],
			contrast: ['Há texto difícil de ler', 'A cor do texto é parecida com a do fundo. Ao sol, quase não se vê.'],
			description: ['Falta a descrição da página para o Google', 'É o texto que costuma aparecer por baixo do nome, nas pesquisas.'],
			photoText: ['As fotografias não têm descrição', 'O Google e quem não vê o ecrã não sabem o que elas mostram.'],
			fonts: ['O texto demora a aparecer', 'A página espera pelo tipo de letra antes de mostrar as palavras.'],
			cache: ['Quem volta descarrega tudo outra vez', 'O telemóvel podia guardar os ficheiros da primeira visita.'],
			slow: ['A página demora a abrir num telemóvel', 'O Google não apontou uma causa concreta.']
		},
		time: (ms) => `Num telemóvel com rede lenta, o conteúdo principal demora cerca de ${time(ms, 'segundo', 'segundos')} a aparecer.`,
		// what Google measured on the site itself
		here: 'Neste site: ',
		facts: {
			images: (n) => `cerca de ${size(n)} a mais`,
			script: (n) => `cerca de ${size(n)} de código que não usa`,
			blocking: (n) => `podia aparecer cerca de ${time(n, 'segundo', 'segundos')} mais cedo`,
			server: (n) => `demorou ${time(n, 'segundo', 'segundos')} a responder`,
			contrast: (n) => count(n, 'texto', 'textos'),
			tap: (n) => count(n, 'botão ou link', 'botões ou links'),
			names: (n) => count(n, 'botão, link ou campo', 'botões, links ou campos'),
			photoText: (n) => count(n, 'fotografia', 'fotografias')
		},
		errors: {
			unreachable: 'O Google não conseguiu abrir esse endereço. Confirme-o e tente de novo.',
			timeout: 'O site demorou mais de um minuto a responder. Tente de novo ou fale connosco.',
			limit: 'O Google já não aceita mais testes hoje. Fale connosco e testamos nós.',
			'no-key': 'O teste não está disponível neste momento. Fale connosco e testamos nós.'
		}
	},
	en: {
		running: 'Google is opening the site. It can take half a minute.',
		result: (address, score) => `${address}: ${score} out of 100 for speed on a phone.`,
		example: 'Example', testing: (address) => `Testing ${address}`, button: ['Test', 'Testing…'],
		done: (address) => `Test finished: ${address}`,
		// slow, average, fast: a short verdict and what it means for visitors
		verdicts: [
			['Slow to open on a phone', 'Visitors are kept waiting, and some leave before they see it.'],
			['Could open faster on a phone', 'It works, but anyone with a weak signal or an older phone has to wait.'],
			['Opens fast on a phone', 'Visitors hardly wait at all. That’s a good score.']
		],
		waiting: ['Google is opening the site', 'It usually takes 10 to 30 seconds. The result appears here.'],
		first: 'What to fix first', polish: 'To make it even better',
		message: (address, score) => `Hi, I tested the site ${address} and it got ${score} out of 100. Can you help?`,
		badAddress: 'Enter an address, for example yourbusiness.com.',
		nothing: ['Nothing urgent', 'Google found nothing important to fix.'],
		// the problem, and what it means
		fixes: {
			hidden: ['The site is hidden from Google', 'The site asks to be left out of search. People looking for it won’t find it.'],
			images: ['The photos are too heavy', 'They’re slow to download. They can be made lighter with no visible difference.'],
			blocking: ['The page starts to show later than it could', 'The phone has to download other files before it can show the page.'],
			script: ['Too much code slows the page down', 'The phone loses time on code that is old, repeated or never used.'],
			server: ['The hosting is slow to answer', 'The computer that stores the site takes a while to send the page.'],
			title: ['Google can’t tell what the page is called', 'Without a title, it picks one for you.'],
			jumps: ['The page jumps around while it opens', 'Text and buttons move, so it’s easy to tap the wrong one.'],
			outside: ['Other companies’ services slow the page down', 'For example maps, videos, chats or visitor statistics.'],
			zoom: ['The text can’t be enlarged', 'People with poor sight can’t zoom in with their fingers.'],
			tap: ['Buttons are hard to hit with a finger', 'They’re small or too close together.'],
			names: ['Some buttons or fields have no name', 'People who use a screen reader can’t tell what they’re for.'],
			contrast: ['Some text is hard to read', 'Its colour is too close to the background. In the sun it almost disappears.'],
			description: ['The page has no description for Google', 'It’s the text that usually appears under the name in search results.'],
			photoText: ['The photos have no description', 'Google and people who can’t see the screen don’t know what they show.'],
			fonts: ['The text takes a while to appear', 'The page waits for its typeface before it shows the words.'],
			cache: ['Returning visitors download everything again', 'The phone could keep the files from the first visit.'],
			slow: ['The page is slow to open on a phone', 'Google didn’t point to a specific cause.']
		},
		time: (ms) => `On a phone with a slow connection, the main content takes about ${time(ms, 'second', 'seconds')} to appear.`,
		here: 'On this site: ',
		facts: {
			images: (n) => `about ${size(n)} too much`,
			script: (n) => `about ${size(n)} of code it doesn’t use`,
			blocking: (n) => `could appear about ${time(n, 'second', 'seconds')} sooner`,
			server: (n) => `took ${time(n, 'second', 'seconds')} to answer`,
			contrast: (n) => count(n, 'piece of text', 'pieces of text'),
			tap: (n) => count(n, 'button or link', 'buttons or links'),
			names: (n) => count(n, 'button, link or field', 'buttons, links or fields'),
			photoText: (n) => count(n, 'photo', 'photos')
		},
		errors: {
			unreachable: 'Google couldn’t open that address. Check it and try again.',
			timeout: 'The site took more than a minute to answer. Try again or talk to us.',
			limit: 'Google isn’t taking more tests today. Talk to us and we’ll run it.',
			'no-key': 'The test isn’t available right now. Talk to us and we’ll run it.'
		}
	}
}[lang];

/** Google's checks behind each problem, and roughly how many milliseconds it is worth when Google gives no figure. */
const PROBLEMS = {
	hidden: [Infinity, 'is-crawlable'],
	images: [600, 'image-delivery-insight'],
	blocking: [500, 'render-blocking-insight'],
	script: [450, 'unused-javascript', 'bootup-time', 'legacy-javascript-insight', 'duplicated-javascript-insight'],
	server: [400, 'document-latency-insight', 'server-response-time'],
	title: [400, 'document-title'],
	jumps: [350, 'cumulative-layout-shift'],
	outside: [300, 'third-parties-insight'],
	zoom: [300, 'meta-viewport'],
	tap: [250, 'target-size'],
	names: [220, 'button-name', 'link-name', 'label', 'input-button-name', 'select-name'],
	contrast: [200, 'color-contrast'],
	description: [150, 'meta-description'],
	photoText: [120, 'image-alt'],
	fonts: [100, 'font-display-insight'],
	cache: [80, 'cache-insight']
};

/** Reads what people type into an address. Returns null for anything that isn't a public website. */
function parseAddress(typed) {
	if (!typed || /[\s@]/.test(typed)) return null;
	const scheme = /^([a-z][a-z\d+.-]*):(?!\d)/i.exec(typed)?.[1].toLowerCase();
	if (scheme && scheme !== 'http' && scheme !== 'https') return null;
	try {
		const url = new URL(scheme ? typed : `https://${typed}`);
		// a name with an ending in letters: leaves out localhost, IP addresses and half-typed names
		return /^([a-z\d-]+\.)+([a-z]{2,}|xn--[a-z\d-]+)$/.test(url.hostname) ? new URL(url.pathname, url.origin) : null;
	} catch {
		return null;
	}
}

/** Milliseconds a visitor would save. A page that jumps is measured differently: 0.1 counts as one second. */
function costOf(audits, id, usual) {
	const audit = audits[id];
	if (!audit || (audit.score ?? 1) >= 0.9) return 0;
	if (id === 'cumulative-layout-shift') return audit.numericValue ? audit.numericValue * 10_000 : usual;
	const saved = audit.metricSavings ? Math.max(0, ...Object.values(audit.metricSavings)) : usual;
	// heavy photos cost data even when the page doesn't wait for them
	return id === 'image-delivery-insight' ? Math.max(saved, (audit.numericValue ?? 0) / 4000) : saved;
}

/** The figure Google measured for a problem on this site: bytes, milliseconds or how many. Nothing when it is too small to mention. */
function factOf(id, audits) {
	const nodes = (...checks) => checks.reduce((sum, c) => sum + (audits[c]?.score === 0 ? (audits[c].details?.items?.length ?? 0) : 0), 0);
	const over = (n, least) => (n >= least ? n : 0);
	const { FCP = 0, LCP = 0 } = audits['render-blocking-insight']?.metricSavings ?? {};
	const server = audits['server-response-time'];
	return {
		images: over(audits['image-delivery-insight']?.numericValue, 10_240),
		script: over(audits['unused-javascript']?.details?.overallSavingsBytes, 10_240),
		blocking: over(Math.max(FCP, LCP), 100),
		server: server?.score < 0.9 ? over(server.numericValue, 100) : 0,
		contrast: nodes('color-contrast'),
		tap: nodes('target-size'),
		names: nodes(...PROBLEMS.names.slice(1)),
		photoText: nodes('image-alt')
	}[id];
}

function read(report) {
	const result = report.lighthouseResult, speed = result?.categories.performance?.score;
	if (typeof speed !== 'number') return { error: 'unreachable' };
	const { audits } = result;
	const fixes = Object.entries(PROBLEMS)
		.map(([id, [usual, ...checks]]) => ({ id, cost: Math.max(0, ...checks.map((c) => costOf(audits, c, usual))) }))
		.filter((f) => f.cost > 0)
		.sort((a, b) => (a.cost === b.cost ? 0 : b.cost - a.cost))
		.slice(0, 3)
		.map(({ id }) => ({ id, fact: factOf(id, audits) }));
	if (!fixes.length && speed < 0.9) fixes.push({ id: 'slow' });
	return { score: Math.round(speed * 100), wait: audits['largest-contentful-paint']?.numericValue, fixes };
}

async function ask(url, signal) {
	const query = new URLSearchParams({ url: url.href, strategy: 'mobile', locale: lang === 'pt' ? 'pt-PT' : 'en-GB', key: KEY });
	for (const c of ['PERFORMANCE', 'ACCESSIBILITY', 'SEO']) query.append('category', c);
	const late = AbortSignal.timeout(PATIENCE);
	try {
		const response = await fetch(`https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${query}`, { signal: AbortSignal.any([signal, late]) });
		if (response.status === 429) return { error: 'limit' };
		// our key is wrong or not allowed here: not the visitor's fault
		if (response.status === 403 || (response.status === 400 && /api key/i.test(await response.clone().text()))) return { error: 'no-key' };
		return response.ok ? read(await response.json()) : { error: 'unreachable' };
	} catch {
		return { error: late.aborted ? 'timeout' : 'unreachable' };
	}
}

function start() {
	const section = document.querySelector('#testar');
	const [form, input, button, status, contact, panel, stage, number, arc, verdict, means, todo, list, talk, again, slow] = ['form', 'input', 'button', '[role=status]', 'form a', '.panel', '.stage', 'strong', '.arc', '.verdict', '.means', '.todo', 'ul', '.next a', '.again', '.time'].map((s) => section.querySelector(s));
	const bands = [...section.querySelectorAll('.scale span')];
	const example = { says: [verdict.textContent, means.textContent], fixes: [...list.children].map((li) => [...li.children].map((e) => e.textContent)) };
	let counting = 0, clock = 0, current, testing = '';

	const show = (score) => {
		number.textContent = Math.round(score);
		arc.setAttribute('stroke-dasharray', `${score} 100`);
	};
	const explain = ([short, long]) => ((verdict.textContent = short), (means.textContent = long));
	/** Marks slow, average or fast on the scale, as Google divides it. */
	const band = (score) => {
		const which = score >= 90 ? 2 : score >= 50 ? 1 : 0;
		bands.forEach((b, i) => (i === which ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
		return which;
	};
	const make = (tag, textContent) => Object.assign(document.createElement(tag), { textContent });
	const say = (fixes) => list.replaceChildren(...fixes.map(([problem, meaning, fact]) => {
		const li = make('li');
		li.append(make('b', problem), make('span', meaning));
		if (fact) li.append(Object.assign(make('span', TEXT.here + fact), { className: 'fact' }));
		return li;
	}));
	/** example, running or done: style.css gives each its own look. */
	function enter(name, title) {
		clearInterval(clock);
		section.dataset.stage = name;
		stage.textContent = title;
		button.textContent = TEXT.button[name === 'running' ? 1 : 0];
		if (name !== 'running') testing = '';
	}
	/** Google gives no progress, so the ring turns and counts the seconds. */
	function wait(address) {
		cancelAnimationFrame(counting);
		enter('running', TEXT.testing(address));
		explain(TEXT.waiting);
		const begun = Date.now(), tick = () => (number.textContent = `${Math.floor((Date.now() - begun) / 1000)} s`);
		arc.setAttribute('stroke-dasharray', '22 100');
		tick();
		clock = setInterval(tick, 250);
		// on a phone the ring is further down, behind the keyboard
		input.blur();
		if (panel.getBoundingClientRect().top > innerHeight * 0.4) panel.scrollIntoView({ block: 'start' });
	}
	function countTo(score) {
		cancelAnimationFrame(counting);
		if (calm) return show(score);
		const begun = performance.now();
		const step = (now) => {
			const k = Math.max(0, Math.min(1, (now - begun) / 1500));
			show(score * (1 - (1 - k) ** 4));
			if (k < 1) counting = requestAnimationFrame(step);
		};
		counting = requestAnimationFrame(step);
	}
	/** Back to the example, so an old score never stands under a newer answer. */
	function forget() {
		cancelAnimationFrame(counting);
		enter('example', TEXT.example);
		show(EXAMPLE);
		todo.hidden = false;
		band(EXAMPLE);
		explain(example.says);
		say(example.fixes);
		todo.textContent = TEXT.first;
	}

	form.addEventListener('submit', async (e) => {
		e.preventDefault();
		const typed = input.value.trim(), url = parseAddress(typed);
		// pressed again while the same address is being tested
		if (url && url.href === testing) return;
		current?.abort();
		contact.hidden = true;
		input.setAttribute('aria-invalid', String(!url));
		if (!url) {
			current = undefined;
			forget();
			status.textContent = TEXT.badAddress;
			return input.focus();
		}
		const mine = (current = new AbortController()), address = typed.replace(/^https?:\/\//i, '').replace(/\/$/, '');
		wait(address);
		testing = url.href;
		status.textContent = TEXT.running;
		const answer = await ask(url, mine.signal);
		// a newer test has taken over
		if (mine !== current) return;
		if (answer.error) {
			forget();
			contact.hidden = false;
			status.textContent = TEXT.errors[answer.error];
			if (form.getBoundingClientRect().top < 0) form.scrollIntoView({ block: 'start' });
			return;
		}
		say(answer.fixes.length ? answer.fixes.map(({ id, fact }) => [...TEXT.fixes[id], fact && TEXT.facts[id](fact)]) : [TEXT.nothing]);
		explain(TEXT.verdicts[band(answer.score)]);
		todo.textContent = answer.score >= 90 && !answer.fixes.some((f) => f.id === 'hidden') ? TEXT.polish : TEXT.first;
		todo.hidden = !answer.fixes.length;
		talk.href = `${contact.href.split('?')[0]}?text=${encodeURIComponent(TEXT.message(address, answer.score))}`;
		slow.textContent = answer.wait ? TEXT.time(answer.wait) : '';
		status.textContent = [TEXT.result(address, answer.score), slow.textContent].join(' ').trim();
		enter('done', TEXT.done(address));
		countTo(answer.score);
	});
	// the same test, started from the first screen
	const first = document.querySelector('.try'), site = first.querySelector('input'), note = first.querySelector('[role=status]'), about = note.textContent;
	first.addEventListener('submit', (e) => {
		e.preventDefault();
		const typed = site.value.trim(), fine = Boolean(parseAddress(typed));
		site.setAttribute('aria-invalid', String(!fine));
		note.textContent = fine ? about : TEXT.badAddress;
		if (!fine) return site.focus();
		site.blur();
		input.value = typed;
		form.requestSubmit();
	});
	again.addEventListener('click', () => {
		input.value = '';
		form.scrollIntoView({ block: 'start' });
		input.focus({ preventScroll: true });
	});

	const seen = new IntersectionObserver(([e]) => {
		if (!e.isIntersecting) return;
		seen.disconnect();
		if (!current) countTo(EXAMPLE);
	}, { threshold: 0.5 });
	seen.observe(number.parentElement);
	// shows the section and the field on the first screen (style.css)
	document.documentElement.classList.add('checker');
}

if (KEY && AbortSignal.any) start();
