import { useEffect, useRef, useState } from 'react'
import { Camera, UserRound } from 'lucide-react'
import { isNative } from '../../../mobile/platform.js'
import { capturePhoto } from '../../../mobile/native/camera.js'

const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
const maxBytes = 2 * 1024 * 1024

export default function ProfilePhotoEditor({ currentUrl, initials, disabled, pending, onUpload, onError, desktop = false, removable = false }) {
  const [file, setFile] = useState(null)
  const [capturing, setCapturing] = useState(false)
  const capturePending = useRef(false)
  const active = useRef(true)
  useEffect(() => { active.current = true; return () => { active.current = false } }, [])
  const [ready, setReady] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [horizontal, setHorizontal] = useState(50)
  const [vertical, setVertical] = useState(50)
  const imageRef = useRef(null)
  const canvasRef = useRef(null)

  useEffect(() => {
    if (!file) return undefined
    let active = true
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => { if (active) { imageRef.current = image; setReady(true) } }
    image.onerror = () => { if (active) onError('This image could not be opened. Choose another photo.') }
    image.src = url
    return () => { active = false; imageRef.current = null; URL.revokeObjectURL(url) }
  }, [file, onError])

  useEffect(() => {
    if (!ready || !imageRef.current || !canvasRef.current) return
    const image = imageRef.current
    const canvas = canvasRef.current
    const context = canvas.getContext('2d')
    if (!context) return
    const side = Math.min(image.naturalWidth, image.naturalHeight) / zoom
    const sourceX = (image.naturalWidth - side) * horizontal / 100
    const sourceY = (image.naturalHeight - side) * vertical / 100
    context.clearRect(0, 0, 512, 512)
    context.imageSmoothingQuality = 'high'
    context.drawImage(image, sourceX, sourceY, side, side, 0, 0, 512, 512)
  }, [ready, zoom, horizontal, vertical])

  function choose(event) {
    const selected = event.target.files?.[0]
    event.target.value = ''
    selectFile(selected)
  }

  function selectFile(selected) {
    if (!selected) return
    if (!allowedTypes.includes(selected.type) || selected.size > maxBytes) {
      onError('Choose a JPG, PNG or WebP image smaller than 2 MB.')
      return
    }
    onError('')
    setReady(false)
    setZoom(1)
    setHorizontal(50)
    setVertical(50)
    setFile(selected)
  }

  async function capture(gallery) {
    if (capturePending.current || disabled) return
    capturePending.current = true
    setCapturing(true)
    onError('')
    try {
      const selected = await capturePhoto({ gallery })
      if (active.current) selectFile(selected)
    } catch (cause) {
      if (active.current && cause?.name !== 'AbortError' && !/cancel/i.test(cause?.message || '')) onError(cause?.message || 'Unable to open the camera or photo library.')
    } finally {
      capturePending.current = false
      if (active.current) setCapturing(false)
    }
  }

  async function save() {
    if (!canvasRef.current || !ready) return
    const blob = await new Promise(resolve => canvasRef.current.toBlob(resolve, 'image/webp', 0.85))
    if (!blob) { onError('We could not prepare the picture. Try another image.'); return }
    await onUpload(new File([blob], 'profile-photo.webp', { type: 'image/webp' }))
  }

  return <div className="mt-5 space-y-5">
    <div className="flex flex-wrap items-center gap-5">
      <div className="workspace-tile grid size-36 shrink-0 place-items-center overflow-hidden rounded-full text-3xl font-semibold text-heading">
        {file && ready ? <canvas ref={canvasRef} width="512" height="512" className="size-full" role="img" aria-label="Cropped profile picture preview" />
          : currentUrl ? <img src={currentUrl} alt="Current profile" className="size-full object-cover" />
            : initials || <UserRound className="size-10" aria-hidden="true" />}
        {file && !ready && <canvas ref={canvasRef} width="512" height="512" className="hidden" aria-hidden="true" />}
      </div>
      <div className="space-y-3">
        <p className="text-sm text-body">JPG, PNG or WebP, up to 2 MB. Adjust the crop before saving.</p>
        {isNative ? <div className="flex flex-wrap gap-2">
          <button type="button" disabled={disabled || capturing} onClick={() => void capture(false)} className="workspace-button-secondary min-h-11 rounded-xl border px-4 py-2 text-sm">Take photo</button>
          <button type="button" disabled={disabled || capturing} onClick={() => void capture(true)} className="workspace-button-secondary min-h-11 rounded-xl border px-4 py-2 text-sm">Choose photo</button>
        </div> : <label className="workspace-button-secondary inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold text-heading focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-(--color-heading)">
          <Camera className="size-4" aria-hidden="true" />{desktop ? 'Upload photo' : currentUrl ? 'Replace picture' : 'Choose picture'}
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={choose} disabled={disabled}
            className="sr-only" aria-label="Choose a profile picture" />
        </label>}
      </div>
    </div>
    {file && ready && <div className="grid gap-4 sm:grid-cols-3">
      <Slider label="Zoom" value={zoom} min="1" max="3" step="0.05" onChange={setZoom} />
      <Slider label="Move horizontally" value={horizontal} min="0" max="100" step="1" onChange={setHorizontal} />
      <Slider label="Move vertically" value={vertical} min="0" max="100" step="1" onChange={setVertical} />
    </div>}
    <div className="flex flex-wrap items-center gap-3">
      {file && <button type="button" onClick={save} disabled={disabled || capturing || !ready}
        className="workspace-button-primary inline-flex min-h-11 items-center rounded-xl border px-4 py-2 text-sm font-semibold disabled:opacity-50">
        {pending ? 'Saving picture…' : 'Save picture'}
      </button>}
      {currentUrl && !desktop && !removable && <p className="text-xs text-body">Picture removal is not available yet.</p>}
    </div>
  </div>
}

function Slider({ label, value, min, max, step, onChange }) {
  return <label className="grid gap-2 text-xs font-medium text-heading">{label}
    <input type="range" min={min} max={max} step={step} value={value} onChange={event => onChange(Number(event.target.value))}
      className="w-full accent-(--color-heading)" />
  </label>
}
