import { useMemo, useRef, useState } from 'react'
import Colors from '../../Constants/Colors'
import { uploadFile } from '../../services/api'
import './ConfigurationScreen.css'

const UPLOAD_FOLDER_MAP = {
  presentacion: 'Presentaciones',
  video: 'Videos',
  flyer: 'Flyers',
  foto: 'Fotos',
  especial: 'LabElementos',
}

const contentTypeOptions = [
  { value: 'presentacion', label: 'Presentacion' },
  { value: 'video', label: 'Video' },
  { value: 'flyer', label: 'Flyer' },
  { value: 'foto', label: 'Foto' },
  { value: 'especial', label: 'Solicitud especial' },
]

const qualityOptions = ['4K', '1080p', '720p']
const languageOptions = ['ESP', 'ENG', 'POR']
const statusOptions = ['Borrador', 'Listo para revision', 'Publicado']
const assetBlueprint = [
  {
    key: 'cover',
    title: 'Portada principal',
    description: 'Imagen que representa el material en el catalogo y en la ficha.',
    accept: 'PNG, JPG, WEBP',
  },
  {
    key: 'preview',
    title: 'Preview o teaser',
    description: 'Fragmento corto o miniatura para validar rapido el contenido.',
    accept: 'MP4, MOV, JPG',
  },
  {
    key: 'master',
    title: 'Archivo maestro',
    description: 'Archivo base en maxima calidad para descarga o conversion.',
    accept: 'MP4, PDF, ZIP, PSD',
  },
  {
    key: 'extras',
    title: 'Recursos extra',
    description: 'Versiones verticales, subtitulos, copys, artes alternos y anexos.',
    accept: 'ZIP, SRT, DOCX, PNG',
  },
]

const dbSections = [
  {
    title: 'Metadatos base',
    items: ['id', 'tipo', 'titulo', 'slug', 'descripcion', 'fecha', 'estatus'],
  },
  {
    title: 'Presentacion del material',
    items: ['estrellas', 'calidad', 'idiomas', 'proyecto', 'campana', 'tags'],
  },
  {
    title: 'Archivos y relaciones',
    items: ['coverUrl', 'previewUrl', 'masterUrl', 'extras[]', 'createdBy', 'updatedAt'],
  },
]

const workflowSteps = [
  'Captura editorial',
  'Carga de assets',
  'Revision interna',
  'Push a base de datos',
  'Publicacion en catalogo',
]

const defaultForm = {
  type: 'presentacion',
  title: 'Presentacion para REALTORS USA',
  slug: 'presentacion-realtors-usa',
  project: 'Ciudad Maderas USA',
  campaign: 'Prospeccion internacional',
  stars: 5,
  quality: '4K',
  languages: ['ESP', 'ENG'],
  status: 'Borrador',
  month: 'Noviembre 2025',
  audience: 'Prospectos internacionales, brokers y equipo comercial',
  tags: 'usa, realtors, inversion, rentabilidad',
  summary:
    'Presentacion comercial para prospectos internacionales del mercado USA.',
  description:
    'Estructura visual enfocada en ubicacion, amenidades, valor de inversion y narrativa comercial clara para presentaciones de alto impacto.',
}

const ConfigurationScreen = () => {
  const [form, setForm] = useState(defaultForm)
  const [uploadStatus, setUploadStatus] = useState({})
  const fileInputRefs = useRef({})

  const handleSelectFile = (assetKey) => {
    fileInputRefs.current[assetKey]?.click()
  }

  const handleFileChange = async (assetKey, event) => {
    const file = event.target.files?.[0]
    if (!file) return

    const folder = assetKey === 'extras' ? 'LabContent/LabAdmin/LabElementos' : (UPLOAD_FOLDER_MAP[form.type] ?? 'Presentaciones')
    const metadata = {
      categoria: form.type,
      autor: form.project,
      descripcion: form.description,
    }

    setUploadStatus((prev) => ({ ...prev, [assetKey]: 'uploading' }))
    try {
      await uploadFile(folder, file, metadata)
      setUploadStatus((prev) => ({ ...prev, [assetKey]: 'done' }))
    } catch (err) {
      console.error(`Upload failed for ${assetKey}:`, err)
      setUploadStatus((prev) => ({ ...prev, [assetKey]: 'error' }))
    }

    event.target.value = ''
  }

  const selectedType = useMemo(
    () => contentTypeOptions.find((option) => option.value === form.type) ?? contentTypeOptions[0],
    [form.type],
  )

  const handleFieldChange = (field) => (event) => {
    const value = field === 'stars' ? Number(event.target.value) : event.target.value
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  const toggleLanguage = (language) => {
    setForm((prev) => ({
      ...prev,
      languages: prev.languages.includes(language)
        ? prev.languages.filter((item) => item !== language)
        : [...prev.languages, language],
    }))
  }

  return (
    <section
      className="configuration-screen"
      style={{
        '--configuration-bg': Colors.appBackground,
        '--configuration-panel': Colors.sidebarBackground,
        '--configuration-accent': Colors.sidebarAccent,
        '--configuration-border': Colors.sidebarDivider,
      }}
      aria-label="Pantalla de configuracion"
    >
      <div className="configuration-screen__hero">
        <div className="configuration-screen__hero-copy">
          <p className="configuration-screen__eyebrow">Panel editorial v1</p>
          <h1 className="configuration-screen__title">Configuracion de contenido</h1>
          <p className="configuration-screen__intro">
            Esta primera version funciona como centro de captura para videos, flyers, fotos,
            presentaciones y solicitudes especiales. La idea es dejar claro el flujo, los campos
            y los archivos que despues vamos a conectar con base de datos.
          </p>
        </div>

        <div className="configuration-screen__hero-card">
          <span className="configuration-screen__hero-label">Estado actual</span>
          <strong>Listo para mapear backend</strong>
          <p>
            Ya podemos decidir que entra como metadata, que sube como asset y que se publica en
            catalogo.
          </p>
        </div>
      </div>

      <div className="configuration-workspace">
        <div className="configuration-form">
          <section className="configuration-card">
            <div className="configuration-card__header">
              <div>
                <p className="configuration-card__eyebrow">Paso 1</p>
                <h2>Informacion editorial</h2>
              </div>
              <span className="configuration-chip">{selectedType.label}</span>
            </div>

            <div className="configuration-grid">
              <label className="configuration-field">
                <span>Tipo de contenido</span>
                <select value={form.type} onChange={handleFieldChange('type')}>
                  {contentTypeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="configuration-field">
                <span>Status</span>
                <select value={form.status} onChange={handleFieldChange('status')}>
                  {statusOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>

              <label className="configuration-field configuration-field--full">
                <span>Titulo</span>
                <input value={form.title} onChange={handleFieldChange('title')} type="text" />
              </label>

              <label className="configuration-field">
                <span>Slug</span>
                <input value={form.slug} onChange={handleFieldChange('slug')} type="text" />
              </label>

              <label className="configuration-field">
                <span>Mes y fecha visible</span>
                <input value={form.month} onChange={handleFieldChange('month')} type="text" />
              </label>

              <label className="configuration-field">
                <span>Proyecto</span>
                <input value={form.project} onChange={handleFieldChange('project')} type="text" />
              </label>

              <label className="configuration-field">
                <span>Campana</span>
                <input value={form.campaign} onChange={handleFieldChange('campaign')} type="text" />
              </label>

              <label className="configuration-field configuration-field--full">
                <span>Publico objetivo</span>
                <input value={form.audience} onChange={handleFieldChange('audience')} type="text" />
              </label>

              <label className="configuration-field">
                <span>Calidad</span>
                <select value={form.quality} onChange={handleFieldChange('quality')}>
                  {qualityOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>

              <label className="configuration-field">
                <span>Estrellas</span>
                <input
                  value={form.stars}
                  onChange={handleFieldChange('stars')}
                  type="range"
                  min="1"
                  max="5"
                />
                <strong className="configuration-field__hint">{form.stars} de 5</strong>
              </label>

              <div className="configuration-field configuration-field--full">
                <span>Idiomas disponibles</span>
                <div className="configuration-toggle-list">
                  {languageOptions.map((language) => (
                    <button
                      key={language}
                      type="button"
                      className={`configuration-toggle${form.languages.includes(language) ? ' is-active' : ''}`}
                      onClick={() => toggleLanguage(language)}
                    >
                      {language}
                    </button>
                  ))}
                </div>
              </div>

              <label className="configuration-field configuration-field--full">
                <span>Resumen corto</span>
                <textarea
                  value={form.summary}
                  onChange={handleFieldChange('summary')}
                  rows="3"
                />
              </label>

              <label className="configuration-field configuration-field--full">
                <span>Descripcion larga</span>
                <textarea
                  value={form.description}
                  onChange={handleFieldChange('description')}
                  rows="5"
                />
              </label>

              <label className="configuration-field configuration-field--full">
                <span>Tags</span>
                <input value={form.tags} onChange={handleFieldChange('tags')} type="text" />
              </label>
            </div>
          </section>

          <section className="configuration-card">
            <div className="configuration-card__header">
              <div>
                <p className="configuration-card__eyebrow">Paso 2</p>
                <h2>Assets para subir</h2>
              </div>
              <span className="configuration-card__note">Listo para conectar con backend</span>
            </div>

            <div className="configuration-assets">
              {assetBlueprint.map((asset) => {
                const status = uploadStatus[asset.key] || 'idle'
                return (
                  <article className="configuration-asset" key={asset.key}>
                    <div className="configuration-asset__icon" aria-hidden="true">
                      +
                    </div>
                    <div className="configuration-asset__copy">
                      <h3>{asset.title}</h3>
                      <p>{asset.description}</p>
                      <span>Acepta: {asset.accept}</span>
                      {status === 'uploading' && (
                        <span style={{ color: '#f3bf23', fontSize: '0.82rem' }}>Subiendo...</span>
                      )}
                      {status === 'done' && (
                        <span style={{ color: '#2ecc71', fontSize: '0.82rem' }}>Subido correctamente</span>
                      )}
                      {status === 'error' && (
                        <span style={{ color: '#e74c3c', fontSize: '0.82rem' }}>Error al subir</span>
                      )}
                    </div>
                    <input
                      ref={(el) => { fileInputRefs.current[asset.key] = el }}
                      type="file"
                      style={{ display: 'none' }}
                      aria-hidden="true"
                      tabIndex={-1}
                      onChange={(e) => handleFileChange(asset.key, e)}
                    />
                    <button
                      type="button"
                      className="configuration-asset__button"
                      disabled={status === 'uploading'}
                      onClick={() => handleSelectFile(asset.key)}
                    >
                      {status === 'uploading' ? 'Subiendo...' : 'Seleccionar archivo'}
                    </button>
                  </article>
                )
              })}
            </div>
          </section>

          <section className="configuration-card">
            <div className="configuration-card__header">
              <div>
                <p className="configuration-card__eyebrow">Paso 3</p>
                <h2>Mapa para base de datos</h2>
              </div>
            </div>

            <div className="configuration-db-grid">
              {dbSections.map((section) => (
                <article className="configuration-db-card" key={section.title}>
                  <h3>{section.title}</h3>
                  <div className="configuration-token-list">
                    {section.items.map((item) => (
                      <span className="configuration-token" key={item}>
                        {item}
                      </span>
                    ))}
                  </div>
                </article>
              ))}
            </div>

            <div className="configuration-flow">
              {workflowSteps.map((step, index) => (
                <div className="configuration-flow__step" key={step}>
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  <strong>{step}</strong>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="configuration-preview">
          <section className="configuration-preview__card">
            <div className="configuration-preview__media">
              <span>Preview: {form.project}</span>
            </div>

            <div className="configuration-preview__details">
              <div className="configuration-preview__meta">
                <span>{'★'.repeat(form.stars)}</span>
                <div className="configuration-preview__badges">
                  <span>{form.quality}</span>
                  <span>{form.languages.join(' ') || 'Sin idioma'}</span>
                  <span>{form.month}</span>
                </div>
              </div>

              <h2>{form.title}</h2>
              <p>{form.summary}</p>
              <p>{form.description}</p>

              <div className="configuration-preview__footer">
                <span>{form.status}</span>
                <button type="button">Guardar estructura</button>
              </div>
            </div>
          </section>

          <section className="configuration-preview__panel">
            <h3>Que resuelve esta v1</h3>
            <ul>
              <li>Define los campos minimos que cada material debe tener.</li>
              <li>Separa metadata, presentacion visual y archivos reales.</li>
              <li>Nos deja claro que endpoints y tablas necesitaremos despues.</li>
              <li>Sirve para discutir flujo antes de tocar backend.</li>
            </ul>
          </section>
        </aside>
      </div>
    </section>
  )
}

export default ConfigurationScreen
