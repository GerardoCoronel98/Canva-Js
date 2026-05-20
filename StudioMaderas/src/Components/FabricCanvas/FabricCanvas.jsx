import { useEffect, useRef, useState } from 'react'
import * as fabric from 'fabric'
import { usePreviewUrl } from '../../hooks/usePreviewUrl'
import { getFileMetadata, updateMetadata } from '../../services/api'
import './FabricCanvas.css'

export function FabricCanvas({ fileKey, onBack }) {
  const canvasRef = useRef(null)
  const fabricRef = useRef(null)
  const wrapperRef = useRef(null)
  const previewUrl = usePreviewUrl(fileKey)
  const [saveStatus, setSaveStatus] = useState('idle')
  const [isEditing, setIsEditing] = useState(false)

  useEffect(() => {
    if (!previewUrl || !canvasRef.current || !wrapperRef.current) return

    const wrapper = wrapperRef.current
    const width = wrapper.offsetWidth || window.innerWidth
    const height = wrapper.offsetHeight || window.innerHeight - 49

    // Inicializar canvas en modo vista (sin selección)
    const canvas = new fabric.Canvas(canvasRef.current, {
      width,
      height,
      selection: false,
    })
    fabricRef.current = canvas

    // Cargamos la imagen con HTMLImageElement normal para evitar CORS
    const htmlImg = new Image()
    htmlImg.src = previewUrl
    const imgLoadPromise = new Promise((resolve) => {
      htmlImg.onload = () => resolve(new fabric.FabricImage(htmlImg))
      htmlImg.onerror = () => resolve(null)
    })

    imgLoadPromise
      .then((img) => {
        if (img) {
          const scaleX = width / htmlImg.naturalWidth
          const scaleY = height / htmlImg.naturalHeight
          const scale = Math.max(scaleX, scaleY)
          img.scale(scale)
          img.set({ left: width / 2, top: height / 2, originX: 'center', originY: 'center' })
          canvas.backgroundImage = img
          canvas.renderAll()
        }
        return getFileMetadata(fileKey)
      })
      .then((data) => {
        const meta = data?.metadata || {}

        if (meta.canvasjson) {
          canvas.loadFromJSON(JSON.parse(meta.canvasjson)).then(() => {
            // En modo vista los objetos no son seleccionables
            canvas.getObjects().forEach(obj => obj.set('selectable', false))
            canvas.renderAll()
          })
          return
        }

        const titulo = new fabric.Textbox(meta.titulo || 'Título', {
          left: 40, top: height - 160,
          fontSize: 48, fill: '#ffffff',
          fontFamily: 'Arial', fontWeight: 'bold',
          width: width - 80,
          shadow: '2px 2px 6px rgba(0,0,0,0.8)',
          selectable: false,
        })

        const subtitulo = new fabric.Textbox(meta.subtitulo || 'Subtítulo', {
          left: 40, top: height - 90,
          fontSize: 24, fill: '#eeeeee',
          fontFamily: 'Arial', width: width - 80,
          shadow: '1px 1px 4px rgba(0,0,0,0.8)',
          selectable: false,
        })

        canvas.add(titulo, subtitulo)
        canvas.renderAll()
      })

    return () => canvas.dispose()
  }, [previewUrl, fileKey])

  // ── Toggle edición ─────────────────────────────────────────────────────────

  const toggleEdit = () => {
    const canvas = fabricRef.current
    if (!canvas) return
    const next = !isEditing
    canvas.selection = next
    canvas.getObjects().forEach(obj => obj.set('selectable', next))
    canvas.renderAll()
    setIsEditing(next)
  }

  // ── Figuras ────────────────────────────────────────────────────────────────

  const addRect = () => {
    const rect = new fabric.Rect({
      left: 100, top: 100, width: 200, height: 100,
      fill: 'rgba(255,255,255,0.15)',
      stroke: '#ffffff', strokeWidth: 2,
    })
    fabricRef.current.add(rect)
    fabricRef.current.setActiveObject(rect)
  }

  const addCircle = () => {
    const circle = new fabric.Circle({
      left: 150, top: 120, radius: 60,
      fill: 'rgba(255,255,255,0.15)',
      stroke: '#ffffff', strokeWidth: 2,
    })
    fabricRef.current.add(circle)
    fabricRef.current.setActiveObject(circle)
  }

  const addLine = () => {
    const canvas = fabricRef.current
    const line = new fabric.Polyline(
      [{ x: 0, y: 0 }, { x: 300, y: 0 }],
      { stroke: '#ffffff', strokeWidth: 3, fill: 'transparent', left: 80, top: canvas.height / 2 }
    )
    canvas.add(line)
    canvas.setActiveObject(line)
  }

  const addText = () => {
    const text = new fabric.Textbox('Texto libre', {
      left: 100, top: 100,
      fontSize: 32, fill: '#ffffff',
      fontFamily: 'Arial', width: 300,
      shadow: '1px 1px 4px rgba(0,0,0,0.8)',
    })
    fabricRef.current.add(text)
    fabricRef.current.setActiveObject(text)
  }

  // ── Guardar ────────────────────────────────────────────────────────────────

  const handleSave = async () => {
    const canvas = fabricRef.current
    const objects = canvas.getObjects('textbox')
    const titulo = objects[0]?.text || ''
    const subtitulo = objects[1]?.text || ''
    const canvasJson = JSON.stringify(canvas.toJSON())

    setSaveStatus('saving')
    try {
      await updateMetadata(fileKey, { titulo, subtitulo, canvasjson: canvasJson })
      setSaveStatus('done')
      setTimeout(() => setSaveStatus('idle'), 2000)
    } catch {
      setSaveStatus('error')
      setTimeout(() => setSaveStatus('idle'), 2000)
    }
  }

  // ── Descargar PNG ──────────────────────────────────────────────────────────

  const handleDownload = () => {
    const url = fabricRef.current.toDataURL({ format: 'png', multiplier: 2 })
    const a = document.createElement('a')
    a.href = url
    a.download = `${fileKey.split('/').pop() || 'material'}.png`
    a.click()
  }

  const saveLabel = {
    idle: 'Guardar',
    saving: 'Guardando...',
    done: '✓ Guardado',
    error: '✗ Error',
  }[saveStatus]

  return (
    <div className="fabric-editor">
      <div className="fabric-editor__toolbar">
        <button className="fabric-editor__back" onClick={onBack}>← Regresar</button>

        {/* Herramientas — solo visibles en modo edición */}
        {isEditing && (
          <div className="fabric-editor__shapes">
            <button className="fabric-editor__shape-btn" onClick={addRect}>☐ Rect</button>
            <button className="fabric-editor__shape-btn" onClick={addCircle}>○ Círculo</button>
            <button className="fabric-editor__shape-btn" onClick={addLine}>— Línea</button>
            <button className="fabric-editor__shape-btn" onClick={addText}>T Texto</button>
          </div>
        )}

        <div className="fabric-editor__actions">
          {/* Botón Editar — modo vista */}
          {!isEditing && (
            <button className="fabric-editor__edit" onClick={toggleEdit}>
              Editar
            </button>
          )}

          {/* Guardar y Listo — modo edición */}
          {isEditing && (
            <>
              <button
                className={`fabric-editor__save fabric-editor__save--${saveStatus}`}
                onClick={handleSave}
                disabled={saveStatus === 'saving'}
              >
                {saveLabel}
              </button>
              <button className="fabric-editor__edit fabric-editor__edit--done" onClick={toggleEdit}>
                ✓ Listo
              </button>
            </>
          )}

          <button className="fabric-editor__download" onClick={handleDownload}>
            ↓ Descargar PNG
          </button>
        </div>
      </div>

      <div className="fabric-editor__canvas-wrapper" ref={wrapperRef}>
        <canvas ref={canvasRef} />
      </div>
    </div>
  )
}
