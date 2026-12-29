// Puts every text of the site, in both languages, on one page for people to read and comment on.
// npm run texts            Writes docs/textos-para-ler.html (not kept in git) from the texts the site itself uses.
import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const load = (file) => vite.ssrLoadModule(`/src/lib/${file}.ts`);
const [{ content }, { service }, { privacy }, { seo }, { PLACES, inPlace }] = await Promise.all(
	['content/index', 'content/service', 'content/privacy', 'seo', 'places'].map(load)
);
await vite.close();

const { pt, en } = content;
const funchal = PLACES[0];
/** Pairs two texts, or two lists or groups of texts with the same shape. */
function pair(key, a, b, label = '') {
	if (typeof a === 'string') return [{ key, label, pt: a, en: b }];
	return Object.keys(a).filter((k) => k !== 'scene').flatMap((k) => pair(`${key}.${k}`, a[k], b[k], label));
}
const from = (key, label) => {
	const get = (o) => key.split('.').slice(1).reduce((v, k) => v[k], o);
	return pair(key, get(pt), get(en), label);
};
const servicePage = (page) => {
	const [a, b] = [service.pt, service.en];
	const parts = ['get', 'steps', 'need', 'price', 'noPromise'].filter((k) => a[page][k]);
	return [
		...pair(`${page}.title`, a[page].title, b[page].title, 'Título'),
		...pair(`${page}.intro`, a[page].intro, b[page].intro, 'Introdução'),
		...parts.flatMap((k) => [...pair(`${page}.head.${k}`, a.heads[k], b.heads[k], 'Subtítulo'), ...pair(`${page}.${k}`, a[page][k], b[page][k])])
	];
};
const P = [privacy.pt, privacy.en];
const priv = (k, label) => pair(`privacidade.${k}`, P[0][k], P[1][k], label);

const ask = (key, text) => ({ key: `decidir.${key}`, ask: text });
const sections = [
	{ id: 'decidir', title: 'Só vocês sabem', lead: 'O site promete estas coisas. Se alguma não for verdade, escrevam o que muda.', rows: [
		ask('editor', 'Todos os sites que fizerem trazem um editor simples, para o cliente mudar textos, fotografias, horários e preços sozinho.'),
		ask('fotografias', 'As fotografias tiradas no local fazem parte de cada site. A mesma página diz que as fotografias mudam o preço: estão incluídas ou pagam-se à parte?'),
		ask('preco', 'O preço e a data vão sempre por escrito, antes de começarem.'),
		ask('desenho', 'O cliente vê o desenho antes de programarem, e podem conversar em pessoa.'),
		ask('telemoveis', 'Cada site é testado em telemóveis a sério antes de ser publicado.'),
		ask('resumo', 'No serviço de Google, o cliente recebe um resumo com quantas pessoas o encontraram e o que procuravam.'),
		ask('teste', 'Quando o teste do site falha, o cliente pode escrever-vos e fazem o teste por ele.'),
		ask('dados', 'Respondem no prazo de um mês a quem perguntar pelos seus dados, e apagam as conversas de que já não precisam.')
	] },
	{ id: 'inicio', title: 'Página inicial', rows: [
		...from('inicio.hero.lines', 'Título'), ...from('inicio.hero.lead', 'Por baixo do título'),
		...from('inicio.hero.talk', 'Botão'), ...from('inicio.hero.test', 'Botão'), ...from('inicio.hero.question', 'Campo'), ...from('inicio.hero.free', 'Botão'), ...from('inicio.hero.sent', 'Nota'),
		...from('inicio.services.title', 'Título'), ...from('inicio.services.list'),
		...from('inicio.found.title', 'Título'), ...from('inicio.found.lead'),
		...from('inicio.found.before', 'Botão'), ...from('inicio.found.after', 'Botão'), ...from('inicio.found.rows'), ...from('inicio.found.note', 'Nota'),
		...from('inicio.rock.title', 'Título'), ...from('inicio.rock.text'),
		...from('inicio.price.title', 'Título'), ...from('inicio.price.text')
	] },
	{ id: 'teste', title: 'Teste do site', lead: 'O que aparece antes, durante e depois do teste.', rows: [
		...from('teste.test.title', 'Título'), ...from('teste.test.lead'), ...from('teste.test.label', 'Campo'), ...from('teste.test.placeholder', 'Exemplo no campo'),
		...from('teste.test.button', 'Botão'), ...from('teste.test.sentToGoogle', 'Nota'), ...from('teste.test.example.fixes', 'Exemplo'), ...from('teste.test.example.says', 'Nota'), ...from('teste.test.waiting', 'Durante o teste'), ...from('teste.test.verdicts', 'Resultado'),
		...pair('teste.test.time', pt.test.time(20_000), en.test.time(20_000), 'Resultado'), ...Object.keys(pt.test.facts).flatMap((k) => pair(`teste.test.facts.${k}`, pt.test.here + pt.test.facts[k](1_500_000), en.test.here + en.test.facts[k](1_500_000), 'Números do site')),
		...from('teste.test.running', 'Durante o teste'), ...pair('teste.test.result', pt.test.result(pt.test.placeholder, 72), en.test.result(en.test.placeholder, 72), 'Resultado'),
		...from('teste.test.nothingUrgent', 'Sem problemas'), ...from('teste.test.badAddress', 'Endereço errado'), ...from('teste.test.errors', 'Quando falha')
	] },
	{ id: 'problemas', title: 'Problemas que o teste encontra', lead: 'As 17 frases novas, que ainda ninguém leu. O dono do negócio vê as três mais importantes para o seu site.', rows: from('problemas.test.fixes') },
	{ id: 'contacto', title: 'Contacto e localidades', lead: 'O título e a mensagem mudam com a localidade escolhida.', rows: [
		...from('contacto.close.title', 'Título'), ...pair('contacto.close.titleIn', pt.close.titleIn(funchal), en.close.titleIn(funchal), 'Com localidade'),
		...from('contacto.close.label', 'Campo'), ...from('contacto.close.choose', 'Campo'),
		...pair('contacto.close.message', pt.close.message(null), en.close.message(null), 'Mensagem de WhatsApp'),
		...pair('contacto.close.messageIn', pt.close.message(funchal), en.close.message(funchal), 'Com localidade'),
		...PLACES.map((p) => ({ key: `contacto.localidade.${p.name}`, label: '', pt: inPlace(p, 'pt'), en: inPlace(p, 'en') }))
	] },
	{ id: 'sites', title: 'Página Sites', rows: servicePage('sites') },
	{ id: 'google', title: 'Página Google', rows: servicePage('google') },
	{ id: 'privacidade', title: 'Privacidade', lead: 'Também tem de ser lida por um advogado ou contabilista.', rows: [
		...priv('title', 'Título'), ...priv('intro', 'Introdução'), ...priv('draft', 'Aviso, até ser revista'),
		...pair('privacidade.who', P[0].who, P[1].who), ...priv('parts'), ...priv('yours')
	] },
	{ id: 'resto', title: 'Menu, rodapé e página não encontrada', rows: [
		...from('resto.nav', 'Menu'), ...from('resto.footer', 'Rodapé'),
		{ key: 'resto.reclamacoes', label: 'Rodapé', pt: 'Livro de Reclamações', en: 'Livro de Reclamações' },
		...pair('resto.404', ['Página não encontrada | Basalto Digital', 'Esta página não existe', 'Ir para o início'], ['', 'This page doesn’t exist.', 'Go to the home page'], 'Não encontrada'),
		...from('resto.found.switchLabel', 'Só para leitores de ecrã'), ...from('resto.rock.alt', 'Descrição da fotografia')
	] },
	{ id: 'pesquisa', title: 'Como aparece no Google', lead: 'O título e a descrição de cada página nos resultados e ao partilhar.', rows: ['home', 'sites', 'google', 'privacy'].flatMap((p) => [
		...pair(`pesquisa.${p}.title`, seo.pt[p].title, seo.en[p].title, 'Título'), ...pair(`pesquisa.${p}.description`, seo.pt[p].description, seo.en[p].description, 'Descrição')
	]) }
];

const template = readFileSync(new URL('./texts.html', import.meta.url), 'utf8');
writeFileSync('docs/textos-para-ler.html', template.replace('/*SECTIONS*/[]', () => JSON.stringify(sections).replaceAll('<', '\\u003c')));
console.log(`docs/textos-para-ler.html: ${sections.reduce((n, s) => n + s.rows.length, 0)} texts`);
