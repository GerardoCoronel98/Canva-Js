import { useEffect, useState } from 'react'
import { getSignedUrl } from '../services/api'

export function usePreviewUrl(fileKey) {
  const [url, setUrl] = useState(null)

  useEffect(() => {
    if (!fileKey) return
    let cancelled = false

    getSignedUrl(fileKey).then((signedUrl) => {
      if (!cancelled) setUrl(signedUrl)
    })

    return () => {
      cancelled = true
    }
  }, [fileKey])

  return url
}
