/**
 * Conteúdos institucionais da KAPELLA Studio.
 * Contactos reais (ficha de dados da empresa). Morada e horário ainda por confirmar.
 */
export const SITE = {
  name: 'KAPELLA Studio',
  tagline: 'Atelier de arquitetura e escola de projeto',
  description:
    'Atelier de arquitetura em Luanda. Fazemos projetos, plantas e interiores, e damos cursos de desenho e projeto.',
  contacts: {
    phone: '+244 943 808 758', // telefone principal (usado nos botões "Ligar")
    phones: ['+244 943 808 758', '+244 952 068 407'],
    whatsapp: '244952068407', // só dígitos, com indicativo (para wa.me)
    whatsappDisplay: '+244 952 068 407',
    email: 'capellastudiogeral@gmail.com',
    address: 'Luanda, Angola', // TODO: confirmar morada do atelier
    hours: 'Segunda a sexta, das 8h às 17h', // TODO: confirmar horário
  },
  // Deixar vazio para esconder. label = texto mostrado no site.
  social: [
    { name: 'Instagram', label: '@kapella.studioo', url: 'https://www.instagram.com/kapella.studioo/' },
    { name: 'Facebook', label: 'KAPELLA Estúdio', url: '' }, // TODO: link da página
    { name: 'TikTok', label: '', url: '' },
  ],
};

/**
 * Serviços do atelier. "subject" liga ao assunto do formulário de contacto (backend).
 * icon: nome do ícone lucide-react (ver components/ServiceIcon.jsx)
 */
export const SERVICES = [
  {
    key: 'architecture_project',
    icon: 'building',
    title: 'Projetos de arquitetura',
    summary: 'Moradias, edifícios e lojas. Tratamos do projeto desde a primeira ideia até ao licenciamento.',
    points: ['Estudo prévio e conceito', 'Anteprojeto e projeto de execução', 'Apoio ao licenciamento'],
  },
  {
    key: 'floor_plans',
    icon: 'ruler',
    title: 'Plantas e desenho técnico',
    summary: 'Plantas, cortes e alçados prontos a entregar na administração ou a levar para a obra.',
    points: ['Levantamentos e plantas', 'Cortes, alçados e pormenores', 'Peças desenhadas para licenciamento'],
  },
  {
    key: 'interior_design',
    icon: 'sofa',
    title: 'Design de interiores',
    summary: 'Ajudamos a organizar a casa ou o escritório e a escolher materiais, cores e mobiliário.',
    points: ['Layout e circulação', 'Materiais, cor e iluminação', 'Visualização 3D'],
  },
  {
    key: 'training',
    icon: 'graduation',
    title: 'Cursos e formação',
    summary: 'Ensinamos o que fazemos no atelier, em cursos presenciais e online.',
    points: ['Cursos online ao seu ritmo', 'Formações presenciais', 'Acompanhamento por arquitetos'],
  },
];

export const PROCESS = [
  { title: 'Conversa inicial', text: 'Falamos consigo sobre a ideia, o terreno e o orçamento.' },
  { title: 'Conceito', text: 'Fazemos o estudo prévio e mostramos as primeiras propostas.' },
  { title: 'Projeto', text: 'Desenhamos as plantas, cortes, alçados e tudo o que o licenciamento pede.' },
  { title: 'Acompanhamento', text: 'Acompanhamos a obra para que seja feita como está no projeto.' },
];
