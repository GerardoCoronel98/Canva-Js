import { useEffect, useState, useMemo } from 'react'
import { getMisDisenos, deletePlantillas } from '../../services/api'
import { usePreviewUrl } from '../../hooks/usePreviewUrl'
import CanvasEditor from '../../Components/CanvasEditor/CanvasEditor'
import Colors from '../../Constants/Colors'
import './MisDisenos.css'

const isImg = (key) => /\.(jpg|jpeg|png|webp|gif)$/i.test(key)

const DesignCard = ({ plantilla, selectMode, selected, onSelect, onOpen }) => {
  const previewUrl = usePreviewUrl(plantilla.fileKey)
  const [imgError, setImgError] = useState(false)
  const showImg = isImg(plantilla.fileKey) && previewUrl && !imgError

  const dateStr = new Date(plantilla.actualizadoEn).toLocaleDateString('es-MX', {
    day: '2-digit', month: 'short', year: 'numeric',
  })

  return (
    <button
      type="button"
      className={`md-card${!previewUrl ? ' is-loading' : ''}${selected ? ' is-selected' : ''}`}
      onClick={() => (selectMode ? onSelect() : onOpen())}
    >
      {selectMode && (
        <span className={`md-card__check${selected ? ' is-on' : ''}`}>
          {selected ? '✓' : ''}
        </span>
      )}
      <div className="md-card__thumb">
        {showImg && (
          <img
            src={previewUrl}
            alt={plantilla.titulo}
            onError={() => setImgError(true)}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        )}
      </div>
      <p className="md-card__title">{plantilla.titulo}</p>
      <p className="md-card__date">{dateStr}</p>
    </button>
  )
}

const MisDisenos = () => {
  const [disenos, setDisenos]           = useState([])
  const [loading, setLoading]           = useState(false)
  const [error, setError]               = useState(null)
  const [editPlantilla, setEditPlantilla] = useState(null)
  const [search, setSearch]             = useState('')
  const [selectMode, setSelectMode]     = useState(false)
  const [selected, setSelected]         = useState(new Set())
  const [deleting, setDeleting]         = useState(false)

  const load = () => {
    setLoading(true)
    setError(null)
    getMisDisenos()
      .then(setDisenos)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const filtered = useMemo(() => {
    if (!search.trim()) return disenos
    const q = search.toLowerCase()
    return disenos.filter((d) => d.titulo.toLowerCase().includes(q))
  }, [disenos, search])

  const toggleSelect = (id) => {
    setSelected((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const exitSelectMode = () => {
    setSelectMode(false)
    setSelected(new Set())
  }

  const handleDelete = async () => {
    if (selected.size === 0 || deleting) return
    setDeleting(true)
    try {
      await deletePlantillas([...selected])
      setDisenos((prev) => prev.filter((d) => !selected.has(String(d._id))))
      exitSelectMode()
    } catch (err) {
      setError(err.message)
    } finally {
      setDeleting(false)
    }
  }

  // Al regresar del editor, refrescar la lista para ver la fecha actualizada
  const handleBack = () => {
    setEditPlantilla(null)
    load()
  }

  if (editPlantilla) {
    return (
      <CanvasEditor
        adminEditPlantilla={editPlantilla}
        onBack={handleBack}
      />
    )
  }

  return (
    <div className="md" style={{ '--app-bg': Colors.appBackground }}>
      <div className="md__catalog">
        <div className="md__layout">

          <h1 className="md__main-title">MIS DISEÑOS</h1>

          <div className="md__search-row">
            <div className="md__search">
              <input
                className="md__search-input"
                type="text"
                placeholder="Buscar diseño..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Buscar diseño"
              />
              {search && (
                <button className="md__search-clear" onClick={() => setSearch('')} aria-label="Limpiar">
                  ✕
                </button>
              )}
            </div>

            <div className="md__search-actions">
              {selectMode ? (
                <>
                  <button
                    className="md__btn md__btn--danger"
                    onClick={handleDelete}
                    disabled={selected.size === 0 || deleting}
                  >
                    {deleting
                      ? 'Eliminando...'
                      : `Eliminar${selected.size > 0 ? ` (${selected.size})` : ''}`}
                  </button>
                  <button className="md__btn md__btn--ghost" onClick={exitSelectMode}>
                    Cancelar
                  </button>
                </>
              ) : (
                <button className="md__btn md__btn--ghost" onClick={() => setSelectMode(true)}>
                  Seleccionar
                </button>
              )}
            </div>
          </div>

          {loading && <p className="md__feedback">Cargando diseños...</p>}
          {error   && <p className="md__feedback md__feedback--error">{error}</p>}

          {!loading && !error && disenos.length === 0 && (
            <p className="md__feedback">Aún no tienes diseños guardados.</p>
          )}

          {!loading && !error && disenos.length > 0 && filtered.length === 0 && (
            <p className="md__feedback">
              Sin resultados para "<strong>{search}</strong>".
            </p>
          )}

          {!loading && !error && filtered.length > 0 && (
            <section className="md__section">
              <div className="md__grid">
                {filtered.map((d) => (
                  <DesignCard
                    key={String(d._id)}
                    plantilla={d}
                    selectMode={selectMode}
                    selected={selected.has(String(d._id))}
                    onSelect={() => toggleSelect(String(d._id))}
                    onOpen={() => setEditPlantilla(d)}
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

export default MisDisenos
