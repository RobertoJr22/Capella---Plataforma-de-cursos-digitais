import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, AtSign, CheckCircle2, Clock, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import api, { errorMessage, fieldErrors } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Field, PageHeader } from '../components/ui';
import { SITE } from '../config/site';
import useReveal from '../hooks/useReveal';

const SUBJECTS = [
  { key: 'architecture_project', label: 'Projeto de arquitetura' },
  { key: 'floor_plans', label: 'Plantas / desenho técnico' },
  { key: 'interior_design', label: 'Design de interiores' },
  { key: 'training', label: 'Cursos e formação' },
  { key: 'other', label: 'Outro assunto' },
];

function ContactInfo() {
  const { phones, whatsapp, whatsappDisplay, email, address, hours } = SITE.contacts;
  const items = [
    ...phones.map((p, i) => ({ icon: Phone, label: i === 0 ? 'Telefone' : 'Telefone alternativo', value: p, href: `tel:${p.replace(/\s/g, '')}` })),
    { icon: MessageCircle, label: 'WhatsApp', value: whatsappDisplay, href: `https://wa.me/${whatsapp}` },
    { icon: Mail, label: 'Email', value: email, href: `mailto:${email}` },
    ...SITE.social.filter((s) => s.url).map((s) => ({ icon: AtSign, label: s.name, value: s.label, href: s.url })),
    { icon: MapPin, label: 'Atelier', value: address },
    { icon: Clock, label: 'Horário', value: hours },
  ];

  return (
    <div className="contact-info">
      {items.map(({ icon: Icon, label, value, href }, i) => {
        const content = (
          <>
            <span className="contact-item__icon">
              <Icon aria-hidden="true" />
            </span>
            <span>
              <small>{label}</small>
              <strong>{value}</strong>
            </span>
          </>
        );
        const style = { '--delay': `${i * 0.06}s` };
        return href ? (
          <a key={label} href={href} className="contact-item reveal" style={style} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer">
            {content}
          </a>
        ) : (
          <div key={label} className="contact-item reveal" style={style}>
            {content}
          </div>
        );
      })}
    </div>
  );
}

export default function Contact() {
  const ref = useReveal();
  const { user } = useAuth();
  const [params] = useSearchParams();
  const initialSubject = SUBJECTS.some((s) => s.key === params.get('subject')) ? params.get('subject') : 'architecture_project';

  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: '',
    subject: initialSubject,
    message: '',
    website: '',
  });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [sent, setSent] = useState('');
  const [busy, setBusy] = useState(false);

  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    const local = {};
    if (!form.name.trim()) local.name = 'Indique o seu nome.';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) local.email = 'Indique um email válido.';
    if (form.message.trim().length < 10) local.message = 'Conte-nos um pouco mais (mínimo de 10 caracteres).';
    setErrors(local);
    if (Object.keys(local).length) return;

    setBusy(true);
    setError('');
    try {
      const payload = { ...form, name: form.name.trim(), email: form.email.trim(), message: form.message.trim() };
      if (!payload.website) delete payload.website;
      if (!payload.phone) delete payload.phone;
      const { data } = await api.post('/contact', payload);
      setSent(data.message);
      requestAnimationFrame(() =>
        document.querySelector('.form-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      );
    } catch (err) {
      if (err.response?.status === 422) setErrors(fieldErrors(err));
      else setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div ref={ref}>
      <PageHeader
        eyebrow="Fale connosco"
        title={
          <>
            Vamos <span className="italic-accent">conversar</span>
          </>
        }
        lead="Tem um projeto, precisa de plantas ou quer saber mais sobre os cursos? Escreva-nos e respondemos em até 2 dias úteis."
        crumbs={[{ label: 'Contacto' }]}
      />

      <section className="section">
        <div className="container contact-grid">
          <ContactInfo />

          <div className="form-card reveal">
            {sent ? (
              <div className="success-panel" role="status">
                <CheckCircle2 aria-hidden="true" />
                <h2 className="h3">Mensagem enviada</h2>
                <p className="muted">{sent}</p>
                <button
                  type="button"
                  className="btn btn--outline"
                  onClick={() => {
                    setSent('');
                    setForm((f) => ({ ...f, message: '' }));
                  }}
                >
                  Enviar outra mensagem
                </button>
              </div>
            ) : (
              <form className="form-grid" onSubmit={onSubmit} noValidate>
                <div className="stack">
                  <h2 className="h3">Envie-nos uma mensagem</h2>
                  <p className="muted">Os campos com * são obrigatórios.</p>
                </div>

                {error && (
                  <div className="alert alert--danger" role="alert">
                    <AlertCircle /> {error}
                  </div>
                )}

                <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
                  <legend style={{ fontWeight: 700, marginBottom: 10 }}>Assunto *</legend>
                  <div className="subject-pills">
                    {SUBJECTS.map((s) => (
                      <button
                        key={s.key}
                        type="button"
                        className="subject-pill"
                        aria-pressed={form.subject === s.key}
                        onClick={() => setForm((f) => ({ ...f, subject: s.key }))}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <div className="form-grid form-grid--2">
                  <Field label="Nome *" id="name" error={errors.name}>
                    <input id="name" name="name" className="input" autoComplete="name" value={form.name} onChange={onChange} aria-invalid={!!errors.name || undefined} />
                  </Field>
                  <Field label="Telefone" id="phone" error={errors.phone}>
                    <input id="phone" name="phone" type="tel" className="input" autoComplete="tel" value={form.phone} onChange={onChange} />
                  </Field>
                </div>
                <Field label="Email *" id="email" error={errors.email}>
                  <input id="email" name="email" type="email" className="input" autoComplete="email" value={form.email} onChange={onChange} aria-invalid={!!errors.email || undefined} />
                </Field>
                <Field label="Mensagem *" id="message" error={errors.message} hint="Ex.: tipo de projeto, localização, área aproximada, prazos.">
                  <textarea id="message" name="message" className="input" value={form.message} onChange={onChange} maxLength={5000} aria-invalid={!!errors.message || undefined} />
                </Field>

                {/* armadilha anti-spam: invisível para pessoas */}
                <div className="honeypot" aria-hidden="true">
                  <label htmlFor="website">Website</label>
                  <input id="website" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={onChange} />
                </div>

                <button type="submit" className="btn btn--accent" disabled={busy}>
                  {busy ? 'A enviar…' : 'Enviar mensagem'} <Send className="icon-shift" />
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
