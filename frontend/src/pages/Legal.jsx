import { Link } from 'react-router-dom';
import { PageHeader } from '../components/ui';
import { SITE } from '../config/site';

const { contacts } = SITE;

/** Data da última revisão destes textos (mudar sempre que forem alterados) */
const UPDATED = '3 de dezembro de 2026';

const SECTIONS = [
  {
    key: 'termos',
    title: 'Termos de utilização',
    parts: [
      {
        h: 'Quem somos',
        p: [
          `Este site e a plataforma de cursos pertencem à ${SITE.name}, atelier de arquitetura com sede em ${contacts.address}. Ao criar uma conta ou ao comprar um curso, aceita estes termos.`,
        ],
      },
      {
        h: 'A sua conta',
        p: [
          'Os dados que indica no registo devem ser verdadeiros. A conta é pessoal: não a partilhe nem empreste a palavra-passe.',
          'É responsável pelo que for feito com a sua conta. Se suspeitar que alguém a está a usar, mude a palavra-passe e avise-nos.',
        ],
      },
      {
        h: 'Compra e acesso aos cursos',
        p: [
          'Os preços aparecem em kwanzas na página de cada curso. O pagamento é feito pelas formas indicadas no momento da compra e o acesso abre quando confirmarmos o pagamento.',
          'Depois de comprado, o curso fica disponível na sua conta para ver ao seu ritmo. Se um curso deixar de estar à venda, quem já o comprou continua a ter acesso.',
          'Se tiver um problema com uma compra, fale connosco. Analisamos cada caso, incluindo pedidos de reembolso, de acordo com a lei aplicável.',
        ],
      },
      {
        h: 'Conteúdos dos cursos',
        p: [
          `Os vídeos, textos, desenhos e materiais dos cursos são da ${SITE.name} ou dos seus instrutores. Pode usá-los para aprender, mas não os pode copiar, gravar, revender ou publicar noutros sítios.`,
          'Os vídeos levam uma marca com o nome e email de quem está a ver. Se encontrarmos conteúdo partilhado sem autorização, podemos suspender a conta de onde saiu.',
        ],
      },
      {
        h: 'Dúvidas e participação',
        p: [
          'Nas dúvidas das aulas escreva com respeito e sobre o tema do curso. Podemos apagar mensagens ofensivas, publicidade ou dados pessoais de terceiros.',
        ],
      },
      {
        h: 'Suspensão da conta',
        p: [
          'Podemos suspender ou fechar uma conta que não cumpra estes termos, por exemplo por partilha de conteúdos ou de acesso. Sempre que possível, avisamos antes e explicamos o motivo.',
        ],
      },
      {
        h: 'Alterações',
        p: [
          'Podemos atualizar estes termos. A data da última revisão aparece no topo desta página e, se a mudança for importante, avisamos por email ou na plataforma.',
        ],
      },
    ],
  },
  {
    key: 'privacidade',
    title: 'Política de privacidade',
    parts: [
      {
        h: 'Que dados recolhemos',
        list: [
          'Dados da conta: nome, email e palavra-passe (guardada cifrada; nem nós a conseguimos ler).',
          'Compras: cursos encomendados, forma de pagamento, comprovativos que envia e faturas.',
          'Utilização dos cursos: aulas concluídas, dúvidas e respostas que escreve.',
          'Pedidos de contacto: nome, email, telefone (se o indicar) e a mensagem.',
          'Dados técnicos: o endereço de rede de quem abre um vídeo, usado na hora para proteger o link e não guardado.',
        ],
      },
      {
        h: 'Para que os usamos',
        list: [
          'Criar e gerir a sua conta e dar acesso aos cursos que comprou.',
          'Confirmar pagamentos e emitir faturas.',
          'Enviar avisos sobre a conta, as encomendas, novas aulas e respostas às suas dúvidas.',
          'Responder aos pedidos de contacto e de orçamento.',
          'Proteger a plataforma e os conteúdos contra acessos e cópias não autorizados.',
        ],
        p: ['Não vendemos os seus dados e não os usamos para publicidade de terceiros.'],
      },
      {
        h: 'Com quem partilhamos',
        p: [
          'Só com os serviços de que precisamos para a plataforma funcionar, como o alojamento do site e o envio de emails, e apenas o necessário. Os instrutores veem o nome e o email dos alunos dos seus cursos. Nas dúvidas das aulas, o seu nome aparece junto da pergunta para os outros alunos do mesmo curso. Podemos ainda ter de entregar dados às autoridades quando a lei o exigir.',
        ],
      },
      {
        h: 'Durante quanto tempo os guardamos',
        p: [
          'Guardamos os dados enquanto a conta estiver ativa. Os documentos de compra (encomendas e faturas) ficam guardados durante o tempo que a lei fiscal obriga, mesmo que a conta seja apagada.',
        ],
      },
      {
        h: 'Cookies e armazenamento no navegador',
        p: [
          'Não usamos cookies de publicidade nem ferramentas de seguimento. O navegador guarda apenas o necessário para manter a sessão iniciada, e esse registo desaparece quando sai da conta.',
        ],
      },
      {
        h: 'Os seus direitos',
        p: [
          'Pode pedir para ver, corrigir ou apagar os seus dados, ou opor-se a que os usemos, nos termos da Lei da Proteção de Dados Pessoais de Angola (Lei n.º 22/11). O nome e o email pode mudá-los a qualquer momento no seu perfil.',
          `Para os outros pedidos, escreva para ${contacts.email} a partir do email da sua conta. Respondemos o mais depressa possível.`,
        ],
      },
      {
        h: 'Segurança',
        p: [
          'As palavras-passe são guardadas cifradas, as ligações ao site são protegidas e os vídeos e documentos só se abrem com links temporários. Nenhum sistema é infalível, por isso use uma palavra-passe que não use noutros sítios.',
        ],
      },
    ],
  },
];

export default function Legal() {
  return (
    <>
      <PageHeader
        eyebrow="Informação legal"
        title={
          <>
            Termos e <span className="italic-accent">privacidade</span>
          </>
        }
        lead={`As regras de utilização da plataforma e a forma como a ${SITE.name} trata os seus dados.`}
        crumbs={[{ label: 'Termos e privacidade' }]}
      />

      <section className="section">
        <div className="container info-layout">
          <nav className="info-toc" aria-label="Nesta página">
            <span className="info-toc__title">Nesta página</span>
            {SECTIONS.map((s) => (
              <a key={s.key} href={`#${s.key}`}>
                {s.title}
              </a>
            ))}
            <span className="info-toc__date">Atualizado a {UPDATED}</span>
          </nav>

          <div className="info-body legal">
            {SECTIONS.map((s) => (
              <article key={s.key} id={s.key} className="legal__section">
                <h2 className="h2">{s.title}</h2>
                {s.parts.map((part, i) => (
                  <div key={part.h} className="legal__part">
                    <h3 className="h4">
                      <span className="legal__num">{i + 1}.</span> {part.h}
                    </h3>
                    {part.list && (
                      <ul>
                        {part.list.map((li) => (
                          <li key={li}>{li}</li>
                        ))}
                      </ul>
                    )}
                    {part.p?.map((t) => (
                      <p key={t}>{t}</p>
                    ))}
                  </div>
                ))}
              </article>
            ))}

            <p className="legal__contact">
              Tem dúvidas sobre estes textos? <Link to="/contact">Fale connosco</Link> ou veja a{' '}
              <Link to="/help">página de ajuda</Link>.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
