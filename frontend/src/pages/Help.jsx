import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, MessageCircle, Phone, Search } from 'lucide-react';
import { PageHeader } from '../components/ui';
import { SITE } from '../config/site';

const { contacts } = SITE;

/** Perguntas frequentes, por tema. "a" pode ter JSX (links). */
const TOPICS = [
  {
    key: 'conta',
    title: 'Conta e acesso',
    items: [
      {
        q: 'Como crio uma conta?',
        a: (
          <>
            Carregue em <Link to="/register">Criar conta</Link>, escreva o seu nome, email e uma palavra-passe com pelo
            menos 8 caracteres. A conta fica pronta logo a seguir e recebe um email de boas-vindas.
          </>
        ),
      },
      {
        q: 'Esqueci-me da palavra-passe. O que faço?',
        a: (
          <>
            Na página de entrada carregue em <Link to="/forgot-password">Esqueci-me da palavra-passe</Link> e indique o
            seu email. Enviamos um link para escolher uma palavra-passe nova. Se não o encontrar, veja na pasta de spam.
          </>
        ),
      },
      {
        q: 'Como mudo o meu nome, email ou palavra-passe?',
        a: (
          <>
            Depois de entrar, abra o menu com o seu nome e escolha <strong>Perfil</strong>. Quando muda a palavra-passe,
            as sessões abertas noutros aparelhos são terminadas.
          </>
        ),
      },
      {
        q: 'Posso usar a mesma conta no telemóvel e no computador?',
        a: 'Sim. Entre com o mesmo email e palavra-passe em cada aparelho. O progresso dos cursos fica guardado na conta.',
      },
      {
        q: 'Quero apagar a minha conta.',
        a: (
          <>
            Envie-nos um pedido pelo <Link to="/contact">formulário de contacto</Link> ou para {contacts.email}, a partir
            do email da conta. Tratamos do pedido e confirmamos quando estiver feito.
          </>
        ),
      },
    ],
  },
  {
    key: 'cursos',
    title: 'Cursos e aulas',
    items: [
      {
        q: 'Como começo um curso?',
        a: (
          <>
            Escolha o curso no <Link to="/courses">catálogo</Link>. Se for gratuito, carregue em <strong>Inscrever</strong>{' '}
            e começa logo. Se for pago, faça a encomenda e envie o comprovativo; o acesso abre quando confirmarmos o
            pagamento.
          </>
        ),
      },
      {
        q: 'Durante quanto tempo tenho acesso a um curso?',
        a: 'Depois de comprar, o curso fica na sua conta, em «Os meus cursos». Pode ver as aulas as vezes que quiser e ao seu ritmo.',
      },
      {
        q: 'Posso descarregar os vídeos?',
        a: 'Não. Os vídeos só se veem dentro da plataforma, com a sua conta. Os materiais de apoio (PDF, folhas de exercícios) podem ser descarregados na página de cada aula.',
      },
      {
        q: 'Como tiro dúvidas sobre uma aula?',
        a: 'Em cada aula há um separador de dúvidas. Escreva a pergunta e o instrutor responde ali. Recebe uma notificação quando houver resposta.',
      },
      {
        q: 'Como sei que terminei um curso?',
        a: 'Marque cada aula como concluída no fim. A barra de progresso mostra quanto falta e, quando chegar a 100%, o curso fica marcado como concluído.',
      },
    ],
  },
  {
    key: 'pagamentos',
    title: 'Pagamentos',
    items: [
      {
        q: 'Como pago um curso?',
        a: 'Na página do curso carregue em Comprar e escolha a forma de pagamento. Mostramos os dados para pagar e o valor exato. Depois de pagar, envie o comprovativo na página da encomenda.',
      },
      {
        q: 'Que formatos de comprovativo aceitam?',
        a: 'Fotografia ou captura de ecrã (JPG ou PNG) ou PDF, até 5 MB. Confirme que se vê bem o valor, a data e a referência.',
      },
      {
        q: 'Quanto tempo demora a confirmação?',
        a: `Confirmamos os pagamentos em dias úteis (${contacts.hours.toLowerCase()}). Normalmente fica tratado no mesmo dia. Recebe uma notificação e um email quando o acesso abrir.`,
      },
      {
        q: 'O meu comprovativo foi rejeitado. E agora?',
        a: (
          <>
            Na encomenda aparece o motivo. Corrija o que for preciso e envie um comprovativo novo na mesma encomenda. Pode
            ver todas as encomendas em <Link to="/orders">As minhas encomendas</Link>.
          </>
        ),
      },
      {
        q: 'Recebo fatura?',
        a: 'Sim. Depois de confirmarmos o pagamento, a fatura fica disponível na página da encomenda e avisamos quando estiver pronta.',
      },
    ],
  },
  {
    key: 'tecnico',
    title: 'Problemas técnicos',
    items: [
      {
        q: 'O vídeo não abre ou fica parado.',
        a: 'Verifique a ligação à internet e recarregue a página. Os links dos vídeos expiram passado algum tempo e só funcionam na rede de quem os abriu, por isso, se mudou de rede (por exemplo, do Wi-Fi para os dados móveis), basta recarregar.',
      },
      {
        q: 'A página mostra «A sua sessão terminou».',
        a: 'Por segurança, a sessão termina quando a palavra-passe é mudada noutro aparelho ou quando sai da conta. Entre outra vez com o seu email e palavra-passe.',
      },
      {
        q: 'Que aparelhos e navegadores funcionam?',
        a: 'A plataforma funciona no telemóvel, tablet e computador, nas versões recentes do Chrome, Safari, Edge e Firefox.',
      },
    ],
  },
  {
    key: 'atelier',
    title: 'Atelier e projetos',
    items: [
      {
        q: 'Como peço um orçamento para um projeto?',
        a: (
          <>
            Use o <Link to="/contact">formulário de contacto</Link> e escolha o serviço que procura. Conte-nos a ideia, a
            localização e, se tiver, a área do terreno. Respondemos com os próximos passos.
          </>
        ),
      },
      {
        q: 'Onde posso ver trabalhos do atelier?',
        a: (
          <>
            No <Link to="/portfolio">portfólio</Link> encontra projetos de moradias, espaços comerciais, interiores e
            plantas.
          </>
        ),
      },
    ],
  },
];

const textOf = (node) => {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  return textOf(node.props?.children);
};

const normalize = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export default function Help() {
  const [query, setQuery] = useState('');

  const topics = useMemo(() => {
    const q = normalize(query.trim());
    if (!q) return TOPICS;
    return TOPICS.map((t) => ({
      ...t,
      items: t.items.filter((it) => normalize(`${it.q} ${textOf(it.a)}`).includes(q)),
    })).filter((t) => t.items.length > 0);
  }, [query]);

  const searching = query.trim().length > 0;

  return (
    <>
      <PageHeader
        eyebrow="Ajuda"
        title={
          <>
            Como podemos <span className="italic-accent">ajudar?</span>
          </>
        }
        lead="Respostas às perguntas mais comuns sobre a conta, os cursos e os pagamentos."
        crumbs={[{ label: 'Ajuda' }]}
      >
        <label className="help-search">
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Procurar, por exemplo «comprovativo»"
            aria-label="Procurar na ajuda"
          />
        </label>
      </PageHeader>

      <section className="section">
        <div className="container info-layout">
          <nav className="info-toc" aria-label="Temas">
            <span className="info-toc__title">Temas</span>
            {TOPICS.map((t) => (
              <a key={t.key} href={`#${t.key}`}>
                {t.title}
              </a>
            ))}
          </nav>

          <div className="info-body">
            {topics.length === 0 && (
              <p className="muted">
                Não encontrámos nada sobre «{query.trim()}». Experimente outra palavra ou fale connosco.
              </p>
            )}

            {topics.map((t) => (
              <div key={t.key} id={t.key} className="faq-group">
                <h2 className="h3">{t.title}</h2>
                {t.items.map((it) => (
                  <details key={it.q} className="faq" open={searching}>
                    <summary>{it.q}</summary>
                    <div className="faq__answer">{it.a}</div>
                  </details>
                ))}
              </div>
            ))}

            <div className="help-contact">
              <div>
                <h2 className="h3">Não encontrou a resposta?</h2>
                <p className="muted">Fale connosco. Respondemos em dias úteis, {contacts.hours.toLowerCase()}.</p>
              </div>
              <div className="help-contact__actions">
                <a className="btn" href={`https://wa.me/${contacts.whatsapp}`} target="_blank" rel="noreferrer">
                  <MessageCircle size={16} aria-hidden="true" /> WhatsApp
                </a>
                <a className="btn btn--outline" href={`mailto:${contacts.email}`}>
                  <Mail size={16} aria-hidden="true" /> Email
                </a>
                <a className="btn btn--outline" href={`tel:${contacts.phone.replace(/\s/g, '')}`}>
                  <Phone size={16} aria-hidden="true" /> Ligar
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
