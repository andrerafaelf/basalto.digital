// "O meu site está bom?": asks Google PageSpeed to test an address as a phone would see it.
import { KEY } from './key.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lang = document.documentElement.lang === 'pt' ? 'pt' : 'en';
const PATIENCE = 60_000, EXAMPLE = 41;

const TEXT = {
	pt: {
		running: 'O Google está a abrir o site. Pode demorar meio minuto.',
		result: (address, score) => `${address}: ${score} em 100 em velocidade no telemóvel.`,
		example: 'Exemplo', testing: (address) => `A testar ${address}`, button: ['Testar', 'A testar…'],
		done: (address, score) => `Pronto: ${address} ${score >= 90 ? 'é rápido' : score >= 50 ? 'podia ser mais rápido' : 'é lento'}`,
		badAddress: 'Escreva um endereço, por exemplo oseunegocio.pt.',
		nothing: 'Nada de urgente',
		fixes: {
			hidden: 'O site está escondido do Google',
			images: 'As fotografias são demasiado pesadas',
			blocking: 'A página espera por ficheiros antes de mostrar alguma coisa',
			script: 'Há código a mais a atrasar a página',
			server: 'O alojamento demora a responder',
			title: 'O Google não sabe o nome da página',
			jumps: 'A página salta enquanto abre',
			outside: 'Serviços de outras empresas atrasam a página',
			zoom: 'Não se consegue aumentar o texto',
			tap: 'Os botões são difíceis de acertar com o dedo',
			names: 'Há botões ou campos sem nome para quem não vê o ecrã',
			contrast: 'Há texto difícil de ler, por falta de contraste',
			description: 'Falta a descrição da página para o Google',
			photoText: 'As fotografias não têm descrição',
			fonts: 'O texto demora a aparecer',
			cache: 'Quem volta tem de descarregar tudo outra vez',
			slow: 'A página demora a abrir num telemóvel'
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
		done: (address, score) => `Done: ${address} ${score >= 90 ? 'is fast' : score >= 50 ? 'could be faster' : 'is slow'}`,
		badAddress: 'Enter an address, for example yourbusiness.com.',
		nothing: 'Nothing urgent',
		fixes: {
			hidden: 'The site is hidden from Google',
			images: 'The photos are too heavy',
			blocking: 'The page waits for files before it shows anything',
			script: 'Too much code slows the page down',
			server: 'The hosting is slow to answer',
			title: 'Google can’t tell what the page is called',
			jumps: 'The page jumps around while it opens',
			outside: 'Other companies’ services slow the page down',
			zoom: 'The text can’t be enlarged',
			tap: 'Buttons are hard to hit with a finger',
			names: 'Some buttons or fields have no name for people who can’t see the screen',
			contrast: 'Some text is hard to read because of low contrast',
			description: 'The page has no description for Google',
			photoText: 'The photos have no description',
			fonts: 'The text takes a while to appear',
			cache: 'Returning visitors download everything again',
			slow: 'The page is slow to open on a phone'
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
	jumps: [350, 'cls-culprits-insight', 'unsized-images'],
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

/** Milliseconds a visitor would save. A layout that jumps is measured differently: 0.1 counts as one second. */
function costOf(audit, usual) {
	if (!audit || (audit.score ?? 1) >= 0.9) return 0;
	const { CLS = 0, ...times } = audit.metricSavings ?? {};
	return audit.metricSavings ? Math.max(CLS * 10_000, 0, ...Object.values(times)) : usual;
}

function read(report) {
	const result = report.lighthouseResult, speed = result?.categories.performance?.score;
	if (typeof speed !== 'number') return { error: 'unreachable' };
	const fixes = Object.entries(PROBLEMS)
		.map(([id, [usual, ...checks]]) => ({ id, cost: Math.max(0, ...checks.map((c) => costOf(result.audits[c], usual))) }))
		.filter((f) => f.cost > 0)
		.sort((a, b) => (a.cost === b.cost ? 0 : b.cost - a.cost))
		.map((f) => f.id)
		.slice(0, 3);
	if (!fixes.length && speed < 0.9) fixes.push('slow');
	return { score: Math.round(speed * 100), fixes };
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
	const [form, input, button, status, contact, panel, stage, number, arc, list, todo, note] = ['form', 'input', 'button', '[role=status]', 'form a', '.panel', '.stage', 'strong', '.arc', 'ul', '.todo', '.example'].map((s) => section.querySelector(s));
	const example = [...list.children].map((li) => li.textContent);
	let counting = 0, clock = 0, current, testing = '';

	const show = (score) => {
		number.textContent = Math.round(score);
		arc.setAttribute('stroke-dasharray', `${score} 100`);
	};
	const say = (fixes) => list.replaceChildren(...fixes.map((text) => Object.assign(document.createElement('li'), { textContent: text })));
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
		say(example);
		note.hidden = todo.hidden = false;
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
		note.hidden = true;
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
		say(answer.fixes.length ? answer.fixes.map((f) => TEXT.fixes[f]) : [TEXT.nothing]);
		todo.hidden = !answer.fixes.length;
		status.textContent = TEXT.result(address, answer.score);
		enter('done', TEXT.done(address, answer.score));
		countTo(answer.score);
	});

	const seen = new IntersectionObserver(([e]) => {
		if (!e.isIntersecting) return;
		seen.disconnect();
		if (!current) countTo(EXAMPLE);
	}, { threshold: 0.5 });
	seen.observe(number.parentElement);
	// shows the section and the link to it (style.css)
	document.documentElement.classList.add('checker');
}

if (KEY && AbortSignal.any) start();
