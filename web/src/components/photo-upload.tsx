'use client'

import { useState, useRef } from 'react'
import { Camera, X, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

interface PhotoUploadProps {
  operatorId: string
  itemId: string
  currentUrl?: string | null
  onUpload: (url: string, path: string) => void
  onRemove: () => void
}

async function resizeImage(file: File, maxSize: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      let { width, height } = img
      if (width > maxSize || height > maxSize) {
        if (width > height) {
          height = (height / width) * maxSize
          width = maxSize
        } else {
          width = (width / height) * maxSize
          height = maxSize
        }
      }

      if (typeof OffscreenCanvas !== 'undefined') {
        const canvas = new OffscreenCanvas(width, height)
        const ctx = canvas.getContext('2d')
        if (!ctx) return reject(new Error('No canvas context'))
        ctx.drawImage(img, 0, 0, width, height)
        canvas.convertToBlob({ type: 'image/jpeg', quality: 0.8 }).then(resolve).catch(reject)
      } else {
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) return reject(new Error('No canvas context'))
        ctx.drawImage(img, 0, 0, width, height)
        canvas.toBlob(
          (blob) => (blob ? resolve(blob) : reject(new Error('Failed to create blob'))),
          'image/jpeg',
          0.8
        )
      }
    }
    img.onerror = () => reject(new Error('Failed to load image'))
    img.src = URL.createObjectURL(file)
  })
}

export function PhotoUpload({ operatorId, itemId, currentUrl, onUpload, onRemove }: PhotoUploadProps) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [preview, setPreview] = useState<string | null>(currentUrl || null)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setError('')
    setUploading(true)

    try {
      if (!file.type.startsWith('image/')) {
        throw new Error('Please select an image file')
      }

      let blob: Blob
      if (file.size > 2 * 1024 * 1024) {
        // Try to resize
        try {
          blob = await resizeImage(file, 1500)
        } catch {
          throw new Error('This photo is too large. Try a smaller photo or open this page in Chrome.')
        }
      } else {
        blob = await resizeImage(file, 1500)
      }

      const supabase = createClient()
      const path = `${operatorId}/${itemId}.jpg`

      const { error: uploadError } = await supabase.storage
        .from('menu-photos')
        .upload(path, blob, {
          contentType: 'image/jpeg',
          upsert: true,
        })

      if (uploadError) throw uploadError

      const { data: urlData } = supabase.storage
        .from('menu-photos')
        .getPublicUrl(path)

      const publicUrl = urlData.publicUrl + '?t=' + Date.now()
      setPreview(publicUrl)
      onUpload(publicUrl, path)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const handleRemove = async () => {
    setPreview(null)
    onRemove()
  }

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-stone-500">Photo</label>

      {preview ? (
        <div className="relative inline-block">
          <img
            src={preview}
            alt="Menu item"
            className="h-32 w-32 rounded-xl object-cover border border-stone-200"
          />
          <button
            type="button"
            onClick={handleRemove}
            className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-stone-900 text-white hover:bg-red-600 transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="flex h-32 w-32 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-stone-200 bg-stone-50 text-stone-400 transition-colors hover:border-gold-300 hover:bg-gold-50 hover:text-gold-600 disabled:opacity-50"
        >
          {uploading ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : (
            <>
              <Camera className="h-6 w-6" />
              <span className="text-xs">Add photo</span>
            </>
          )}
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFile}
        className="hidden"
      />

      {error && <p className="text-sm text-red-500">{error}</p>}
    </div>
  )
}
