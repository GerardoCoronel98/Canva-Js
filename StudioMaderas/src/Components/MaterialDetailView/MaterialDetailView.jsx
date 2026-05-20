import { useEffect, useRef, useState } from 'react'
import { downloadFile } from '../../services/api'
import { usePreviewUrl } from '../../hooks/usePreviewUrl'
import './MaterialDetailView.css'

const isImage = (key) => /\.(jpg|jpeg|png|webp|gif)$/i.test(key)
const isVideo = (key) => /\.(mp4|mov|webm)$/i.test(key)

const MaterialDetailView = ({ material, onBack }) => {
  const previewUrl = usePreviewUrl(material?.fileKey)
  const [isDownloadOpen, setIsDownloadOpen] = useState(false)
  const [selectedDownload, setSelectedDownload] = useState(null)
  const [selectedLanguage, setSelectedLanguage] = useState(null)
  const dropdownRef = useRef(null)

  if (!material) return null
  const languageOptions = material.languages?.length ? material.languages : ['ESP', 'ENG']
  const downloadOptions =
    material.downloadOptions?.length ? material.downloadOptions : ['Horizontal', 'Vertical']

  useEffect(() => {
    setSelectedDownload(null)
    setSelectedLanguage(null)
    setIsDownloadOpen(false)
  }, [material.id])

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!dropdownRef.current?.contains(event.target)) {
        setIsDownloadOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  const toggleDownloadMenu = () => {
    setIsDownloadOpen((prev) => !prev)
  }

  const selectDownloadOption = (option) => {
    setSelectedDownload(option)
    if (selectedLanguage) {
      setIsDownloadOpen(false)
    }
  }

  const selectLanguageOption = (option) => {
    setSelectedLanguage(option)
    if (selectedDownload) {
      setIsDownloadOpen(false)
    }
  }

  const canDownload = Boolean(selectedLanguage && selectedDownload)
  const isVerticalLayout = selectedDownload === 'Vertical'

  const handleDownloadTriggerClick = () => {
    if (canDownload) {
      downloadFile(material.fileKey)
    } else {
      toggleDownloadMenu()
    }
  }

  return (
    <section
      className={`material-viewer${isVerticalLayout ? ' material-viewer--vertical' : ''}`}
      aria-label={`Detalle de ${material.title}`}
    >
      <div className="material-viewer__topbar">
        <button type="button" className="material-viewer__back" onClick={onBack}>
          ← Volver al catálogo
        </button>
      </div>

      <article className="material-viewer__frame">
        <div className="material-viewer__media">
          <div className="material-viewer__media-placeholder" aria-hidden="true">
            {isImage(material.fileKey) && (
              <img
                src={previewUrl}
                alt={material.title}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            )}
            {isVideo(material.fileKey) && (
              <video
                src={previewUrl}
                controls
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            )}
            {!isImage(material.fileKey) && !isVideo(material.fileKey) && (
              <span>{material.mediaLabel || 'Sin preview'}</span>
            )}
          </div>

          <div className="material-viewer__blend" aria-hidden="true" />

          <aside className="material-viewer__overlay">
            <div className="material-viewer__meta">
              <div className="material-viewer__stars">{'★'.repeat(material.stars || 5)}</div>
              <div className="material-viewer__meta-right">
                <span className="material-viewer__chip">{material.quality || '4K'}</span>
                <span className="material-viewer__lang">
                  {selectedLanguage || languageOptions.join(' ')}
                </span>
                <span className="material-viewer__date">{material.date || 'OCTUBRE 2025'}</span>
              </div>
            </div>

            <h2 className="material-viewer__title">{material.title}</h2>

            <div className="material-viewer__description">
              {material.description?.map((paragraph, index) => (
                <p key={`${material.id}-paragraph-${index}`}>{paragraph}</p>
              ))}
            </div>

            <div className="material-viewer__downloads">
              <div
                className={`material-viewer__download-dropdown${isDownloadOpen ? ' is-open' : ''}`}
                ref={dropdownRef}
              >
                <button
                  type="button"
                  className={`material-viewer__download-trigger${canDownload ? ' is-ready' : ' is-pending'}`}
                  onClick={handleDownloadTriggerClick}
                  aria-expanded={isDownloadOpen}
                  aria-haspopup="menu"
                  aria-label="Abrir opciones de descarga"
                >
                  <span className="material-viewer__download-main">
                    <span className="material-viewer__download-icon" aria-hidden="true">
                      ↓
                    </span>
                    <span>Descargar</span>
                  </span>
                  <span className="material-viewer__download-caret" aria-hidden="true">
                    <span className="material-viewer__download-caret-icon" />
                  </span>
                </button>

                <div className="material-viewer__download-menu" role="menu">
                  <div className="material-viewer__download-group">
                    <p className="material-viewer__download-group-title">Idioma</p>
                    <div className="material-viewer__download-options">
                      {languageOptions.map((option) => (
                        <button
                          key={`${material.id}-language-${option}`}
                          type="button"
                          role="menuitem"
                          className={`material-viewer__download-option${selectedLanguage === option ? ' is-selected' : ''}`}
                          onClick={() => selectLanguageOption(option)}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="material-viewer__download-group">
                    <p className="material-viewer__download-group-title">Formato</p>
                    <div className="material-viewer__download-options">
                      {downloadOptions.map((option) => (
                        <button
                          key={`${material.id}-download-${option}`}
                          type="button"
                          role="menuitem"
                          className={`material-viewer__download-option${selectedDownload === option ? ' is-selected' : ''}`}
                          onClick={() => selectDownloadOption(option)}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </article>
    </section>
  )
}

export default MaterialDetailView
