/**
 * Conteúdos institucionais da Capella Studio.
 * Contactos reais (ficha de dados da empresa). Morada e horário ainda por confirmar.
 */
export const SITE = {
  name: 'Capella Studio',
  tagline: 'Atelier de arquitetura e escola de projeto',
  description:
    'Projetos de arquitetura, plantas e formação para quem quer aprender a desenhar e a construir melhor.',
  contacts: {
    phone: '+244 943 808 758', // telefone principal (usado nos botões "Ligar")
    phones: ['+244 943 808 758', '+244 952 068 407'],
    whatsapp: '244952068407', // só dígitos, com indicativo (para wa.me)
    whatsappDisplay: '+244 952 068 407',
    email: 'capellastudiogeral@gmail.com',
    address: 'Luanda, Angola', // TODO: confirmar morada do atelier
    hours: 'Seg – Sex · 08h00 – 17h00', // TODO: confirmar horário
  },
  // Deixar vazio para esconder. label = texto mostrado no site.
  social: [
    { name: 'Instagram', label: '@kapella.studioo', url: 'https://www.instagram.com/kapella.studioo/' },
    { name: 'Facebook', label: 'Kapella Estúdio', url: '' }, // TODO: link da página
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
    summary: 'Moradias, edifícios e espaços comerciais pensados do conceito ao licenciamento.',
    points: ['Estudo prévio e conceito', 'Anteprojeto e projeto de execução', 'Apoio ao licenciamento'],
  },
  {
    key: 'floor_plans',
    icon: 'ruler',
    title: 'Plantas e desenho técnico',
    summary: 'Plantas, cortes e alçados rigorosos, prontos para aprovação ou para obra.',
    points: ['Levantamentos e plantas', 'Cortes, alçados e pormenores', 'Peças desenhadas para licenciamento'],
  },
  {
    key: 'interior_design',
    icon: 'sofa',
    title: 'Design de interiores',
    summary: 'Espaços funcionais e com identidade, com escolha de materiais e mobiliário.',
    points: ['Layout e circulação', 'Materiais, cor e iluminação', 'Visualização 3D'],
  },
  {
    key: 'training',
    icon: 'graduation',
    title: 'Cursos e formação',
    summary: 'A experiência de atelier transformada em cursos presenciais e online.',
    points: ['Cursos online ao seu ritmo', 'Formações presenciais', 'Acompanhamento por arquitetos'],
  },
];

export const PROCESS = [
  { title: 'Conversa inicial', text: 'Ouvimos a sua ideia, necessidades, terreno e orçamento.' },
  { title: 'Conceito', text: 'Desenvolvemos o estudo prévio e as primeiras propostas.' },
  { title: 'Projeto', text: 'Plantas, cortes, alçados e peças para licenciamento.' },
  { title: 'Acompanhamento', text: 'Apoio na execução para que a obra respeite o projeto.' },
];
