import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowDown, ArrowUp, CheckCircle2, ExternalLink, ImagePlus, Star, Trash2 } from 'lucide-react';
import api, { errorMessage, fieldErrors } from '../../api/client';
import { Field, PageLoading } from '../../components/ui';
import { PanelHeader } from '../../components/PanelLayout';

const CATEGORIES = [
  { key: 'residential', label: 'Residencial' },
  { key: 'commercial', label: 'Comercial' },
  { key: 'interior', label: 'Interiores' },
  { key: 'plans', label: 'Plantas e licenciamento' },
];

const MAX_MB = 10;

const toForm = (p) => ({
  title: p?.title || '',
  category: p?.category || 'residential',
  location: p?.location || '',
  year: p?.year ? String(p.year) : '',
  area_m2: p?.area_m2 ? String(p.area_m2) : '',
  summary: p?.summary || '',
  description: p?.description || '',
  is_published: p ? Boolean(p.is_published) : false,
  sort_order: p ? String(p.sort_order ?? 0) : '0',
});

/* ----------------------------------------------------------------------------- */
/* Galeria                                                                        */
/* ----------------------------------------------------------------------------- */

function Gallery({ project, onChanged }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [captions, setCaptions] = useState({});
  const images = project.images || [];

  const run = async (fn) => {
    setBusy(true);
    setError('');
    try {
      const { data } = await fn();
      if (data.project) onChanged(data.project);
    } catch (err) {
      const fe = err.response?.status === 422 ? Object.values(fieldErrors(err))[0] : null;
      setError(fe || errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const upload = (e) => {
    const files = [...e.target.files];
    e.target.value = '';
    if (!files.length) return;
    const big = files.find((f) => f.size > MAX_MB * 1024 * 1024);
    if (big) {
      setError(`A imagem «${big.name}» tem mais de ${MAX_MB} MB.`);
      return;
    }
    if (files.length > 12) {
      setError('Escolha no máximo 12 imagens de cada vez.');
      return;
    }
    const data = new FormData();
    files.forEach((f) => data.append('images[]', f));
    run(() => api.post(`/admin/projects/${project.id}/images`, data));
  };

  const saveCaption = (img) => {
    const caption = captions[img.id];
    if (caption === undefined || caption === (img.caption || '')) return;
    run(() => api.put(`/admin/project-images/${img.id}`, { caption: caption.trim() || null }).then((r) => {
      onChanged({ ...project, images: images.map((x) => (x.id === img.id ? { ...x, caption: caption.trim() || null } : x)) });
      return r;
    }));
  };

  const remove = (img) => {
    if (!window.confirm('Apagar esta imagem? Não é possível recuperar.')) return;
    run(() => api.delete(`/admin/project-images/${img.id}`));
  };

  return (
    <section className="stack">
      <div className="panel-subhead">
        <h2 className="h3">Fotografias ({images.length})</h2>
      </div>

      {error && (
        <div className="alert alert--danger" role="alert">
          <AlertCircle /> {error}
        </div>
      )}

      <label className={`dropzone ${busy ? 'dropzone--filled' : ''}`}>
        <ImagePlus aria-hidden="true" />
        <span>{busy ? 'A enviar…' : 'Escolher fotografias'}</span>
        <span className="hint">JPG, PNG ou WEBP, até {MAX_MB} MB cada. Pode escolher várias de uma vez.</span>
        <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={upload} disabled={busy} />
      </label>

      {images.length > 0 && (
        <ul className="gallery-admin">
          {images.map((img, i) => (
            <li key={img.id} className="gallery-admin__item">
              <div className="gallery-admin__thumb">
                <img src={img.url} alt="" loading="lazy" />
                {i === 0 && <span className="badge badge--glass gallery-admin__cover">Capa</span>}
              </div>
              <input
                className="input gallery-admin__caption"
                placeholder="Legenda (opcional)"
                aria-label={`Legenda da imagem ${i + 1}`}
                maxLength={255}
                value={captions[img.id] ?? img.caption ?? ''}
                onChange={(e) => setCaptions((c) => ({ ...c, [img.id]: e.target.value }))}
                onBlur={() => saveCaption(img)}
              />
              <div className="gallery-admin__actions">
                <button type="button" className="icon-btn icon-btn--plain" title="Mover para trás" aria-label="Mover para trás" disabled={busy || i === 0} onClick={() => run(() => api.post(`/admin/project-images/${img.id}/move`, { direction: 'up' }))}>
                  <ArrowUp size={16} />
                </button>
                <button type="button" className="icon-btn icon-btn--plain" title="Mover para a frente" aria-label="Mover para a frente" disabled={busy || i === images.length - 1} onClick={() => run(() => api.post(`/admin/project-images/${img.id}/move`, { direction: 'down' }))}>
                  <ArrowDown size={16} />
                </button>
                <button type="button" className="icon-btn icon-btn--plain" title="Usar como capa" aria-label="Usar como capa" disabled={busy || i === 0} onClick={() => run(() => api.post(`/admin/project-images/${img.id}/cover`))}>
                  <Star size={16} />
                </button>
                <button type="button" className="icon-btn" title="Apagar" aria-label="Apagar imagem" disabled={busy} onClick={() => remove(img)}>
                  <Trash2 size={16} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ----------------------------------------------------------------------------- */
/* Página                                                                         */
/* ----------------------------------------------------------------------------- */

export default function ProjectEditor() {
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [form, setForm] = useState(toForm(null));
  const [status, setStatus] = useState(isNew ? 'ok' : 'loading');
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isNew) {
      setProject(null);
      setForm(toForm(null));
      setStatus('ok');
      return;
    }
    setStatus('loading');
    api
      .get(`/admin/projects/${id}`)
      .then(({ data }) => {
        setProject(data);
        setForm(toForm(data));
        setStatus('ok');
      })
      .catch((err) => {
        setMsg({ tone: 'danger', text: errorMessage(err) });
        setStatus('error');
      });
  }, [id, isNew]);

  const onChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const local = {};
    if (!form.title.trim()) local.title = 'Indique o título.';
    setErrors(local);
    if (Object.keys(local).length) return;

    const payload = {
      ...form,
      title: form.title.trim(),
      year: form.year ? Number(form.year) : null,
      area_m2: form.area_m2 ? Number(form.area_m2) : null,
      sort_order: Number(form.sort_order || 0),
    };

    setBusy(true);
    setMsg(null);
    try {
      if (isNew) {
        const { data } = await api.post('/admin/projects', payload);
        navigate(`/admin/portfolio/${data.project.id}`, { replace: true, state: { created: true } });
        return;
      }
      const { data } = await api.put(`/admin/projects/${project.id}`, payload);
      setProject(data.project);
      setMsg({ tone: 'success', text: 'Alterações guardadas.' });
    } catch (err) {
      if (err.response?.status === 422) setErrors(fieldErrors(err));
      else setMsg({ tone: 'danger', text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  const destroy = async () => {
    if (!window.confirm(`Apagar o trabalho «${project.title}» e todas as fotografias? Não é possível recuperar.`)) return;
    setBusy(true);
    try {
      await api.delete(`/admin/projects/${project.id}`);
      navigate('/admin/portfolio', { replace: true });
    } catch (err) {
      setMsg({ tone: 'danger', text: errorMessage(err) });
      setBusy(false);
    }
  };

  if (status === 'loading') return <PageLoading />;

  return (
    <div className="stack-lg">
      <nav className="breadcrumb breadcrumb--light" aria-label="Caminho">
        <Link to="/admin/portfolio">Portfólio</Link> <span aria-hidden="true">/</span>{' '}
        <span aria-current="page">{isNew ? 'Novo trabalho' : project?.title}</span>
      </nav>

      <PanelHeader title={isNew ? 'Novo trabalho' : 'Editar trabalho'}>
        {project && (
          <a href={`/portfolio/${project.slug}`} target="_blank" rel="noreferrer" className="btn btn--outline btn--sm">
            <ExternalLink size={16} /> Ver no site
          </a>
        )}
      </PanelHeader>

      {msg && (
        <div className={`alert alert--${msg.tone}`} role="status">
          {msg.tone === 'success' ? <CheckCircle2 /> : <AlertCircle />} {msg.text}
        </div>
      )}

      {status !== 'error' && (
        <form className="form-grid project-form" onSubmit={submit} noValidate>
          <Field label="Título *" id="title" error={errors.title}>
            <input id="title" name="title" className="input" value={form.title} onChange={onChange} maxLength={255} />
          </Field>

          <div className="form-grid form-grid--2">
            <Field label="Tipo de trabalho *" id="category" error={errors.category}>
              <select id="category" name="category" className="input" value={form.category} onChange={onChange}>
                {CATEGORIES.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Local" id="location" error={errors.location} hint="Ex.: Talatona, Luanda">
              <input id="location" name="location" className="input" value={form.location} onChange={onChange} maxLength={255} />
            </Field>
            <Field label="Ano" id="year" error={errors.year}>
              <input id="year" name="year" type="number" inputMode="numeric" className="input" value={form.year} onChange={onChange} min="1950" />
            </Field>
            <Field label="Área (m²)" id="area_m2" error={errors.area_m2}>
              <input id="area_m2" name="area_m2" type="number" inputMode="numeric" className="input" value={form.area_m2} onChange={onChange} min="1" />
            </Field>
          </div>

          <Field label="Resumo" id="summary" error={errors.summary} hint="Uma ou duas frases. Aparece no cartão da lista de trabalhos.">
            <textarea id="summary" name="summary" className="input" rows={2} value={form.summary} onChange={onChange} maxLength={300} />
          </Field>

          <Field label="Descrição" id="description" error={errors.description} hint="O que o cliente pediu e o que foi feito. Linhas em branco separam parágrafos.">
            <textarea id="description" name="description" className="input" rows={7} value={form.description} onChange={onChange} />
          </Field>

          <div className="form-grid form-grid--2 project-form__extra">
            <label className="check-inline check-inline--long">
              <input type="checkbox" name="is_published" checked={form.is_published} onChange={onChange} />
              <span>Publicado (visível na página Portfólio do site)</span>
            </label>
            <Field label="Ordem na lista" id="sort_order" error={errors.sort_order} hint="Números mais baixos aparecem primeiro.">
              <input id="sort_order" name="sort_order" type="number" className="input" value={form.sort_order} onChange={onChange} />
            </Field>
          </div>

          <div className="project-form__actions">
            <button type="submit" className="btn" disabled={busy}>
              {busy ? 'A guardar…' : isNew ? 'Criar e juntar fotografias' : 'Guardar alterações'}
            </button>
            {project && (
              <button type="button" className="btn btn--outline project-form__delete" onClick={destroy} disabled={busy}>
                <Trash2 size={16} /> Apagar trabalho
              </button>
            )}
          </div>
        </form>
      )}

      {project && <Gallery project={project} onChanged={setProject} />}
    </div>
  );
}
