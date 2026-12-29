import type { Lang } from '#lib/routes.ts';

export interface PrivacyText {
	title: string;
	intro: string;
	/** Shown until a lawyer or accountant has read the page, see SITE.privacyReviewed. */
	draft: string;
	who: { title: string; text: string; taxNumber: string };
	parts: { title: string; text: string }[];
	yours: { title: string; text: string; write: string; complain: string };
}

/** DRAFT: to be read by the founders' lawyer or accountant before launch. */
export const privacy: Record<Lang, PrivacyText> = {
	pt: {
		title: 'Privacidade',
		intro: 'Recolhemos o mínimo. Este site não tem cookies, contas nem formulários de contacto.',
		draft: 'Rascunho: este texto ainda vai ser revisto por um advogado ou contabilista.',
		who: { title: 'Quem somos', text: 'A Basalto Digital é um estúdio de duas pessoas na Madeira e responde pelos dados descritos nesta página.', taxNumber: 'NIF' },
		parts: [
			{ title: 'Se testar o seu site', text: 'O endereço que escreve vai do seu navegador diretamente para o Google, que faz o teste. O Google recebe também o seu endereço IP, como em qualquer pedido na internet. Nós não recebemos nem guardamos o endereço ou o resultado.' },
			{ title: 'Quando visita o site', text: 'O site está num servidor da OVHcloud em França, que recebe o seu endereço IP para lhe mostrar as páginas. O endereço IP, a página, a hora e o tipo de navegador ficam num registo técnico, que usamos só para resolver problemas e travar abusos. Os registos mais antigos vão sendo apagados. Não contamos visitas.' },
			{ title: 'A localidade que escolhe', text: 'Fica guardada só no seu navegador, até fechar o separador. Só a recebemos se nos escrever, porque vai na mensagem.' },
			{ title: 'Se nos escrever', text: 'Por WhatsApp ou email, recebemos o seu contacto e o que nos disser. Usamo-lo só para lhe responder e tratar do seu projeto. Guardamos a conversa enquanto for precisa para isso e, depois, só o que a lei obriga a guardar, como faturas. O WhatsApp é um serviço da Meta, com regras próprias.' },
			{ title: 'Porque podemos usar estes dados', text: 'Respondemos-lhe porque nos pediu. Guardamos o registo técnico porque temos interesse legítimo em que o site funcione e esteja protegido.' }
		],
		yours: {
			title: 'Os dados são seus',
			text: 'Pode pedir para ver, corrigir ou receber uma cópia do que temos sobre si, ou opor-se a que o usemos. Se pedir que se apaguem os dados, apagamos tudo o que a lei não obrigue a guardar. Respondemos no prazo de um mês.',
			write: 'Escreva-nos para',
			complain: 'Se achar que tratámos mal os seus dados, pode queixar-se à Comissão Nacional de Proteção de Dados:'
		}
	},
	en: {
		title: 'Privacy',
		intro: 'We collect as little as possible. This site has no cookies, accounts or contact forms.',
		draft: 'Draft: a lawyer or accountant still has to review this text.',
		who: { title: 'Who we are', text: 'Basalto Digital is a two-person studio in Madeira and is responsible for the data described on this page.', taxNumber: 'Portuguese tax number (NIF)' },
		parts: [
			{ title: 'If you test your site', text: 'The address you type goes straight from your browser to Google, which runs the test. Google also receives your IP address, as with any request on the internet. We don’t receive or keep the address or the result.' },
			{ title: 'When you visit', text: 'The site runs on an OVHcloud server in France, which receives your IP address to show you the pages. The IP address, the page, the time and the type of browser go into a technical log, which we use only to fix problems and stop abuse. The oldest entries are deleted as new ones come in. We don’t count visits.' },
			{ title: 'The place you choose', text: 'It’s kept only in your browser, until you close the tab. We only receive it if you write to us, because it’s in the message.' },
			{ title: 'If you write to us', text: 'By WhatsApp or email, we receive your contact details and whatever you tell us. We use them only to answer you and work on your project. We keep the conversation as long as that takes, and afterwards only what the law makes us keep, such as invoices. WhatsApp is run by Meta, under its own rules.' },
			{ title: 'Why we may use this data', text: 'We answer because you asked us to. We keep the technical log because we have a legitimate interest in the site working and staying protected.' }
		],
		yours: {
			title: 'It’s your data',
			text: 'You can ask to see, correct or get a copy of what we have about you, or object to us using it. If you ask us to delete it, we delete everything the law doesn’t make us keep. We answer within one month.',
			write: 'Write to us at',
			complain: 'If you think we’ve handled your data badly, you can complain to the Portuguese data protection authority:'
		}
	}
};
