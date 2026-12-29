import { figures } from '#lib/figures.ts';
import { inPlace } from '#lib/places.ts';
import type { Content } from './types.ts';

const { count, size, time } = figures('pt-PT', ['segundo', 'segundos']);

export const pt: Content = {
	nav: { skip: 'Saltar para o conteúdo', test: 'Testar o site', talk: 'Falar connosco', otherLanguage: 'English version' },
	hero: {
		lines: ['Negócios da\u00a0Madeira,', 'fáceis de encontrar'],
		lead: 'Sites, Google, redes sociais e marca para quem trabalha cá',
		talk: 'Falar connosco',
		test: 'Testar o meu site',
		question: 'O seu site abre depressa?',
		free: 'Testar grátis',
		sent: 'O endereço é enviado ao Google.'
	},
	services: {
		title: 'O que fazemos',
		list: [
			{ scene: 'site', title: 'Sites', text: 'Rápidos no telemóvel e fáceis de atualizar sem nos ligar.' },
			{ scene: 'google', title: 'Google', text: 'Para aparecer quando alguém aqui perto procura o que vende.' },
			{ scene: 'social', title: 'Redes sociais', text: 'Fotografias tiradas na sua casa, legendas que soam a si.' },
			{ scene: 'brand', title: 'Marca', text: 'Logótipo e cores que servem na ementa, na carrinha e na porta.' },
			{ scene: 'ads', title: 'Anúncios', text: 'No Google e no Instagram, com o orçamento que definir.' }
		]
	},
	found: {
		title: 'Como me encontram hoje?',
		lead: 'Antes de ligar, um cliente procura cinco coisas.',
		switchLabel: 'Antes ou depois',
		before: 'Hoje',
		after: 'Depois de nós',
		note: 'Exemplo inventado de um restaurante.',
		rows: [
			{ label: 'Horário', before: 'O Google diz fechado', after: 'Aberto até às 22h' },
			{ label: 'Ementa', before: 'Uma fotografia desfocada', after: 'A de hoje, com preços' },
			{ label: 'Telefone', before: 'O número antigo', after: 'Um toque e está a ligar' },
			{ label: 'Fotografias', before: 'Duas, de clientes', after: 'A sala, os pratos, a vista' },
			{ label: 'Caminho', before: 'O mapa leva à rua errada', after: 'Até à porta' }
		]
	},
	rock: {
		title: 'Porquê Basalto?',
		text: 'É a rocha de que estas ilhas são feitas, e a areia preta desta página. Estas colunas estão no Porto Santo.',
		alt: 'Parede de colunas de basalto no Porto Santo'
	},
	test: {
		title: 'O meu site está bom?',
		lead: 'O Google abre-o num telemóvel e dá-lhe uma nota. Fica a saber as três coisas a corrigir primeiro.',
		label: 'Endereço do seu site',
		placeholder: 'oseunegocio.pt',
		button: 'Testar',
		sentToGoogle: 'O endereço é enviado ao Google para fazer o teste.',
		example: {
			title: 'Exemplo',
			says: ['Abre devagar no telemóvel', 'Este exemplo é inventado. Teste o seu site para ver a nota dele.'],
			fixes: [
				['As fotografias são maiores do que o ecrã', 'Demoram mais a abrir, sem ficarem melhores.'],
				['Não se consegue tocar no telefone', 'Quem quer ligar tem de copiar o número.'],
				['O Google não sabe o nome da página', 'Sem título, escolhe um por si.']
			]
		},
		waiting: ['O Google está a abrir o site', 'Costuma demorar entre 10 e 30 segundos. O resultado aparece aqui.'],
		verdicts: [
			['Abre devagar no telemóvel', 'Quem o visita fica à espera, e há quem desista antes de o ver.'],
			['Podia abrir mais depressa no telemóvel', 'Funciona, mas faz esperar quem tem rede fraca ou um telemóvel mais antigo.'],
			['Abre depressa no telemóvel', 'Quem o visita quase não espera. É uma boa nota.']
		],
		outOf: 'em 100',
		scale: 'Nota do Google à velocidade, de 0 a 100',
		bands: [['Lento', '0 a 49'], ['Médio', '50 a 89'], ['Rápido', '90 a 100']],
		talk: 'Pedir ajuda no WhatsApp',
		again: 'Testar outro site',
		askAbout: (address, score) => `Olá, testei o site ${address} e teve ${score} em 100. Podem ajudar?`,
		fixFirst: 'O que corrigir primeiro',
		polish: 'Para ficar ainda melhor',
		testing: 'A testar…',
		testingAddress: (address) => `A testar ${address}`,
		done: (address) => `Teste terminado: ${address}`,
		running: 'O Google está a abrir o site. Pode demorar meio minuto.',
		result: (address, score) => `${address}: ${score} em 100 em velocidade no telemóvel.`,
		badAddress: 'Escreva um endereço, por exemplo oseunegocio.pt.',
		nothingUrgent: ['Nada de urgente', 'O Google não encontrou nada importante a corrigir.'],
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
		time: (ms) => `Num telemóvel com rede lenta, o conteúdo principal demora cerca de ${time(ms)} a aparecer.`,
		here: 'Neste site: ',
		facts: {
			images: (n) => `cerca de ${size(n)} a mais`,
			script: (n) => `cerca de ${size(n)} de código que não usa`,
			blocking: (n) => `podia aparecer cerca de ${time(n)} mais cedo`,
			server: (n) => `demorou ${time(n)} a responder`,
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
	price: { title: 'Quanto custa?', text: 'Depende do que precisa. Recebe o preço e a data por escrito antes de começarmos.' },
	close: {
		title: 'Tem um negócio na Madeira?',
		titleIn: (p) => `Tem um negócio ${inPlace(p, 'pt')}?`,
		message: (p) => `Olá, tenho um negócio ${p ? inPlace(p, 'pt') : 'na Madeira'}.`,
		label: 'Onde fica?',
		choose: 'Escolha a localidade'
	},
	footer: {
		about: 'A Basalto Digital é um estúdio de duas pessoas na Madeira: uma desenha, a outra programa.',
		privacy: 'Privacidade',
		photo: 'Fotografia, aqui a preto e branco',
		terrain: 'Relevo'
	}
};
