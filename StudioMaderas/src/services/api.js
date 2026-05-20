const BASE = '/api'

// ── Auth ─────────────────────────────────────────────────────────────────────

export async function login(correo, contrasena) {
  const res = await fetch(`${BASE}/login`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ correo, contrasena }),
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || 'Error al iniciar sesión')
  }
  return res.json()
}

export async function logout() {
  await fetch(`${BASE}/logout`, {
    method: 'POST',
    credentials: 'include',
  })
}

// ── Content ──────────────────────────────────────────────────────────────────

export async function listFiles(folder) {
  const res = await fetch(`${BASE}/content/${encodeURIComponent(folder)}`, {
    credentials: 'include',
  })
  if (res.status === 403) throw new Error('No autorizado')
  if (!res.ok) throw new Error('Error al obtener archivos')
  return res.json()
}

// Encode each path segment but preserve slashes so Express wildcard captures correctly
const encodeKey = (key) => key.split('/').map(encodeURIComponent).join('/')

export function downloadFile(key) {
  window.open(`${BASE}/content/download/${encodeKey(key)}`, '_blank')
}

export async function getSignedUrl(key) {
  const res = await fetch(`${BASE}/content/url/${encodeKey(key)}`, {
    credentials: 'include',
  })
  if (!res.ok) return null
  const data = await res.json()
  return data.url || null
}

export async function getFileMetadata(key) {
  const res = await fetch(`${BASE}/content/metadata/${encodeKey(key)}`, {
    credentials: 'include',
  })
  if (!res.ok) return null
  return res.json()
}

export async function updateMetadata(key, metadata) {
  const res = await fetch(`${BASE}/content/metadata/${encodeKey(key)}`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(metadata),
  })
  if (!res.ok) throw new Error('Error actualizando metadatos')
  return res.json()
}

export async function uploadFile(folder, file, metadata = {}) {
  const formData = new FormData()
  formData.append('file', file)
  if (metadata.categoria) formData.append('categoria', metadata.categoria)
  if (metadata.autor) formData.append('autor', metadata.autor)
  if (metadata.descripcion) formData.append('descripcion', metadata.descripcion)

  const res = await fetch(`${BASE}/content/upload/${encodeURIComponent(folder)}`, {
    method: 'POST',
    credentials: 'include',
    body: formData,
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error || 'Error al subir archivo')
  }
  return res.json()
}

export async function uploadLabFile(folder, file, nombre) {
  const formData = new FormData()
  formData.append('file', file)
  if (nombre) formData.append('nombre', nombre)
  const res = await fetch(`${BASE}/lab/upload/${encodeURIComponent(folder)}`, {
    method: 'POST',
    credentials: 'include',
    body: formData,
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error || 'Error al subir archivo')
  }
  return res.json()
}

// ── Plantillas ────────────────────────────────────────────────────────────────

export async function createPlantilla({ titulo, categoria, fileKey, canvasjson, canvasWidth, canvasHeight }) {
  const res = await fetch(`${BASE}/plantillas`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ titulo, categoria, fileKey, canvasjson, canvasWidth, canvasHeight }),
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error || 'Error al publicar diseño')
  }
  return res.json()
}

export async function getPlantillas(categoria) {
  const url = categoria
    ? `${BASE}/plantillas?categoria=${encodeURIComponent(categoria)}`
    : `${BASE}/plantillas`
  const res = await fetch(url, { credentials: 'include' })
  if (!res.ok) throw new Error('Error al obtener plantillas')
  return res.json()
}

export async function getMisDisenos() {
  const res = await fetch(`${BASE}/plantillas/mias`, { credentials: 'include' })
  if (!res.ok) throw new Error('Error al obtener diseños')
  return res.json()
}

export async function updatePlantilla(id, { titulo, categoria, canvasjson, canvasWidth, canvasHeight }) {
  const res = await fetch(`${BASE}/plantillas/${id}`, {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ titulo, categoria, canvasjson, canvasWidth, canvasHeight }),
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error || 'Error al actualizar diseño')
  }
  return res.json()
}

export async function deletePlantillas(ids) {
  const res = await fetch(`${BASE}/plantillas`, {
    method: 'DELETE',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ids }),
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error || 'Error al eliminar')
  }
  return res.json()
}
