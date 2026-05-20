import { useEffect, useRef, useState, useCallback } from 'react'
import * as fabric from 'fabric'
import { usePreviewUrl } from '../../hooks/usePreviewUrl'
import { getFileMetadata, getSignedUrl, listFiles, uploadFile, createPlantilla, updatePlantilla } from '../../services/api'
import './CanvasEditor.css'

const FONTS = [
  // Sans-serif modernas
  'Montserrat', 'Poppins', 'Lato', 'Nunito', 'Raleway', 'Exo 2', 'Barlow Condensed',
  // Condensadas / impacto
  'Oswald', 'Roboto Condensed', 'Bebas Neue', 'Anton', 'Fjalla One', 'Righteous',
  // Display / decorativas
  'Impact', 'Abril Fatface', 'Cinzel', 'Pacifico', 'Lobster', 'Dancing Script', 'Permanent Marker',
  // Serif clásicas
  'Playfair Display', 'Georgia',
  // Monospace
  'Courier New',
  // Sistema
  'Arial',
]
const TIPOS = ['Título', 'Fecha', 'Horario', 'Nombre', 'Dirección']
const CUSTOM_PROPS = ['tipoTexto', 'curveRadius', 'isBackground', 'isCurvedText', 'isEditable']

// Convierte rgba(...) a hex #rrggbb para input type="color"
const toHexColor = (color) => {
  if (!color) return '#000000'
  if (color.startsWith('#')) return color.slice(0, 7) // recortar si tiene alpha
  const m = color.match(/rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)/)
  if (!m) return '#000000'
  return '#' + [m[1], m[2], m[3]].map((n) => parseInt(n).toString(16).padStart(2, '0')).join('')
}

// ── Canvas presets ───────────────────────────────────────────────────────────
const CANVAS_PRESETS = [
  { label: 'IG Story',     w: 1080, h: 1920, ratio: 9/16  },
  { label: 'IG Post',      w: 1080, h: 1080, ratio: 1     },
  { label: 'Teléfono',     w: 390,  h: 844,  ratio: 390/844 },
  { label: 'iPad',         w: 820,  h: 1180, ratio: 820/1180 },
  { label: 'PC 1080p',     w: 1920, h: 1080, ratio: 16/9  },
  { label: 'Landing Page', w: 1440, h: 900,  ratio: 16/10 },
  { label: 'A4 Vertical',  w: 794,  h: 1123, ratio: 794/1123 },
  { label: 'Facebook Post',w: 1200, h: 630,  ratio: 1200/630  },
]

// Mini visual thumb del ratio de canvas
const RatioThumb = ({ ratio, active }) => {
  const maxSide = 20
  const w = ratio >= 1 ? maxSide : Math.round(maxSide * ratio)
  const h = ratio >= 1 ? Math.round(maxSide / ratio) : maxSide
  return (
    <div
      className={`canvas-preset__ratio${active ? ' is-on' : ''}`}
      style={{ width: w, height: h }}
    />
  )
}

// ── Alignment SVG icons ─────────────────────────────────────────────────────

const AlignLeftIcon = () => (
  <svg width="12" height="10" viewBox="0 0 16 14" fill="currentColor">
    <rect x="0" y="0"  width="16" height="2.5" rx="1.2"/>
    <rect x="0" y="5"  width="10" height="2.5" rx="1.2"/>
    <rect x="0" y="10" width="16" height="2.5" rx="1.2"/>
  </svg>
)
const AlignCenterIcon = () => (
  <svg width="12" height="10" viewBox="0 0 16 14" fill="currentColor">
    <rect x="0"   y="0"  width="16" height="2.5" rx="1.2"/>
    <rect x="3"   y="5"  width="10" height="2.5" rx="1.2"/>
    <rect x="0"   y="10" width="16" height="2.5" rx="1.2"/>
  </svg>
)
const AlignRightIcon = () => (
  <svg width="12" height="10" viewBox="0 0 16 14" fill="currentColor">
    <rect x="0"  y="0"  width="16" height="2.5" rx="1.2"/>
    <rect x="6"  y="5"  width="10" height="2.5" rx="1.2"/>
    <rect x="0"  y="10" width="16" height="2.5" rx="1.2"/>
  </svg>
)
const AlignJustifyIcon = () => (
  <svg width="12" height="10" viewBox="0 0 16 14" fill="currentColor">
    <rect x="0" y="0"  width="16" height="2.5" rx="1.2"/>
    <rect x="0" y="5"  width="16" height="2.5" rx="1.2"/>
    <rect x="0" y="10" width="16" height="2.5" rx="1.2"/>
  </svg>
)

const ALIGN_OPTIONS = [
  ['left',    <AlignLeftIcon />,    'Izquierda'],
  ['center',  <AlignCenterIcon />,  'Centrado'],
  ['right',   <AlignRightIcon />,   'Derecha'],
  ['justify', <AlignJustifyIcon />, 'Justificado'],
]

// ── Shape SVG icons ──────────────────────────────────────────────────────────

const ShapeRectIcon     = () => <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="2" y="4" width="16" height="12" rx="2"/></svg>
const ShapeEllipseIcon  = () => <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8"><ellipse cx="10" cy="10" rx="8" ry="6"/></svg>
const ShapeTriangleIcon = () => <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8"><polygon points="10,3 18,17 2,17"/></svg>


// ── Layer SVG icons ──────────────────────────────────────────────────────────

const ToFrontIcon  = () => <svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor"><rect x="1" y="7" width="8" height="8" rx="1" opacity=".4"/><rect x="4" y="4" width="8" height="8" rx="1" opacity=".7"/><rect x="7" y="1" width="8" height="8" rx="1"/></svg>
const ForwardIcon  = () => <svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor"><rect x="1" y="5" width="9" height="9" rx="1" opacity=".45"/><rect x="6" y="2" width="9" height="9" rx="1"/></svg>
const BackwardIcon = () => <svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor"><rect x="1" y="5" width="9" height="9" rx="1"/><rect x="6" y="2" width="9" height="9" rx="1" opacity=".45"/></svg>
const ToBackIcon   = () => <svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor"><rect x="7" y="7" width="8" height="8" rx="1"/><rect x="4" y="4" width="8" height="8" rx="1" opacity=".6"/><rect x="1" y="1" width="8" height="8" rx="1" opacity=".3"/></svg>

// ── Image panel icons ────────────────────────────────────────────────────────

const CenterHIcon = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor">
    <rect x="2" y="5" width="14" height="8" rx="2" opacity=".25"/>
    <rect x="8" y="0" width="2" height="18" rx="1"/>
    <rect x="4" y="7" width="10" height="4" rx="1.5"/>
  </svg>
)
const CenterVIcon = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor">
    <rect x="5" y="2" width="8" height="14" rx="2" opacity=".25"/>
    <rect x="0" y="8" width="18" height="2" rx="1"/>
    <rect x="7" y="4" width="4" height="10" rx="1.5"/>
  </svg>
)
const CenterBothIcon = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor">
    <rect x="8" y="0" width="2" height="18" rx="1" opacity=".5"/>
    <rect x="0" y="8" width="18" height="2" rx="1" opacity=".5"/>
    <rect x="5" y="5" width="8" height="8" rx="2"/>
  </svg>
)
const FlipHIcon = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor">
    <rect x="8" y="1" width="2" height="16" rx="1"/>
    <path d="M7 4 L2 9 L7 14 Z" opacity=".5"/>
    <path d="M11 4 L16 9 L11 14 Z"/>
  </svg>
)
const FlipVIcon = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor">
    <rect x="1" y="8" width="16" height="2" rx="1"/>
    <path d="M4 7 L9 2 L14 7 Z" opacity=".5"/>
    <path d="M4 11 L9 16 L14 11 Z"/>
  </svg>
)

// ── Editable numeric value next to sliders ───────────────────────────────────

const NumInput = ({ value, min, max, step = 1, onChange }) => {
  const ref     = useRef(null)
  const live    = useRef(false)
  const [local, setLocal] = useState(String(value))

  // Sync incoming value when not focused
  useEffect(() => {
    if (!live.current) setLocal(String(value))
  }, [value])

  const commit = () => {
    live.current = false
    const n = parseFloat(local)
    if (!isNaN(n)) {
      const clamped = max != null ? Math.min(max, Math.max(min ?? n, n))
                                  : Math.max(min ?? n, n)
      onChange(clamped)
      setLocal(String(clamped))
    } else {
      setLocal(String(value))
    }
  }

  return (
    <input
      ref={ref}
      className="canvas-editor__num-input"
      type="number"
      value={local}
      step={step}
      onChange={(e) => { live.current = true; setLocal(e.target.value) }}
      onFocus={() => { live.current = true; ref.current?.select() }}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && ref.current?.blur()}
    />
  )
}

// ── Curved text builder ─────────────────────────────────────────────────────

function buildCurvedText(text, { fontSize, fontFamily, fill, fontWeight, radius }) {
  const absR = Math.abs(radius)
  const chars = [...text]
  const n = chars.length
  const avgCharW = fontSize * 0.55
  const totalAngle = (avgCharW * n) / absR
  const angleStep = n > 1 ? totalAngle / (n - 1) : 0
  const startAngle = -totalAngle / 2

  return chars.map((char, i) => {
    const theta = startAngle + i * angleStep
    const x = Math.sin(theta) * absR
    const y = radius > 0
      ? absR - Math.cos(theta) * absR
      : -(absR - Math.cos(theta) * absR)
    const rotation = radius > 0 ? theta * (180 / Math.PI) : -theta * (180 / Math.PI)

    return new fabric.FabricText(char === ' ' ? '\u00A0' : char, {
      left: x, top: y,
      fontSize, fontFamily, fill,
      fontWeight: fontWeight || 'normal',
      angle: rotation,
      originX: 'center', originY: 'bottom',
      selectable: false,
    })
  })
}

// ── Logo Flyout (panel lateral) ─────────────────────────────────────────────

const LogoThumb = ({ fileKey, onSelect }) => {
  const url = usePreviewUrl(fileKey)
  return (
    <button type="button" className="logo-flyout__thumb" onClick={() => onSelect(fileKey)}>
      {url && <img src={url} alt="" />}
    </button>
  )
}

const LogoFlyout = ({ elements, onUpload, onSelect, onClose }) => {
  const fileInputRef = useRef(null)
  const [uploading, setUploading] = useState(false)

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      await onUpload(file)
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  return (
    <>
      {/* backdrop transparente para cerrar al hacer click fuera */}
      <div className="logo-flyout__backdrop" onClick={onClose} />
      <div className="logo-flyout">
        <div className="logo-flyout__header">
          <span className="logo-flyout__title">ELEMENTOS</span>
          <button
            className="logo-flyout__upload-btn"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            title="Subir elemento a LabElementos"
          >
            {uploading ? 'Subiendo...' : '+ Añadir elemento'}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/gif,image/webp,image/svg+xml"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />
          <button className="logo-flyout__close-btn" onClick={onClose}>✕</button>
        </div>
        <div className="logo-flyout__grid">
          {elements.length === 0 && !uploading && (
            <p className="logo-flyout__empty">Aún no hay elementos. Usa <em>"+ Añadir elemento"</em> para subir PNGs.</p>
          )}
          {uploading && elements.length === 0 && (
            <p className="logo-flyout__empty">Subiendo...</p>
          )}
          {elements.map((el) => (
            <LogoThumb key={el.key} fileKey={el.key} onSelect={onSelect} />
          ))}
        </div>
      </div>
    </>
  )
}

// ── Element thumb ───────────────────────────────────────────────────────────



// ── Helper: add background image as interactive object ──────────────────────

function addBackgroundObject(canvas, htmlImg) {
  const maxW = canvas.width
  const maxH = canvas.height
  const scale  = Math.min(maxW / htmlImg.naturalWidth, maxH / htmlImg.naturalHeight)
  const canvasW = Math.round(htmlImg.naturalWidth  * scale)
  const canvasH = Math.round(htmlImg.naturalHeight * scale)

  canvas.setDimensions({ width: canvasW, height: canvasH })

  const img = new fabric.FabricImage(htmlImg, {
    left: 0, top: 0,
    scaleX: canvasW / htmlImg.naturalWidth,
    scaleY: canvasH / htmlImg.naturalHeight,
    originX: 'left', originY: 'top',
    isBackground: true,
  })
  canvas.add(img)
  canvas.sendObjectToBack(img)
  canvas.renderAll()
  return img
}

// ── Main component ──────────────────────────────────────────────────────────

const CanvasEditor = ({ fileKey, onBack, plantilla, adminEditPlantilla }) => {
  const isGeneralMode = Boolean(plantilla) && !adminEditPlantilla
  const activeFileKey = adminEditPlantilla?.fileKey || plantilla?.fileKey || fileKey

  const canvasRef  = useRef(null)
  const fabricRef  = useRef(null)
  const wrapperRef = useRef(null)
  const htmlImgRef = useRef(null)          // keep htmlImg alive for bg refresh
  const previewUrl = usePreviewUrl(activeFileKey)

  // History
  const historyRef      = useRef([])
  const historyIndexRef = useRef(-1)
  const isRestoringRef  = useRef(false)
  const [canUndo, setCanUndo] = useState(false)
  const [canRedo, setCanRedo] = useState(false)

  // Zoom
  const [zoom, setZoom] = useState(100)

  // Selection
  const [selectedObj, setSelectedObj] = useState(null)
  const [saveStatus, setSaveStatus]   = useState('idle')
  const [showSaveModal, setShowSaveModal] = useState(false)
  const [modalSaveStatus, setModalSaveStatus] = useState('idle') // idle | saving | done | error
  const [saveError, setSaveError] = useState(null)
  const [designName, setDesignName] = useState('')
  const [elements, setElements]       = useState([])
  const [showLogoPicker, setShowLogoPicker] = useState(false)

  // Text props
  const [textProps, setTextProps] = useState({
    fontFamily: 'Montserrat', fontSize: 32,
    fill: '#ffffff', fontWeight: 'normal',
    fontStyle: 'normal', textAlign: 'left',
    tipoTexto: '', charSpacing: 0, scaleX: 1,
    stroke: '', strokeWidth: 0, isEditable: true,
  })
  const [validationError, setValidationError] = useState(null)
  const [strokeEnabled, setStrokeEnabled] = useState(false)

  // Shape props
  const [shapeProps, setShapeProps] = useState({
    fill: '#ffffff', stroke: '#000000', strokeWidth: 0, scaleX: 1, scaleY: 1, rx: 0,
  })
  const [shapeStrokeEnabled, setShapeStrokeEnabled] = useState(false)

  // Shadow
  const [shadow, setShadow] = useState({ enabled: false, color: '#000000', blur: 6, offsetX: 2, offsetY: 2 })

  // Curve
  const [curveRadius, setCurveRadius] = useState(0)
  const curvedSrcRef   = useRef(null)   // hidden source Textbox when curve is active
  const curveRadiusRef = useRef(0)      // non-stale mirror of curveRadius for useCallback

  // Object opacity
  const [opacity, setOpacity] = useState(1)

  // Image props
  const [imgScale, setImgScale]   = useState(1)
  const [imgFlipX, setImgFlipX]   = useState(false)
  const [imgFlipY, setImgFlipY]   = useState(false)

  // Canvas size (dimensiones de display)
  const [customW, setCustomW] = useState(1080)
  const [customH, setCustomH] = useState(1080)

  // ── History helpers ───────────────────────────────────────────────────────

  const updateHistoryButtons = () => {
    setCanUndo(historyIndexRef.current > 0)
    setCanRedo(historyIndexRef.current < historyRef.current.length - 1)
  }

  const saveHistory = useCallback(() => {
    if (isRestoringRef.current) return
    const canvas = fabricRef.current
    if (!canvas) return
    const json = JSON.stringify(canvas.toJSON(CUSTOM_PROPS))
    historyRef.current = historyRef.current.slice(0, historyIndexRef.current + 1)
    historyRef.current.push(json)
    if (historyRef.current.length > 50) historyRef.current.shift()
    historyIndexRef.current = historyRef.current.length - 1
    updateHistoryButtons()
  }, [])

  const undo = useCallback(() => {
    if (historyIndexRef.current <= 0) return
    historyIndexRef.current--
    isRestoringRef.current = true
    const state = historyRef.current[historyIndexRef.current]
    fabricRef.current.loadFromJSON(JSON.parse(state)).then(() => {
      // Refresh background image src (signed URLs expire)
      refreshBackground(fabricRef.current)
      fabricRef.current.renderAll()
      isRestoringRef.current = false
      updateHistoryButtons()
    })
  }, [])

  const redo = useCallback(() => {
    if (historyIndexRef.current >= historyRef.current.length - 1) return
    historyIndexRef.current++
    isRestoringRef.current = true
    const state = historyRef.current[historyIndexRef.current]
    fabricRef.current.loadFromJSON(JSON.parse(state)).then(() => {
      refreshBackground(fabricRef.current)
      fabricRef.current.renderAll()
      isRestoringRef.current = false
      updateHistoryButtons()
    })
  }, [])

  // Replace background object's image element with fresh htmlImg (avoids expired URLs)
  const refreshBackground = (canvas) => {
    const htmlImg = htmlImgRef.current
    if (!htmlImg) return
    const bgObj = canvas.getObjects().find((o) => o.isBackground)
    if (bgObj) {
      bgObj.setElement(htmlImg)
      canvas.sendObjectToBack(bgObj)
    }
  }

  // ── Canvas init ───────────────────────────────────────────────────────────

  useEffect(() => {
    if (!previewUrl || !canvasRef.current || !wrapperRef.current) return

    const wrapper = wrapperRef.current

    let initW, initH
    if (adminEditPlantilla) {
      initW = adminEditPlantilla.canvasWidth  || 800
      initH = adminEditPlantilla.canvasHeight || 600
    } else if (isGeneralMode) {
      initW = plantilla.canvasWidth  || 800
      initH = plantilla.canvasHeight || 600
    } else {
      initW = (wrapper.offsetWidth  || window.innerWidth  - 320) - 48
      initH = (wrapper.offsetHeight || window.innerHeight - 49)  - 48
    }

    const canvas = new fabric.Canvas(canvasRef.current, {
      width: initW, height: initH,
      selection: true, backgroundColor: '#ffffff',
      enableRetinaScaling: true,
    })
    fabricRef.current = canvas

    // Load background image
    const htmlImg = new Image()
    htmlImg.src = previewUrl
    new Promise((resolve) => {
      htmlImg.onload  = () => resolve(htmlImg)
      htmlImg.onerror = () => resolve(null)
    }).then(async (img) => {
      if (img) htmlImgRef.current = img

      if (adminEditPlantilla) {
        // Admin-edit mode: restore existing design with full admin tools
        const parsedJson = JSON.parse(adminEditPlantilla.canvasjson)
        isRestoringRef.current = true
        await canvas.loadFromJSON(parsedJson)
        if (img) refreshBackground(canvas)
        canvas.renderAll()
        isRestoringRef.current = false
        saveHistory()
        setCustomW(adminEditPlantilla.canvasWidth  || 800)
        setCustomH(adminEditPlantilla.canvasHeight || 600)
      } else if (isGeneralMode) {
        // General mode: restore canvas from plantilla.canvasjson
        const parsedJson = JSON.parse(plantilla.canvasjson)

        isRestoringRef.current = true
        await canvas.loadFromJSON(parsedJson)
        if (img) refreshBackground(canvas)

        // Lock background so it can't be selected
        canvas.getObjects().forEach((obj) => {
          if (obj.isBackground) {
            obj.selectable = false
            obj.evented    = false
          }
        })

        canvas.renderAll()
        isRestoringRef.current = false
        saveHistory()
        setCustomW(plantilla.canvasWidth  || 800)
        setCustomH(plantilla.canvasHeight || 600)
      } else {
        // Admin mode: add bg object first, then load saved metadata JSON
        if (img) {
          addBackgroundObject(canvas, img)
          setCustomW(canvas.width)
          setCustomH(canvas.height)
        }
        const data = await getFileMetadata(fileKey)
        const meta = data?.metadata || {}
        if (meta.canvasjson) {
          isRestoringRef.current = true
          await canvas.loadFromJSON(JSON.parse(meta.canvasjson))
          refreshBackground(canvas)
          canvas.renderAll()
          isRestoringRef.current = false
        }
        saveHistory()
      }
    })

    // ── Selection events ───────────────────────────────────────────────────
    const syncSelection = ({ selected }) => {
      const obj = selected?.[0] ?? null
      setSelectedObj(obj)
      if (!obj) return

      setOpacity(obj.opacity ?? 1)

      // Resolve text source: plain textbox, or hidden source behind a curved group
      let textSrc = null
      if (obj.type === 'textbox') {
        textSrc = obj
        // If this textbox has a curve but curvedSrcRef is stale, re-pair
        if ((obj.curveRadius ?? 0) !== 0) curvedSrcRef.current = obj
        else curvedSrcRef.current = null
      } else if (obj.isCurvedText) {
        // Re-pair with hidden textbox on first selection after restore
        if (!curvedSrcRef.current) {
          curvedSrcRef.current = canvas.getObjects().find(
            (o) => o.type === 'textbox' && o.visible === false &&
                   Math.abs((o.left ?? 0) - (obj.left ?? 0)) < 30
          ) ?? null
        }
        textSrc = curvedSrcRef.current
      }

      if (textSrc) {
        const objShadow = textSrc.shadow
        setShadow(objShadow
          ? { enabled: true, color: objShadow.color || '#000000', blur: objShadow.blur ?? 6, offsetX: objShadow.offsetX ?? 2, offsetY: objShadow.offsetY ?? 2 }
          : { enabled: false, color: '#000000', blur: 6, offsetX: 2, offsetY: 2 }
        )
        const r = textSrc.curveRadius ?? 0
        setCurveRadius(r)
        curveRadiusRef.current = r
        setTextProps({
          fontFamily:  textSrc.fontFamily  || 'Montserrat',
          fontSize:    textSrc.fontSize    || 32,
          fill:        typeof textSrc.fill === 'string' ? textSrc.fill : '#ffffff',
          fontWeight:  textSrc.fontWeight  || 'normal',
          fontStyle:   textSrc.fontStyle   || 'normal',
          textAlign:   textSrc.textAlign   || 'left',
          tipoTexto:   textSrc.tipoTexto   || '',
          charSpacing: textSrc.charSpacing || 0,
          scaleX:      textSrc.scaleX      || 1,
          stroke:      textSrc.stroke      || '',
          strokeWidth: textSrc.strokeWidth || 0,
          isEditable:  textSrc.isEditable  ?? true,
        })
        setStrokeEnabled((textSrc.strokeWidth || 0) > 0)
      }

      if (obj.type === 'image') {
        setImgScale(obj.scaleX ?? 1)
        setImgFlipX(obj.flipX  ?? false)
        setImgFlipY(obj.flipY  ?? false)
      }

      if (['rect', 'ellipse', 'triangle'].includes(obj.type)) {
        setShapeProps({
          fill:        obj.fill        ?? '#ffffff',
          stroke:      obj.stroke      ?? '#000000',
          strokeWidth: obj.strokeWidth ?? 0,
          scaleX:      obj.scaleX      ?? 1,
          scaleY:      obj.scaleY      ?? 1,
          rx:          obj.rx          ?? 0,
        })
        setShapeStrokeEnabled((obj.strokeWidth ?? 0) > 0)
        setOpacity(obj.opacity ?? 1)
        setShadow(obj.shadow
          ? { enabled: true, color: toHexColor(obj.shadow.color ?? '#000000'), blur: obj.shadow.blur ?? 6, offsetX: obj.shadow.offsetX ?? 2, offsetY: obj.shadow.offsetY ?? 2 }
          : { enabled: false, color: '#000000', blur: 6, offsetX: 2, offsetY: 2 }
        )
      }
    }

    canvas.on('selection:created', syncSelection)
    canvas.on('selection:updated', syncSelection)
    canvas.on('selection:cleared', () => setSelectedObj(null))
    canvas.on('object:added',      saveHistory)
    canvas.on('object:modified',   saveHistory)
    canvas.on('object:removed',    saveHistory)

    // ── ALT + scroll → scale selected object(s) ───────────────────────────
    canvas.on('mouse:wheel', (opt) => {
      opt.e.preventDefault()
      opt.e.stopPropagation()
      if (opt.e.altKey) {
        const obj = canvas.getActiveObject()
        if (obj) {
          const factor = opt.e.deltaY < 0 ? 1.05 : 0.95
          const newSX = Math.max(0.05, (obj.scaleX ?? 1) * factor)
          const newSY = Math.max(0.05, (obj.scaleY ?? 1) * factor)
          obj.set({ scaleX: newSX, scaleY: newSY })
          obj.setCoords()
          canvas.renderAll()
          canvas.fire('object:modified', { target: obj })
        }
      }
      // scroll sin ALT → no hace nada
    })

    return () => canvas.dispose()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewUrl, fileKey, plantilla, adminEditPlantilla])

  // ── Keyboard shortcuts ────────────────────────────────────────────────────

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); undo() }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key === 'z'))) { e.preventDefault(); redo() }
      // ALT + = or ALT + + → scale selected up
      if (e.altKey && (e.key === '=' || e.key === '+')) {
        e.preventDefault()
        const obj = fabricRef.current?.getActiveObject()
        if (obj) {
          obj.set({ scaleX: (obj.scaleX ?? 1) * 1.05, scaleY: (obj.scaleY ?? 1) * 1.05 })
          obj.setCoords(); fabricRef.current.renderAll()
          fabricRef.current.fire('object:modified', { target: obj })
        }
      }
      // ALT + - → scale selected down
      if (e.altKey && e.key === '-') {
        e.preventDefault()
        const obj = fabricRef.current?.getActiveObject()
        if (obj) {
          obj.set({ scaleX: Math.max(0.05, (obj.scaleX ?? 1) * 0.95), scaleY: Math.max(0.05, (obj.scaleY ?? 1) * 0.95) })
          obj.setCoords(); fabricRef.current.renderAll()
          fabricRef.current.fire('object:modified', { target: obj })
        }
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        const active = fabricRef.current?.getActiveObject()
        if (active && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
          fabricRef.current.remove(active)
          fabricRef.current.renderAll()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [undo, redo])

  // ── Load elements ─────────────────────────────────────────────────────────

  useEffect(() => {
    listFiles('LabContent/LabAdmin/LabElementos')
      .then((files) => setElements(files.filter((f) => /\.(png|gif|webp|svg)$/i.test(f.key))))
      .catch(() => {})
  }, [])

  // ── Text prop helpers ─────────────────────────────────────────────────────

  // Helper: rebuild curved group after source textbox props change
  const rebuildCurvedGroup = useCallback((canvas, oldGroup) => {
    const src = curvedSrcRef.current
    const r   = curveRadiusRef.current
    if (!src || r === 0) return
    const chars = buildCurvedText(src.text, {
      fontSize: src.fontSize, fontFamily: src.fontFamily,
      fill: src.fill, fontWeight: src.fontWeight, radius: r,
    })
    const group = new fabric.Group(chars, {
      left: oldGroup?.left ?? src.left, top: oldGroup?.top ?? src.top,
      originX: oldGroup?.originX || 'center', originY: oldGroup?.originY || 'center',
      isCurvedText: true,
      opacity: src.opacity ?? 1,
    })
    if (oldGroup) canvas.remove(oldGroup)
    canvas.add(group)
    canvas.setActiveObject(group)
    setSelectedObj(group)
  }, [])

  const applyProp = useCallback((prop, value) => {
    const canvas = fabricRef.current
    const obj = canvas?.getActiveObject()
    if (!obj) return
    const isCurved = obj.isCurvedText && curvedSrcRef.current
    const target = isCurved ? curvedSrcRef.current : obj
    target.set(prop, value)
    if (isCurved) rebuildCurvedGroup(canvas, obj)
    else canvas.renderAll()
    setTextProps((prev) => ({ ...prev, [prop]: value }))
  }, [rebuildCurvedGroup])

  const changeFontSize = (delta) => {
    const canvas = fabricRef.current
    const obj = canvas?.getActiveObject()
    if (!obj) return
    const src = (obj.isCurvedText && curvedSrcRef.current) ? curvedSrcRef.current : obj
    const newSize = Math.max(8, (src.fontSize || 32) + delta)
    applyProp('fontSize', newSize)
  }

  // ── Shadow ────────────────────────────────────────────────────────────────

  const applyShadow = useCallback((newShadow) => {
    const canvas = fabricRef.current
    const obj = canvas?.getActiveObject()
    if (!obj) return
    const shadowVal = newShadow.enabled
      ? new fabric.Shadow({ color: newShadow.color, blur: newShadow.blur, offsetX: newShadow.offsetX, offsetY: newShadow.offsetY })
      : null
    const isCurved = obj.isCurvedText && curvedSrcRef.current
    if (isCurved) {
      curvedSrcRef.current.set('shadow', shadowVal)
      obj.set('shadow', shadowVal)   // also on the group for visual
    } else {
      obj.set('shadow', shadowVal)
    }
    canvas.renderAll()
    setShadow(newShadow)
  }, [])

  // ── Opacity ───────────────────────────────────────────────────────────────

  const changeOpacity = useCallback((val) => {
    const obj = fabricRef.current?.getActiveObject()
    if (!obj) return
    obj.set('opacity', val)
    fabricRef.current.renderAll()
    setOpacity(val)
  }, [])

  // ── Layers ────────────────────────────────────────────────────────────────

  const bringForward = () => { const c = fabricRef.current; c.bringObjectForward(c.getActiveObject()); c.renderAll() }
  const sendBackward = () => { const c = fabricRef.current; c.sendObjectBackwards(c.getActiveObject()); c.renderAll() }
  const bringToFront = () => { const c = fabricRef.current; c.bringObjectToFront(c.getActiveObject()); c.renderAll() }
  const sendToBack   = () => { const c = fabricRef.current; c.sendObjectToBack(c.getActiveObject()); c.renderAll() }

  // ── Image helpers ─────────────────────────────────────────────────────────

  const centerH = () => {
    const canvas = fabricRef.current
    const obj = canvas?.getActiveObject()
    if (!obj) return
    canvas.centerObjectH(obj)
    canvas.renderAll()
  }

  const centerV = () => {
    const canvas = fabricRef.current
    const obj = canvas?.getActiveObject()
    if (!obj) return
    canvas.centerObjectV(obj)
    canvas.renderAll()
  }

  const centerBoth = () => {
    const canvas = fabricRef.current
    const obj = canvas?.getActiveObject()
    if (!obj) return
    canvas.centerObject(obj)
    canvas.renderAll()
  }

  const changeImgScale = (val) => {
    const obj = fabricRef.current?.getActiveObject()
    if (!obj || obj.type !== 'image') return
    obj.scale(val)
    fabricRef.current.renderAll()
    setImgScale(val)
  }

  const flipH = () => {
    const obj = fabricRef.current?.getActiveObject()
    if (!obj) return
    const next = !obj.flipX
    obj.set('flipX', next)
    fabricRef.current.renderAll()
    setImgFlipX(next)
  }

  const flipV = () => {
    const obj = fabricRef.current?.getActiveObject()
    if (!obj) return
    const next = !obj.flipY
    obj.set('flipY', next)
    fabricRef.current.renderAll()
    setImgFlipY(next)
  }

  // ── Canvas resize ─────────────────────────────────────────────────────────

  const resizeCanvas = useCallback((logW, logH) => {
    const canvas = fabricRef.current
    const wrapper = wrapperRef.current
    if (!canvas) return

    const lW = Math.max(50, Math.round(logW))
    const lH = Math.max(50, Math.round(logH))

    // Calcular dimensiones de DISPLAY que siempre caben en el wrapper
    const padding = 48
    const availW = (wrapper?.offsetWidth  || window.innerWidth  - 320) - padding
    const availH = (wrapper?.offsetHeight || window.innerHeight - 49)  - padding
    const fitScale = Math.min(availW / lW, availH / lH, 1)
    const dispW = Math.round(lW * fitScale)
    const dispH = Math.round(lH * fitScale)

    const prevW = canvas.width
    const prevH = canvas.height
    const ratioX = dispW / prevW
    const ratioY = dispH / prevH

    canvas.setDimensions({ width: dispW, height: dispH })

    canvas.getObjects().forEach((obj) => {
      if (obj.isBackground) {
        obj.set({ left: 0, top: 0 })
      } else {
        obj.set({
          left:   (obj.left  ?? 0) * ratioX,
          top:    (obj.top   ?? 0) * ratioY,
          scaleX: (obj.scaleX ?? 1) * ratioX,
          scaleY: (obj.scaleY ?? 1) * ratioY,
        })
      }
      obj.setCoords()
    })
    canvas.setZoom(1)
    canvas.viewportTransform[4] = 0
    canvas.viewportTransform[5] = 0
    canvas.requestRenderAll()
    setZoom(100)
    setCustomW(lW)
    setCustomH(lH)
  }, [])

  // ── Curved text (live — no button) ───────────────────────────────────────

  const applyCurveLive = useCallback((val) => {
    const canvas = fabricRef.current
    if (!canvas) return

    const active = canvas.getActiveObject()
    // Determine source textbox
    const src = active?.type === 'textbox'
      ? active
      : (active?.isCurvedText && curvedSrcRef.current ? curvedSrcRef.current : null)
    if (!src) { setCurveRadius(val); curveRadiusRef.current = val; return }

    curvedSrcRef.current = src
    curveRadiusRef.current = val
    src.set('curveRadius', val)

    // Remove existing curved group
    const existing = canvas.getObjects().find((o) => o.isCurvedText)
    const prevLeft    = existing?.left    ?? src.left
    const prevTop     = existing?.top     ?? src.top
    const prevOriginX = existing?.originX || 'center'
    const prevOriginY = existing?.originY || 'center'
    if (existing) canvas.remove(existing)

    if (val === 0) {
      src.set({ visible: true, evented: true })
      canvas.setActiveObject(src)
      curvedSrcRef.current = null
    } else {
      src.set({ visible: false, evented: false })
      const chars = buildCurvedText(src.text, {
        fontSize: src.fontSize, fontFamily: src.fontFamily,
        fill: src.fill, fontWeight: src.fontWeight, radius: val,
      })
      const group = new fabric.Group(chars, {
        left: prevLeft, top: prevTop,
        originX: prevOriginX, originY: prevOriginY,
        isCurvedText: true,
        opacity: src.opacity ?? 1,
      })
      canvas.add(group)
      canvas.setActiveObject(group)
      setSelectedObj(group)
    }
    canvas.renderAll()
    setCurveRadius(val)
  }, [])

  // ── Add text ──────────────────────────────────────────────────────────────

  const addText = () => {
    const canvas = fabricRef.current
    const fontSize = Math.max(20, Math.round(canvas.width * 0.05))
    const text = new fabric.Textbox('Texto', {
      fontSize, fill: '#ffffff',
      fontFamily: 'Montserrat',
      width: Math.min(canvas.width - Math.round(canvas.width * 0.1), canvas.width * 0.8),
      originX: 'center', originY: 'center',
      shadow: `${Math.round(fontSize * 0.03)}px ${Math.round(fontSize * 0.03)}px ${Math.round(fontSize * 0.12)}px rgba(0,0,0,0.8)`,
      textAlign: 'center',
      isEditable: true,
    })
    canvas.add(text)
    canvas.centerObject(text)
    canvas.setActiveObject(text)
    canvas.renderAll()
  }

  // ── Add shape ─────────────────────────────────────────────────────────────

  const addShape = (type) => {
    const canvas = fabricRef.current
    if (!canvas) return
    const cx = canvas.width  / 2
    const cy = canvas.height / 2
    const defaults = { left: cx, top: cy, originX: 'center', originY: 'center', fill: '#ffffff', stroke: null, strokeWidth: 0 }
    let shape
    if (type === 'rect')     shape = new fabric.Rect({ ...defaults, width: 140, height: 140, rx: 0, ry: 0 })
    if (type === 'ellipse')  shape = new fabric.Ellipse({ ...defaults, rx: 70, ry: 70 })
    if (type === 'triangle') shape = new fabric.Triangle({ ...defaults, width: 140, height: 140 })
    if (!shape) return
    canvas.add(shape)
    canvas.setActiveObject(shape)
    canvas.renderAll()
  }

  const applyShapeProp = (prop, val) => {
    const obj = fabricRef.current?.getActiveObject()
    if (!obj) return
    obj.set(prop, val)
    fabricRef.current.renderAll()
    setShapeProps(p => ({ ...p, [prop]: val }))
  }

  const applyShapeShadow = (s) => {
    const obj = fabricRef.current?.getActiveObject()
    if (!obj) return
    obj.set('shadow', s.enabled ? new fabric.Shadow({ color: s.color, blur: s.blur, offsetX: s.offsetX, offsetY: s.offsetY }) : null)
    fabricRef.current.renderAll()
    setShadow(s)
  }

  // ── Upload element to LabElementos + refresh list ─────────────────────────

  const handleUploadElement = async (file) => {
    await uploadFile('LabContent/LabAdmin/LabElementos', file)
    const files = await listFiles('LabContent/LabAdmin/LabElementos')
    setElements(files.filter((f) => /\.(png|gif|webp|svg)$/i.test(f.key)))
  }

  // ── Add element / logo ────────────────────────────────────────────────────

  const addElement = async (elemKey) => {
    const canvas = fabricRef.current
    const url = await getSignedUrl(elemKey)
    if (!url) return
    const htmlImg = new Image()
    htmlImg.crossOrigin = 'anonymous'
    htmlImg.src = url
    htmlImg.onload = () => {
      const img = new fabric.FabricImage(htmlImg)
      const scale = 120 / Math.max(htmlImg.naturalWidth, htmlImg.naturalHeight)
      img.scale(scale)
      img.set({
        left:    canvas.width  / 2,
        top:     canvas.height / 2,
        originX: 'center',
        originY: 'center',
      })
      img.setCoords()
      canvas.add(img)
      canvas.setActiveObject(img)
      canvas.renderAll()
    }
    setShowLogoPicker(false)
  }

  // ── Zoom controls ─────────────────────────────────────────────────────────

  const zoomIn = () => {
    const canvas = fabricRef.current
    const z = Math.min(canvas.getZoom() * 1.2, 5)
    canvas.setZoom(z); setZoom(Math.round(z * 100))
  }
  const zoomOut = () => {
    const canvas = fabricRef.current
    const z = Math.max(canvas.getZoom() / 1.2, 0.04)
    canvas.setZoom(z); setZoom(Math.round(z * 100))
  }
  const resetZoom = () => {
    const canvas = fabricRef.current
    canvas.setZoom(1)
    canvas.viewportTransform[4] = 0
    canvas.viewportTransform[5] = 0
    canvas.requestRenderAll()
    setZoom(100)
  }

  // ── Save / Download ───────────────────────────────────────────────────────

  const handleSave = () => {
    const canvas = fabricRef.current
    if (canvas) {
      const texts = canvas.getObjects().filter((o) => o.type === 'textbox')
      const sinTipo = texts.filter((o) => !o.tipoTexto)
      if (sinTipo.length > 0) {
        const preview = sinTipo
          .map((o) => `"${(o.text || '').slice(0, 24).trim() || '(vacío)'}"`)
          .join(', ')
        setValidationError(
          `${sinTipo.length === 1 ? '1 texto no tiene' : `${sinTipo.length} textos no tienen`} un "Tipo de texto" asignado.\n\nTextos afectados: ${preview}`
        )
        return
      }
    }
    setValidationError(null)
    setModalSaveStatus('idle')
    setSaveError(null)
    setDesignName(
      adminEditPlantilla?.titulo ||
      fileKey?.split('/').pop().replace(/\.[^.]+$/, '') ||
      ''
    )
    setShowSaveModal(true)
  }

  const handlePublish = async (categoria) => {
    setModalSaveStatus('saving')
    try {
      const canvasjson = JSON.stringify(fabricRef.current.toJSON(CUSTOM_PROPS))
      if (adminEditPlantilla) {
        await updatePlantilla(adminEditPlantilla._id, {
          titulo: designName.trim() || adminEditPlantilla.titulo,
          canvasjson,
          canvasWidth:  fabricRef.current.width,
          canvasHeight: fabricRef.current.height,
        })
      } else {
        await createPlantilla({
          titulo: designName.trim() || fileKey.split('/').pop(),
          categoria,
          fileKey,
          canvasjson,
          canvasWidth:  fabricRef.current.width,
          canvasHeight: fabricRef.current.height,
        })
      }
      setModalSaveStatus('done')
      setTimeout(() => { setShowSaveModal(false); setModalSaveStatus('idle') }, 1800)
    } catch (err) {
      setSaveError(err?.message || 'Error al guardar')
      setModalSaveStatus('error')
    }
  }


  const handleDownload = () => {
    const canvas = fabricRef.current
    const currentZoom = canvas.getZoom()
    const vpt = [...canvas.viewportTransform]
    canvas.setZoom(1)
    canvas.viewportTransform[4] = 0; canvas.viewportTransform[5] = 0
    const url = canvas.toDataURL({ format: 'png', multiplier: 2 })
    canvas.setZoom(currentZoom)
    canvas.viewportTransform = vpt
    canvas.requestRenderAll()
    const a = document.createElement('a')
    a.href = url
    a.download = `${plantilla?.titulo || activeFileKey.split('/').pop() || 'diseno'}.png`
    a.click()
  }

  // ── Derived state ─────────────────────────────────────────────────────────

  const saveLabel    = { idle: 'Guardar', saving: 'Guardando...', done: '✓ Guardado', error: '✗ Error' }[saveStatus]
  const isText          = selectedObj?.type === 'textbox' || (selectedObj?.isCurvedText && curvedSrcRef.current != null)
  const isImage         = selectedObj?.type === 'image'
  const isShape         = ['rect', 'ellipse', 'triangle'].includes(selectedObj?.type)
  const isMultiSel      = selectedObj?.type === 'activeSelection'
  const isCanvas        = !selectedObj
  const hasSelection    = !!selectedObj

  // ── Layers block (shared) ─────────────────────────────────────────────────

  const LayersBlock = () => (
    <div className="canvas-editor__panel-block">
      <p className="canvas-editor__sub-label">CAPAS</p>
      <div className="canvas-editor__layers-row">
        <button className="canvas-editor__layer-btn" disabled={!hasSelection} onClick={bringToFront} title="Traer al frente">
          <ToFrontIcon /><span>Frente</span>
        </button>
        <button className="canvas-editor__layer-btn" disabled={!hasSelection} onClick={bringForward} title="Subir un nivel">
          <ForwardIcon /><span>Subir</span>
        </button>
        <button className="canvas-editor__layer-btn" disabled={!hasSelection} onClick={sendBackward} title="Bajar un nivel">
          <BackwardIcon /><span>Bajar</span>
        </button>
        <button className="canvas-editor__layer-btn" disabled={!hasSelection} onClick={sendToBack} title="Enviar al fondo">
          <ToBackIcon /><span>Fondo</span>
        </button>
      </div>
    </div>
  )

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="canvas-editor">

      {/* ── Toolbar ── */}
      <div className="canvas-editor__toolbar">
        <div className="canvas-editor__toolbar-left">
          <button className="canvas-editor__back" onClick={onBack}>← Regresar</button>
          <div className="canvas-editor__history">
            <button className="canvas-editor__hist-btn" onClick={undo} disabled={!canUndo} title="Deshacer (Ctrl+Z)">↩</button>
            <button className="canvas-editor__hist-btn" onClick={redo} disabled={!canRedo} title="Rehacer (Ctrl+Y)">↪</button>
          </div>
          <div className="canvas-editor__zoom-ctrl">
            <button className="canvas-editor__zoom-btn" onClick={zoomOut}>−</button>
            <button className="canvas-editor__zoom-label" onClick={resetZoom}>{zoom}%</button>
            <button className="canvas-editor__zoom-btn" onClick={zoomIn}>+</button>
          </div>
          {hasSelection && (
            <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)', marginLeft: 4 }}>
              {isMultiSel ? `${selectedObj._objects?.length ?? ''}  objetos` : '1 objeto'}
            </span>
          )}
        </div>
        <div className="canvas-editor__toolbar-actions">
          {!isGeneralMode && (
            <button className={`canvas-editor__save canvas-editor__save--${saveStatus}`} onClick={handleSave} disabled={saveStatus === 'saving'}>{saveLabel}</button>
          )}
          <button className="canvas-editor__download" onClick={handleDownload}>↓ Descargar PNG</button>
        </div>
      </div>

      <div className="canvas-editor__body">

        {/* ── Canvas ── */}
        <div
          className="canvas-editor__canvas-wrapper"
          ref={wrapperRef}
          onClick={(e) => {
            const canvas = fabricRef.current
            if (!canvas) return
            // Fabric crea un .canvas-container con lower + upper canvas
            // Si el click NO fue dentro de ese contenedor → deseleccionar
            const fabricContainer = canvasRef.current?.parentElement
            if (fabricContainer && !fabricContainer.contains(e.target)) {
              canvas.discardActiveObject()
              canvas.renderAll()
            }
          }}
        >
          <canvas ref={canvasRef} />
        </div>

        {/* ── Panel ── */}
        <aside className="canvas-editor__panel">

          {/* ── Logo ── */}
          <div className="canvas-editor__panel-block">
            <button className="canvas-editor__logo-btn" onClick={() => setShowLogoPicker(true)}>
              <span className="canvas-editor__logo-icon">🖼</span>
              <div className="canvas-editor__logo-text">
                <span className="canvas-editor__logo-label">ELIGE UN ELEMENTO</span>
                <span className="canvas-editor__logo-hint">Elemento predeterminado</span>
              </div>
            </button>
          </div>

          <div className="canvas-editor__divider" />

          {/* ── Añadir texto (solo admins) ── */}
          {!isGeneralMode && (
            <div className="canvas-editor__panel-block">
              <button className="canvas-editor__add-text" onClick={addText}>+ Añadir texto</button>
            </div>
          )}

          {/* ── Figuras ── */}
          <div className="canvas-editor__panel-block">
            <div className="canvas-editor__shapes-row">
              <button className="canvas-editor__shape-btn" onClick={() => addShape('rect')} title="Cuadrado">
                <ShapeRectIcon />
              </button>
              <button className="canvas-editor__shape-btn" onClick={() => addShape('ellipse')} title="Elipse">
                <ShapeEllipseIcon />
              </button>
              <button className="canvas-editor__shape-btn" onClick={() => addShape('triangle')} title="Triángulo">
                <ShapeTriangleIcon />
              </button>
            </div>
          </div>

          <div className="canvas-editor__divider" />

          {/* ── Contenido dinámico con scroll ── */}
          <div className="canvas-editor__panel-scroll">

          {/* ════════════════════════════════════════
              PANEL DE TEXTO (solo cuando es textbox)
          ════════════════════════════════════════ */}
          {isText && (
            <>
              {/* ── TIPOGRAFÍA + SOMBRA ── */}
              <div className="canvas-editor__panel-block">

                {/* Fila 1: Fuente + Tamaño + B + I + Color */}
                <div className="canvas-editor__typo-row">
                  <select
                    className="canvas-editor__font-select canvas-editor__font-select--compact"
                    value={textProps.fontFamily}
                    onChange={(e) => applyProp('fontFamily', e.target.value)}
                  >
                    {FONTS.map((f) => <option key={f} value={f}>{f}</option>)}
                  </select>
                  <div className="canvas-editor__sep" />
                  <button className="canvas-editor__sz-btn" onClick={() => changeFontSize(-2)}>A-</button>
                  <span className="canvas-editor__font-size-label">{textProps.fontSize}</span>
                  <button className="canvas-editor__sz-btn" onClick={() => changeFontSize(+2)}>A+</button>
                  <div className="canvas-editor__sep" />
                  <button
                    className={`canvas-editor__fmt-btn${textProps.fontWeight === 'bold' ? ' is-on' : ''}`}
                    onClick={() => applyProp('fontWeight', textProps.fontWeight === 'bold' ? 'normal' : 'bold')}
                    title="Negrita"
                  >B</button>
                  <button
                    className={`canvas-editor__fmt-btn canvas-editor__fmt-btn--italic${textProps.fontStyle === 'italic' ? ' is-on' : ''}`}
                    onClick={() => applyProp('fontStyle', textProps.fontStyle === 'italic' ? 'normal' : 'italic')}
                    title="Cursiva"
                  >I</button>
                  <div className="canvas-editor__sep" />
                  <input
                    className="canvas-editor__color"
                    type="color"
                    value={textProps.fill.startsWith('#') ? textProps.fill : '#ffffff'}
                    onChange={(e) => applyProp('fill', e.target.value)}
                    title="Color de texto"
                  />
                </div>

                {/* Fila 2: Alineación + Capas (una sola línea) */}
                <div className="canvas-editor__align-layers-row">
                  {ALIGN_OPTIONS.map(([a, icon, label]) => (
                    <button
                      key={a}
                      className={`canvas-editor__align-btn${textProps.textAlign === a ? ' is-on' : ''}`}
                      onClick={() => applyProp('textAlign', a)}
                      title={label}
                    >{icon}</button>
                  ))}
                  <div className="canvas-editor__sep" />
                  <button className="canvas-editor__layer-btn" onClick={bringToFront} title="Frente"><ToFrontIcon /></button>
                  <button className="canvas-editor__layer-btn" onClick={bringForward} title="Subir"><ForwardIcon /></button>
                  <button className="canvas-editor__layer-btn" onClick={sendBackward} title="Bajar"><BackwardIcon /></button>
                  <button className="canvas-editor__layer-btn" onClick={sendToBack} title="Fondo"><ToBackIcon /></button>
                </div>

                {/* Contorno (stroke) */}
                <div className="canvas-editor__shadow-toggle-row">
                  <label className="canvas-editor__toggle">
                    <input type="checkbox" checked={strokeEnabled}
                      onChange={(e) => {
                        const on = e.target.checked
                        setStrokeEnabled(on)
                        const w = on ? (textProps.strokeWidth > 0 ? textProps.strokeWidth : 2) : 0
                        applyProp('strokeWidth', w)
                        if (on && !textProps.stroke) applyProp('stroke', '#000000')
                      }} />
                    <span>Contorno</span>
                  </label>
                  {strokeEnabled && (
                    <input
                      className="canvas-editor__color"
                      type="color"
                      value={textProps.stroke || '#000000'}
                      onChange={(e) => applyProp('stroke', e.target.value)}
                      title="Color de contorno"
                    />
                  )}
                </div>
                {strokeEnabled && (
                  <div className="canvas-editor__sliders">
                    <div className="canvas-editor__slider-row">
                      <span className="canvas-editor__slider-label">Grosor</span>
                      <input type="range" min={0.5} max={20} step={0.5} value={textProps.strokeWidth}
                        onChange={(e) => applyProp('strokeWidth', +e.target.value)} />
                      <NumInput value={textProps.strokeWidth} min={0.5} max={20} step={0.5} onChange={(n) => applyProp('strokeWidth', n)} />
                    </div>
                  </div>
                )}

                {/* Opacidad */}
                <div className="canvas-editor__sliders" style={{ marginTop: 6 }}>
                  <div className="canvas-editor__slider-row">
                    <span className="canvas-editor__slider-label">Opacidad</span>
                    <input type="range" min={0} max={1} step={0.05} value={opacity}
                      onChange={(e) => changeOpacity(+e.target.value)} />
                    <NumInput value={Math.round(opacity * 100)} min={0} max={100} step={1} onChange={(n) => changeOpacity(n / 100)} />
                  </div>
                </div>

                {/* Sombra inline */}
                <div className="canvas-editor__shadow-toggle-row">
                  <label className="canvas-editor__toggle">
                    <input type="checkbox" checked={shadow.enabled}
                      onChange={(e) => applyShadow({ ...shadow, enabled: e.target.checked })} />
                    <span>Sombra</span>
                  </label>
                  <input className="canvas-editor__color" type="color" value={toHexColor(shadow.color)}
                    disabled={!shadow.enabled}
                    onChange={(e) => applyShadow({ ...shadow, color: e.target.value })}
                    title="Color de sombra"
                  />
                </div>
                {shadow.enabled && (
                  <div className="canvas-editor__sliders">
                    <div className="canvas-editor__slider-row">
                      <span className="canvas-editor__slider-label">Difuminado</span>
                      <input type="range" min={0} max={30} value={shadow.blur}
                        onChange={(e) => applyShadow({ ...shadow, blur: +e.target.value })} />
                      <NumInput value={shadow.blur} min={0} max={30} step={1} onChange={(n) => applyShadow({ ...shadow, blur: n })} />
                    </div>
                    <div className="canvas-editor__slider-row">
                      <span className="canvas-editor__slider-label">Offset X</span>
                      <input type="range" min={-20} max={20} value={shadow.offsetX}
                        onChange={(e) => applyShadow({ ...shadow, offsetX: +e.target.value })} />
                      <NumInput value={shadow.offsetX} min={-20} max={20} step={1} onChange={(n) => applyShadow({ ...shadow, offsetX: n })} />
                    </div>
                    <div className="canvas-editor__slider-row">
                      <span className="canvas-editor__slider-label">Offset Y</span>
                      <input type="range" min={-20} max={20} value={shadow.offsetY}
                        onChange={(e) => applyShadow({ ...shadow, offsetY: +e.target.value })} />
                      <NumInput value={shadow.offsetY} min={-20} max={20} step={1} onChange={(n) => applyShadow({ ...shadow, offsetY: n })} />
                    </div>
                  </div>
                )}
              </div>

              <div className="canvas-editor__divider" />

              {/* ── ESPACIADO & CURVA ── */}
              <div className="canvas-editor__panel-block">
                <p className="canvas-editor__section-label">ESPACIADO & FORMA</p>
                <div className="canvas-editor__sliders">
                  <div className="canvas-editor__slider-row">
                    <span className="canvas-editor__slider-label">Espaciado</span>
                    <input type="range" min={-200} max={800} step={10} value={textProps.charSpacing}
                      onChange={(e) => applyProp('charSpacing', +e.target.value)} />
                    <NumInput value={textProps.charSpacing} min={-200} max={800} step={10} onChange={(n) => applyProp('charSpacing', n)} />
                  </div>
                  <div className="canvas-editor__slider-row">
                    <span className="canvas-editor__slider-label">Ancho</span>
                    <input type="range" min={0.3} max={3} step={0.05} value={textProps.scaleX}
                      onChange={(e) => applyProp('scaleX', +e.target.value)} />
                    <NumInput value={Math.round(textProps.scaleX * 100)} min={30} max={300} step={5} onChange={(n) => applyProp('scaleX', n / 100)} />
                  </div>
                  <div className="canvas-editor__slider-row">
                    <span className="canvas-editor__slider-label">Curva</span>
                    <input type="range" min={-600} max={600} step={10} value={curveRadius}
                      onChange={(e) => applyCurveLive(+e.target.value)} />
                    <NumInput value={curveRadius} min={-600} max={600} step={10} onChange={(n) => applyCurveLive(n)} />
                  </div>
                </div>
              </div>

              <div className="canvas-editor__divider" />

              {/* ── TIPO DE TEXTO + EDITABLE (solo admins) ── */}
              {!isGeneralMode && (
                <>
                  <div className="canvas-editor__panel-block">
                    <select
                      className="canvas-editor__font-select"
                      value={textProps.tipoTexto || ''}
                      onChange={(e) => applyProp('tipoTexto', e.target.value)}
                    >
                      <option value="">Tipo de texto</option>
                      {TIPOS.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                    <label className="canvas-editor__editable-toggle">
                      <input
                        type="checkbox"
                        checked={textProps.isEditable === false}
                        onChange={(e) => applyProp('isEditable', e.target.checked ? false : true)}
                      />
                      <span>{textProps.isEditable === false ? 'No editable' : 'Editable'}</span>
                    </label>
                  </div>
                  <div className="canvas-editor__divider" />
                </>
              )}
            </>
          )}

          {/* ════════════════════════════════════════
              PANEL MULTI-SELECCIÓN
          ════════════════════════════════════════ */}
          {isMultiSel && (
            <div className="canvas-editor__panel-block">
              <p className="canvas-editor__section-label">SELECCIÓN MÚLTIPLE</p>
              <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', margin: 0 }}>
                {selectedObj._objects?.length ?? '?'} elementos seleccionados
              </p>
              <div className="canvas-editor__slider-row">
                <span className="canvas-editor__slider-label">Opacidad</span>
                <input type="range" min={0} max={1} step={0.05} value={opacity}
                  onChange={(e) => changeOpacity(+e.target.value)} />
                <NumInput value={Math.round(opacity * 100)} min={0} max={100} step={1} onChange={(n) => changeOpacity(n / 100)} />
              </div>
              <div className="canvas-editor__layers-row">
                <button className="canvas-editor__layer-btn" onClick={bringToFront} title="Frente"><ToFrontIcon /></button>
                <button className="canvas-editor__layer-btn" onClick={bringForward} title="Subir"><ForwardIcon /></button>
                <button className="canvas-editor__layer-btn" onClick={sendBackward} title="Bajar"><BackwardIcon /></button>
                <button className="canvas-editor__layer-btn" onClick={sendToBack} title="Fondo"><ToBackIcon /></button>
              </div>
            </div>
          )}

          {/* ════════════════════════════════════════
              PANEL DE CANVAS (sin selección o fondo seleccionado)
          ════════════════════════════════════════ */}
          {isCanvas && !isGeneralMode && (
            <>
              <div className="canvas-editor__panel-block">
                <p className="canvas-editor__section-label">TAMAÑO DEL CANVAS</p>

                {/* Dimensiones actuales */}
                <div className="canvas-preset__current">
                  <span>{customW} × {customH} px</span>
                </div>

                {/* Presets */}
                <p className="canvas-editor__sub-label">PLANTILLAS</p>
                <div className="canvas-preset__grid">
                  {CANVAS_PRESETS.map(({ label, w, h, ratio }) => {
                    const active = customW === w && customH === h
                    return (
                      <button
                        key={label}
                        className={`canvas-preset__btn${active ? ' is-on' : ''}`}
                        onClick={() => resizeCanvas(w, h)}
                        title={`${w} × ${h} px`}
                      >
                        <RatioThumb ratio={ratio} active={active} />
                        <span className="canvas-preset__label">{label}</span>
                        <span className="canvas-preset__dims">{w}×{h}</span>
                      </button>
                    )
                  })}
                </div>

                {/* Medidas personalizadas */}
                <p className="canvas-editor__sub-label">PERSONALIZADO (px)</p>
                <div className="canvas-preset__custom-row">
                  <div className="canvas-preset__input-group">
                    <span className="canvas-preset__input-label">A</span>
                    <input
                      className="canvas-preset__input"
                      type="number" min={50} max={8000} step={1}
                      value={customW}
                      onChange={(e) => setCustomW(Math.max(50, +e.target.value))}
                    />
                  </div>
                  <span className="canvas-preset__x">×</span>
                  <div className="canvas-preset__input-group">
                    <span className="canvas-preset__input-label">H</span>
                    <input
                      className="canvas-preset__input"
                      type="number" min={50} max={8000} step={1}
                      value={customH}
                      onChange={(e) => setCustomH(Math.max(50, +e.target.value))}
                    />
                  </div>
                  <button
                    className="canvas-preset__apply-btn"
                    onClick={() => resizeCanvas(customW, customH)}
                    title="Aplicar tamaño"
                  >✓</button>
                </div>
              </div>
              <div className="canvas-editor__divider" />
            </>
          )}

          {/* ════════════════════════════════════════
              PANEL DE FIGURA (rect / ellipse / triangle)
          ════════════════════════════════════════ */}
          {isShape && (
            <>
              <div className="canvas-editor__panel-block">
                <p className="canvas-editor__section-label">FIGURA</p>

                {/* Relleno */}
                <div className="canvas-editor__shadow-toggle-row">
                  <span className="canvas-editor__slider-label">Relleno</span>
                  <input className="canvas-editor__color" type="color"
                    value={shapeProps.fill ?? '#c8a97e'}
                    onChange={(e) => applyShapeProp('fill', e.target.value)} />
                </div>

                {/* Contorno */}
                <div className="canvas-editor__shadow-toggle-row">
                  <label className="canvas-editor__toggle">
                    <input type="checkbox" checked={shapeStrokeEnabled}
                      onChange={(e) => {
                        const on = e.target.checked
                        setShapeStrokeEnabled(on)
                        const w = on ? (shapeProps.strokeWidth > 0 ? shapeProps.strokeWidth : 2) : 0
                        applyShapeProp('strokeWidth', w)
                        if (on && !shapeProps.stroke) applyShapeProp('stroke', '#000000')
                      }} />
                    <span>Contorno</span>
                  </label>
                  {shapeStrokeEnabled && (
                    <input className="canvas-editor__color" type="color"
                      value={shapeProps.stroke || '#000000'}
                      onChange={(e) => applyShapeProp('stroke', e.target.value)} />
                  )}
                </div>
                {shapeStrokeEnabled && (
                  <div className="canvas-editor__sliders">
                    <div className="canvas-editor__slider-row">
                      <span className="canvas-editor__slider-label">Grosor</span>
                      <input type="range" min={0.5} max={30} step={0.5} value={shapeProps.strokeWidth}
                        onChange={(e) => applyShapeProp('strokeWidth', +e.target.value)} />
                      <NumInput value={shapeProps.strokeWidth} min={0.5} max={30} step={0.5} onChange={(n) => applyShapeProp('strokeWidth', n)} />
                    </div>
                  </div>
                )}

                {/* Tamaño */}
                <p className="canvas-editor__sub-label" style={{ marginTop: 4 }}>TAMAÑO</p>
                <div className="canvas-editor__sliders">
                  <div className="canvas-editor__slider-row">
                    <span className="canvas-editor__slider-label">Ancho</span>
                    <input type="range" min={0.1} max={4} step={0.05} value={shapeProps.scaleX}
                      onChange={(e) => applyShapeProp('scaleX', +e.target.value)} />
                    <NumInput value={Math.round(shapeProps.scaleX * 100)} min={10} max={400} step={5} onChange={(n) => applyShapeProp('scaleX', n / 100)} />
                  </div>
                  <div className="canvas-editor__slider-row">
                    <span className="canvas-editor__slider-label">Alto</span>
                    <input type="range" min={0.1} max={4} step={0.05} value={shapeProps.scaleY}
                      onChange={(e) => applyShapeProp('scaleY', +e.target.value)} />
                    <NumInput value={Math.round(shapeProps.scaleY * 100)} min={10} max={400} step={5} onChange={(n) => applyShapeProp('scaleY', n / 100)} />
                  </div>
                  {/* Bordes redondeados — solo para rect */}
                  {selectedObj?.type === 'rect' && (
                    <div className="canvas-editor__slider-row">
                      <span className="canvas-editor__slider-label">Redondeo</span>
                      <input type="range" min={0} max={100} step={1} value={shapeProps.rx}
                        onChange={(e) => {
                          const v = +e.target.value
                          const obj = fabricRef.current?.getActiveObject()
                          if (obj) { obj.set({ rx: v, ry: v }); fabricRef.current.renderAll() }
                          setShapeProps(p => ({ ...p, rx: v }))
                        }} />
                      <NumInput value={shapeProps.rx} min={0} max={100} step={1} onChange={(n) => {
                        const obj = fabricRef.current?.getActiveObject()
                        if (obj) { obj.set({ rx: n, ry: n }); fabricRef.current.renderAll() }
                        setShapeProps(p => ({ ...p, rx: n }))
                      }} />
                    </div>
                  )}
                </div>

                {/* Opacidad */}
                <div className="canvas-editor__sliders" style={{ marginTop: 4 }}>
                  <div className="canvas-editor__slider-row">
                    <span className="canvas-editor__slider-label">Opacidad</span>
                    <input type="range" min={0} max={1} step={0.05} value={opacity}
                      onChange={(e) => changeOpacity(+e.target.value)} />
                    <NumInput value={Math.round(opacity * 100)} min={0} max={100} step={1} onChange={(n) => changeOpacity(n / 100)} />
                  </div>
                </div>

                {/* Sombra */}
                <div className="canvas-editor__shadow-toggle-row" style={{ marginTop: 4 }}>
                  <label className="canvas-editor__toggle">
                    <input type="checkbox" checked={shadow.enabled}
                      onChange={(e) => applyShapeShadow({ ...shadow, enabled: e.target.checked })} />
                    <span>Sombra</span>
                  </label>
                  <input className="canvas-editor__color" type="color" value={toHexColor(shadow.color)}
                    disabled={!shadow.enabled}
                    onChange={(e) => applyShapeShadow({ ...shadow, color: e.target.value })} />
                </div>
                {shadow.enabled && (
                  <div className="canvas-editor__sliders">
                    <div className="canvas-editor__slider-row">
                      <span className="canvas-editor__slider-label">Difuminado</span>
                      <input type="range" min={0} max={40} value={shadow.blur}
                        onChange={(e) => applyShapeShadow({ ...shadow, blur: +e.target.value })} />
                      <NumInput value={shadow.blur} min={0} max={40} step={1} onChange={(n) => applyShapeShadow({ ...shadow, blur: n })} />
                    </div>
                    <div className="canvas-editor__slider-row">
                      <span className="canvas-editor__slider-label">Offset X</span>
                      <input type="range" min={-20} max={20} value={shadow.offsetX}
                        onChange={(e) => applyShapeShadow({ ...shadow, offsetX: +e.target.value })} />
                      <NumInput value={shadow.offsetX} min={-20} max={20} step={1} onChange={(n) => applyShapeShadow({ ...shadow, offsetX: n })} />
                    </div>
                    <div className="canvas-editor__slider-row">
                      <span className="canvas-editor__slider-label">Offset Y</span>
                      <input type="range" min={-20} max={20} value={shadow.offsetY}
                        onChange={(e) => applyShapeShadow({ ...shadow, offsetY: +e.target.value })} />
                      <NumInput value={shadow.offsetY} min={-20} max={20} step={1} onChange={(n) => applyShapeShadow({ ...shadow, offsetY: n })} />
                    </div>
                  </div>
                )}

                {/* Capas */}
                <LayersBlock />
              </div>
              <div className="canvas-editor__divider" />
            </>
          )}

          {/* ════════════════════════════════════════
              PANEL DE IMAGEN (solo cuando es image)
          ════════════════════════════════════════ */}
          {isImage && (
            <>
              <div className="canvas-editor__panel-block">
                <p className="canvas-editor__section-label">IMAGEN</p>

                {/* Centrado */}
                <p className="canvas-editor__sub-label">CENTRAR EN CANVAS</p>
                <div className="canvas-editor__img-center-row">
                  <button className="canvas-editor__img-action-btn" onClick={centerH} title="Centrar horizontalmente">
                    <CenterHIcon /><span>Horiz.</span>
                  </button>
                  <button className="canvas-editor__img-action-btn" onClick={centerV} title="Centrar verticalmente">
                    <CenterVIcon /><span>Vert.</span>
                  </button>
                  <button className="canvas-editor__img-action-btn canvas-editor__img-action-btn--accent" onClick={centerBoth} title="Centrar en ambos ejes">
                    <CenterBothIcon /><span>Ambos</span>
                  </button>
                </div>

                {/* Voltear */}
                <p className="canvas-editor__sub-label">VOLTEAR</p>
                <div className="canvas-editor__flip-row">
                  <button
                    className={`canvas-editor__flip-btn${imgFlipX ? ' is-on' : ''}`}
                    onClick={flipH}
                    title="Voltear horizontal"
                  ><FlipHIcon /><span>Horizontal</span></button>
                  <button
                    className={`canvas-editor__flip-btn${imgFlipY ? ' is-on' : ''}`}
                    onClick={flipV}
                    title="Voltear vertical"
                  ><FlipVIcon /><span>Vertical</span></button>
                </div>

                {/* Capas */}
                <LayersBlock />

                {/* Escala */}
                <p className="canvas-editor__sub-label">ESCALA</p>
                <div className="canvas-editor__sliders">
                  <div className="canvas-editor__slider-row">
                    <span className="canvas-editor__slider-label">Tamaño</span>
                    <input type="range" min={0.05} max={4} step={0.02} value={imgScale}
                      onChange={(e) => changeImgScale(+e.target.value)} />
                    <NumInput value={Math.round(imgScale * 100)} min={1} max={500} step={1} onChange={(n) => changeImgScale(n / 100)} />
                  </div>
                </div>

                {/* Opacidad */}
                <p className="canvas-editor__sub-label">OPACIDAD</p>
                <div className="canvas-editor__sliders">
                  <div className="canvas-editor__slider-row">
                    <span className="canvas-editor__slider-label">Opacidad</span>
                    <input type="range" min={0} max={1} step={0.05} value={opacity}
                      onChange={(e) => changeOpacity(+e.target.value)} />
                    <NumInput value={Math.round(opacity * 100)} min={0} max={100} step={1} onChange={(n) => changeOpacity(n / 100)} />
                  </div>
                </div>
              </div>

              <div className="canvas-editor__divider" />
            </>
          )}

          </div>{/* fin panel-scroll */}

        </aside>

        {/* ── Logo flyout — aparece a la izquierda del panel ── */}
        {showLogoPicker && (
          <LogoFlyout
            elements={elements}
            onUpload={handleUploadElement}
            onSelect={addElement}
            onClose={() => setShowLogoPicker(false)}
          />
        )}
      </div>

      {/* ── Modal: Error de validación ── */}
      {validationError && (
        <div className="save-modal__overlay" onClick={() => setValidationError(null)}>
          <div className="save-modal validation-modal" onClick={(e) => e.stopPropagation()}>
            <div className="validation-modal__icon">⚠</div>
            <h2 className="validation-modal__title">Faltan tipos de texto</h2>
            <p className="validation-modal__body">{validationError}</p>
            <button className="validation-modal__ok" onClick={() => setValidationError(null)}>
              Aceptar
            </button>
          </div>
        </div>
      )}

      {/* ── Modal: Guardar en carpeta ── */}
      {showSaveModal && (
        <div className="save-modal__overlay" onClick={modalSaveStatus === 'saving' ? undefined : () => setShowSaveModal(false)}>
          <div className="save-modal" onClick={(e) => e.stopPropagation()}>
            <div className="save-modal__header">
              <h2 className="save-modal__title">
                {adminEditPlantilla ? 'Actualizar diseño' : '¿Dónde guardar el diseño?'}
              </h2>
              {modalSaveStatus !== 'saving' && (
                <button className="save-modal__close" onClick={() => setShowSaveModal(false)}>✕</button>
              )}
            </div>

            {modalSaveStatus === 'idle' && (
              <>
                <div className="save-modal__name-group">
                  <label className="save-modal__name-label">Nombre del diseño</label>
                  <input
                    className="save-modal__name-input"
                    type="text"
                    placeholder="Elige un nombre..."
                    value={designName}
                    onChange={(e) => setDesignName(e.target.value)}
                    maxLength={80}
                    autoFocus
                  />
                </div>
                {adminEditPlantilla ? (
                  <div className="save-modal__update-row">
                    <button className="save-modal__option save-modal__option--update" onClick={() => handlePublish()}>
                      <span className="save-modal__option-icon">💾</span>
                      <span className="save-modal__option-label">Guardar cambios</span>
                    </button>
                  </div>
                ) : (
                  <>
                    <p className="save-modal__sub">Elige la categoría donde aparecerá tu diseño.</p>
                    <div className="save-modal__grid">
                      {[
                        { categoria: 'flyer',  label: 'Flyers',  icon: '🖼' },
                        { categoria: 'evento', label: 'Eventos', icon: '🎟' },
                      ].map(({ categoria, label, icon }) => (
                        <button
                          key={categoria}
                          className="save-modal__option"
                          onClick={() => handlePublish(categoria)}
                        >
                          <span className="save-modal__option-icon">{icon}</span>
                          <span className="save-modal__option-label">{label}</span>
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </>
            )}

            {modalSaveStatus === 'saving' && (
              <p className="save-modal__status">Guardando diseño...</p>
            )}

            {modalSaveStatus === 'done' && (
              <p className="save-modal__status save-modal__status--done">Guardado correctamente</p>
            )}

            {modalSaveStatus === 'error' && (
              <>
                <p className="save-modal__status save-modal__status--error">{saveError}</p>
                <button className="save-modal__retry" onClick={() => setModalSaveStatus('idle')}>Reintentar</button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default CanvasEditor