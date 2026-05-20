import { useEffect, useMemo, useRef, useState } from 'react'
import MaterialDetailView from '../../Components/MaterialDetailView/MaterialDetailView'
import Colors from '../../Constants/Colors'
import { listFiles } from '../../services/api'
import { usePreviewUrl } from '../../hooks/usePreviewUrl'
import './Home.css'

const FOLDER_MAP = {
  home: 'Presentaciones',
  presentacion: 'Presentaciones',
  video: 'Videos',
  flyer: 'Flyers',
  fotos: 'Fotos',
  star: null,
}

const SECTION_TITLE_MAP = {
  home: 'PRESENTACIONES',
  presentacion: 'PRESENTACIONES',
  video: 'VIDEOS',
  flyer: 'FLYERS',
  fotos: 'FOTOS',
  star: 'SOLICITUDES ESPECIALES',
}

const adaptFile = (file) => ({
  id: file.key,
  title: file.name,
  section: 'recent',
  stars: 5,
  quality: '4K',
  languages: ['ESP', 'ENG'],
  date: file.lastModified
    ? new Date(file.lastModified)
        .toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })
        .toUpperCase()
    : '',
  mediaLabel: `Preview: ${file.name}`,
  description: [
    `Archivo: ${file.name}`,
    `Tamaño: ${(file.size / 1024 / 1024).toFixed(2)} MB`,
  ],
  downloadOptions: ['Horizontal', 'Vertical'],
  fileKey: file.key,
})

const DETAIL_TRANSITION_MS = 420

const isImage = (key) => /\.(jpg|jpeg|png|webp|gif)$/i.test(key)
const isVideo = (key) => /\.(mp4|mov|webm)$/i.test(key)

const MaterialCard = ({ title, fileKey, onOpen }) => {
  const previewUrl = usePreviewUrl(fileKey)
  return (
    <button type="button" className="material-card" onClick={onOpen}>
      <div className="material-card__placeholder" aria-hidden="true">
        {isImage(fileKey) && (
          <img
            src={previewUrl}
            alt={title}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        )}
        {isVideo(fileKey) && (
          <video
            src={previewUrl}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            muted
            preload="metadata"
          />
        )}
      </div>
      <p className="material-card__title">{title}</p>
    </button>
  )
}

const Home = ({ activeMenuItem = 'home' }) => {
  const [files, setFiles] = useState([])
  const [loading, setLoading] = useState(false)
  const [fetchError, setFetchError] = useState(null)
  const [selectedMaterialId, setSelectedMaterialId] = useState(null)
  const [isDetailOpen, setIsDetailOpen] = useState(false)
  const closeTimeoutRef = useRef(null)

  const folder = FOLDER_MAP[activeMenuItem] ?? null

  useEffect(() => {
    if (!folder) {
      setFiles([])
      setFetchError(null)
      return
    }

    let cancelled = false
    setLoading(true)
    setFetchError(null)
    setFiles([])

    listFiles(folder)
      .then((rawFiles) => {
        if (!cancelled) setFiles(rawFiles.map(adaptFile))
      })
      .catch((err) => {
        if (!cancelled) setFetchError(err.message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [folder])

  const selectedMaterial = useMemo(
    () => files.find((item) => item.id === selectedMaterialId) || null,
    [selectedMaterialId, files],
  )

  const openMaterial = (materialId) => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current)
      closeTimeoutRef.current = null
    }
    setSelectedMaterialId(materialId)
    setIsDetailOpen(true)
  }

  const closeMaterial = () => {
    setIsDetailOpen(false)
    closeTimeoutRef.current = setTimeout(() => {
      setSelectedMaterialId(null)
      closeTimeoutRef.current = null
    }, DETAIL_TRANSITION_MS)
  }

  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current)
    }
  }, [])

  const sectionTitle = SECTION_TITLE_MAP[activeMenuItem] || 'CONTENIDO'

  return (
    <div className="homepage" style={{ '--app-bg': Colors.appBackground }}>
      <section className={`homepage-catalog${isDetailOpen ? ' is-hidden' : ''}`}>
        <section className="homepage-layout">
          <h1 className="homepage-layout__title">¿QUÉ MATERIAL ESTÁS BUSCANDO?</h1>

          <div className="homepage-search">
            <button type="button" className="homepage-search__category">
              <span>Todas las categorias</span>
              <span className="homepage-search__caret" aria-hidden="true" />
            </button>
            <input
              className="homepage-search__input"
              type="text"
              placeholder="Buscar"
              aria-label="Buscar material"
            />
          </div>

          <div className="homepage-helper">
            <button type="button" className="homepage-helper__button">
              Explorar
            </button>
            <p className="homepage-helper__text">
              Sugerencias hechas para ti, revisa nuestro catálogo de contenido.
            </p>
          </div>

          {loading && (
            <p style={{ marginTop: 40, textAlign: 'center', color: '#666' }}>
              Cargando archivos...
            </p>
          )}

          {fetchError && (
            <p style={{ marginTop: 40, textAlign: 'center', color: '#c0392b' }}>
              {fetchError}
            </p>
          )}

          {!folder && !loading && (
            <p style={{ marginTop: 40, textAlign: 'center', color: '#666' }}>
              Las solicitudes especiales se gestionan por separado.
            </p>
          )}

          {!loading && !fetchError && files.length > 0 && (
            <section className="materials-section">
              <h2 className="materials-section__title">{sectionTitle}</h2>
              <div className="materials-grid">
                {files.map((item) => (
                  <MaterialCard
                    key={item.id}
                    title={item.title}
                    fileKey={item.fileKey}
                    onOpen={() => openMaterial(item.id)}
                  />
                ))}
              </div>
            </section>
          )}

          {!loading && !fetchError && folder && files.length === 0 && (
            <p style={{ marginTop: 40, textAlign: 'center', color: '#666' }}>
              No hay archivos en esta carpeta.
            </p>
          )}
        </section>
      </section>

      <section
        className={`homepage-detail${selectedMaterial ? ' is-mounted' : ''}${isDetailOpen ? ' is-open' : ''}`}
        style={{ '--detail-transition-ms': `${DETAIL_TRANSITION_MS}ms` }}
      >
        {selectedMaterial ? (
          <MaterialDetailView material={selectedMaterial} onBack={closeMaterial} />
        ) : null}
      </section>
    </div>
  )
}

export default Home