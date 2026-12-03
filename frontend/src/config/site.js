/**
 * Conteúdos institucionais da Capella Studio.
 * ⚠️ Os contactos abaixo são provisórios — substituir pelos dados reais da empresa.
 */
export const SITE = {
  name: 'Capella Studio',
  tagline: 'Atelier de arquitetura e escola de projeto',
  description:
    'Projetos de arquitetura, plantas e formação para quem quer aprender a desenhar e a construir melhor.',
  contacts: {
    phone: '+244 900 000 000', // TODO: telefone real
    whatsapp: '244900000000', // TODO: número WhatsApp (só dígitos, com indicativo)
    email: 'geral@capellastudio.ao', // TODO: email real
    address: 'Luanda, Angola', // TODO: morada do atelier
    hours: 'Seg – Sex · 08h00 – 17h00',
  },
  social: {
    instagram: '', // TODO: links das redes sociais (deixar vazio para esconder)
    facebook: '',
    linkedin: '',
  },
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
