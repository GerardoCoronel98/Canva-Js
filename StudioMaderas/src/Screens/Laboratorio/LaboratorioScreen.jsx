import { useEffect, useState, useMemo, useRef } from 'react'
import { listFiles, uploadLabFile } from '../../services/api'
import { usePreviewUrl } from '../../hooks/usePreviewUrl'
import CanvasEditor from '../../Components/CanvasEditor/CanvasEditor'
import Colors from '../../Constants/Colors'
import './LaboratorioScreen.css'

const FOLDER_MAP = {
  'lab-flyer':  'LabContent/LabAdmin/LabFlyers',
  'lab-evento': 'LabContent/LabAdmin/LabEventos',
  laboratorio:  'LabContent/LabAdmin/LabFlyers',
}

const SECTION_TITLE_MAP = {
  'lab-flyer': 'FLYERS',
  'lab-evento': 'EVENTOS',
  laboratorio: 'FLYERS',
}

const isImage = (key) => /\.(jpg|jpeg|png|webp|gif)$/i.test(key)

const TemplateCard = ({ fileKey, name, onOpen }) => {
  const previewUrl = usePreviewUrl(fileKey)
  const [imgError, setImgError] = useState(false)
  const showImg = isImage(fileKey) && previewUrl && !imgError
  return (
    <button type="button" className={`lab-card${!previewUrl ? ' is-loading' : ''}`} onClick={onOpen}>
      <div className="lab-card__thumb">
        {showImg && (
          <img
            src={previewUrl}
            alt={name}
            onError={() => setImgError(true)}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        )}
      </div>
      <p className="lab-card__title">{name}</p>
    </button>
  )
}

const LaboratorioScreen = ({ activeMenuItem = 'laboratorio' }) => {
  const [files, setFiles] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [selectedFileKey, setSelectedFileKey] = useState(null)
  const [search, setSearch] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState(null)
  const fileInputRef = useRef(null)

  const folder = FOLDER_MAP[activeMenuItem] ?? 'LabContent/LabAdmin/LabFlyers'
  const sectionTitle = SECTION_TITLE_MAP[activeMenuItem] ?? 'PLANTILLAS'

  const loadFiles = () => {
    setLoading(true)
    listFiles(folder)
      .then(setFiles)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    setSelectedFileKey(null)
    setFiles([])
    setError(null)
    setUploadError(null)
    setSearch('')
    loadFiles()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [folder])

  const handleUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setUploadError(null)
    try {
      await uploadLabFile(folder, file, file.name)
      loadFiles()
    } catch (err) {
      setUploadError(err.message)
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const filtered = useMemo(() => {
    if (!search.trim()) return files
    const q = search.toLowerCase()
    return files.filter((f) => f.name.toLowerCase().includes(q))
  }, [files, search])

  if (selectedFileKey) {
    return (
      <CanvasEditor
        fileKey={selectedFileKey}
        onBack={() => setSelectedFileKey(null)}
      />
    )
  }

  return (
    <div className="laboratorio" style={{ '--app-bg': Colors.appBackground }}>
      <div className="laboratorio__catalog">
        <div className="laboratorio__layout">

          <h1 className="laboratorio__main-title">¡CREA! LABORATORIO CREATIVO</h1>

          <div className="laboratorio__search-row">
            <div className="laboratorio__search">
              <input
                className="laboratorio__search-input"
                type="text"
                placeholder="Buscar plantilla..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Buscar plantilla"
              />
              {search && (
                <button
                  className="laboratorio__search-clear"
                  onClick={() => setSearch('')}
                  aria-label="Limpiar"
                >✕</button>
              )}
            </div>

            <button
              className="laboratorio__upload-btn"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              title={`Subir imagen a ${folder}`}
            >
              {uploading ? 'Subiendo...' : '+ Subir'}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              style={{ display: 'none' }}
              onChange={handleUpload}
            />
          </div>

          {uploadError && (
            <p className="laboratorio__feedback laboratorio__feedback--error">{uploadError}</p>
          )}

          <div className="laboratorio__helper">
            <p className="laboratorio__helper-text">
              Selecciona una plantilla para comenzar a editar en el laboratorio creativo.
            </p>
          </div>

          {loading && <p className="laboratorio__feedback">Cargando plantillas...</p>}
          {error   && <p className="laboratorio__feedback laboratorio__feedback--error">{error}</p>}

          {!loading && !error && files.length === 0 && (
            <p className="laboratorio__feedback">
               No hay plantillas    aún.
            </p>
          )}

          {!loading && !error && files.length > 0 && filtered.length === 0 && (
            <p className="laboratorio__feedback">Sin resultados para "<strong>{search}</strong>".</p>
          )}

          {!loading && !error && filtered.length > 0 && (
            <section className="laboratorio__section">
              <h2 className="laboratorio__section-title">{sectionTitle}</h2>
              <div className="laboratorio__grid">
                {filtered.map((file) => (
                  <TemplateCard
                    key={file.key}
                    fileKey={file.key}
                    name={file.name}
                    onOpen={() => setSelectedFileKey(file.key)}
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

export default LaboratorioScreen
