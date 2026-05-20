import { useEffect, useState, useMemo } from 'react'
import { getPlantillas } from '../../services/api'
import { usePreviewUrl } from '../../hooks/usePreviewUrl'
import RestrictedEditor from '../../Components/RestrictedEditor/RestrictedEditor'
import Colors from '../../Constants/Colors'
import './RestrictedLaboratorioScreen.css'

const CATEGORIA_MAP = {
  'lab-editor':        'flyer',
  'lab-editor-flyer':  'flyer',
  'lab-editor-evento': 'evento',
}

const SECTION_TITLE_MAP = {
  'lab-editor':        'FLYERS',
  'lab-editor-flyer':  'FLYERS',
  'lab-editor-evento': 'EVENTOS',
}

const isImage = (key) => /\.(jpg|jpeg|png|webp|gif)$/i.test(key)

const TemplateCard = ({ plantilla, onOpen }) => {
  const previewUrl = usePreviewUrl(plantilla.fileKey)
  const [imgError, setImgError] = useState(false)
  const showImg = isImage(plantilla.fileKey) && previewUrl && !imgError
  return (
    <button type="button" className={`rlab-card${!previewUrl ? ' is-loading' : ''}`} onClick={onOpen}>
      <div className="rlab-card__thumb">
        {showImg && (
          <img
            src={previewUrl}
            alt={plantilla.titulo}
            onError={() => setImgError(true)}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        )}
      </div>
      <p className="rlab-card__title">{plantilla.titulo}</p>
    </button>
  )
}

const RestrictedLaboratorioScreen = ({ activeMenuItem = 'lab-editor' }) => {
  const [plantillas, setPlantillas] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [selectedPlantilla, setSelectedPlantilla] = useState(null)
  const [search, setSearch] = useState('')

  const categoria = CATEGORIA_MAP[activeMenuItem] ?? 'flyer'
  const sectionTitle = SECTION_TITLE_MAP[activeMenuItem] ?? 'PLANTILLAS'

  useEffect(() => {
    setSelectedPlantilla(null)
    setPlantillas([])
    setError(null)
    setSearch('')
    setLoading(true)

    getPlantillas(categoria)
      .then(setPlantillas)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [categoria])

  const filtered = useMemo(() => {
    if (!search.trim()) return plantillas
    const q = search.toLowerCase()
    return plantillas.filter((p) => p.titulo.toLowerCase().includes(q))
  }, [plantillas, search])

  if (selectedPlantilla) {
    return (
      <RestrictedEditor
        plantilla={selectedPlantilla}
        onBack={() => setSelectedPlantilla(null)}
      />
    )
  }

  return (
    <div className="rlab" style={{ '--app-bg': Colors.appBackground }}>
      <div className="rlab__catalog">
        <div className="rlab__layout">

          <h1 className="rlab__main-title">LAB: EDITOR DE PLANTILLAS</h1>

          <div className="rlab__search">
            <input
              className="rlab__search-input"
              type="text"
              placeholder="Buscar plantilla..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Buscar plantilla"
            />
            {search && (
              <button
                className="rlab__search-clear"
                onClick={() => setSearch('')}
                aria-label="Limpiar"
              >✕</button>
            )}
          </div>

          <div className="rlab__helper">
            <p className="rlab__helper-text">
              Selecciona una plantilla para personalizar los textos.
            </p>
          </div>

          {loading && <p className="rlab__feedback">Cargando plantillas...</p>}
          {error   && <p className="rlab__feedback rlab__feedback--error">{error}</p>}

          {!loading && !error && plantillas.length === 0 && (
            <p className="rlab__feedback">
              No hay plantillas publicadas aún en esta categoría.
            </p>
          )}

          {!loading && !error && plantillas.length > 0 && filtered.length === 0 && (
            <p className="rlab__feedback">Sin resultados para "<strong>{search}</strong>".</p>
          )}

          {!loading && !error && filtered.length > 0 && (
            <section className="rlab__section">
              <h2 className="rlab__section-title">{sectionTitle}</h2>
              <div className="rlab__grid">
                {filtered.map((p) => (
                  <TemplateCard
                    key={String(p._id)}
                    plantilla={p}
                    onOpen={() => setSelectedPlantilla(p)}
                  />
                ))}
              </div>
            </section>
          )}

        </div>
      </div>
    </div>
  )
}

export default RestrictedLaboratorioScreen
