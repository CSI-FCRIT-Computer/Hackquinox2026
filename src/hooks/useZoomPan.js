import { useCallback, useEffect, useRef, useState } from 'react'

// Camera for an image-space stage: screen = (x, y) + k * imagePx.
// Minimum zoom = "contain" fit of the whole image; page scroll is never hijacked (wheel zoom needs Ctrl/⌘ or a
// trackpad pinch). Optional `home` rect (image px) is the resting view: it is fitted ("contained") on load and
// on reset, so the subject fills the frame while the rest of the image stays reachable by zooming out or panning.

const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const clampNum = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

function homeScale(w, h, iw, ih, home) {
  const fit = Math.min(w / iw, h / ih)
  if (!home) return fit
  return Math.max(fit, Math.min(w / home.w, h / home.h))
}

export function useZoomPan(viewportRef, { width: iw, height: ih, maxZoom = 5, reducedMotion = false, home = null }) {
  const [cam, setCamState] = useState({ k: 0, x: 0, y: 0 })
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [hint, setHint] = useState(false)
  const camRef = useRef(cam)
  const sizeRef = useRef(size)
  const fitRef = useRef(0)
  const pointers = useRef(new Map())
  const pinchRef = useRef(null)
  const animRef = useRef(0)
  const hintTimer = useRef(0)

  const clampCam = useCallback(
    (c) => {
      const { w, h } = sizeRef.current
      const fit = fitRef.current
      const k = clampNum(c.k, fit, fit * maxZoom)
      const sw = iw * k
      const sh = ih * k
      const x = sw <= w ? (w - sw) / 2 : clampNum(c.x, w - sw, 0)
      const y = sh <= h ? (h - sh) / 2 : clampNum(c.y, h - sh, 0)
      return { k, x, y }
    },
    [iw, ih, maxZoom]
  )

  const setCam = useCallback(
    (next) => {
      const c = clampCam(typeof next === 'function' ? next(camRef.current) : next)
      camRef.current = c
      setCamState(c)
    },
    [clampCam]
  )

  const stopAnim = () => cancelAnimationFrame(animRef.current)

  // Resting view: the `home` rect contained and centred (or the whole image when no home is given).
  const homeCam = (w, h) => {
    const k = homeScale(w, h, iw, ih, home)
    const cx = home ? home.x + home.w / 2 : iw / 2
    const cy = home ? home.y + home.h / 2 : ih / 2
    return { k, x: w / 2 - cx * k, y: h / 2 - cy * k }
  }

  // Track viewport size and keep the camera valid / initialised.
  useEffect(() => {
    const el = viewportRef.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => {
      const { width: w, height: h } = entry.contentRect
      if (!w || !h) return
      const prevFit = fitRef.current
      sizeRef.current = { w, h }
      fitRef.current = Math.min(w / iw, h / ih)
      setSize({ w, h })
      if (!prevFit) {
        setCam(homeCam(w, h))
      } else {
        // preserve relative zoom across resizes
        setCam((c) => ({ ...c, k: (c.k / prevFit) * fitRef.current }))
      }
    })
    ro.observe(el)
    return () => ro.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewportRef, iw, ih, setCam])

  const zoomAt = useCallback(
    (factor, px, py) => {
      setCam((c) => {
        const fit = fitRef.current
        const k = clampNum(c.k * factor, fit, fit * maxZoom)
        const r = k / c.k
        return { k, x: px - (px - c.x) * r, y: py - (py - c.y) * r }
      })
    },
    [setCam, maxZoom]
  )

  const animateTo = useCallback(
    (target, duration = 900) => {
      stopAnim()
      const to = clampCam(target)
      if (reducedMotion || duration <= 0) {
        setCam(to)
        return
      }
      const from = camRef.current
      const start = performance.now()
      const step = (now) => {
        const t = Math.min(1, (now - start) / duration)
        const e = easeInOutCubic(t)
        setCam({
          k: from.k + (to.k - from.k) * e,
          x: from.x + (to.x - from.x) * e,
          y: from.y + (to.y - from.y) * e,
        })
        if (t < 1) animRef.current = requestAnimationFrame(step)
      }
      animRef.current = requestAnimationFrame(step)
    },
    [clampCam, setCam, reducedMotion]
  )

  const flyTo = useCallback(
    (ix, iy, zoom = 2.4) => {
      const { w, h } = sizeRef.current
      const k = fitRef.current * zoom
      animateTo({ k, x: w / 2 - ix * k, y: h / 2 - iy * k })
    },
    [animateTo]
  )

  const reset = useCallback(
    () => animateTo(homeCam(sizeRef.current.w, sizeRef.current.h), 700),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [animateTo]
  )
  const zoomBy = useCallback(
    (factor) => {
      const { w, h } = sizeRef.current
      const c = camRef.current
      const fit = fitRef.current
      const k = clampNum(c.k * factor, fit, fit * maxZoom)
      const r = k / c.k
      animateTo({ k, x: w / 2 - (w / 2 - c.x) * r, y: h / 2 - (h / 2 - c.y) * r }, 350)
    },
    [animateTo, maxZoom]
  )

  // Wheel: zoom only with Ctrl/⌘ (also how trackpad pinch arrives); otherwise let the page scroll and hint.
  useEffect(() => {
    const el = viewportRef.current
    if (!el) return
    const onWheel = (e) => {
      if (!(e.ctrlKey || e.metaKey)) {
        setHint(true)
        clearTimeout(hintTimer.current)
        hintTimer.current = setTimeout(() => setHint(false), 1400)
        return
      }
      e.preventDefault()
      stopAnim()
      const rect = el.getBoundingClientRect()
      zoomAt(Math.exp(-e.deltaY * 0.0025), e.clientX - rect.left, e.clientY - rect.top)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      el.removeEventListener('wheel', onWheel)
      clearTimeout(hintTimer.current)
    }
  }, [viewportRef, zoomAt])

  useEffect(() => () => stopAnim(), [])

  const local = (e) => {
    const rect = viewportRef.current.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }

  const onPointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    stopAnim()
    pointers.current.set(e.pointerId, local(e))
    e.currentTarget.setPointerCapture?.(e.pointerId)
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      pinchRef.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } }
    }
  }

  const onPointerMove = (e) => {
    const prev = pointers.current.get(e.pointerId)
    if (!prev) return
    const p = local(e)
    pointers.current.set(e.pointerId, p)
    if (pointers.current.size === 1) {
      const dx = p.x - prev.x
      const dy = p.y - prev.y
      setCam((c) => ({ ...c, x: c.x + dx, y: c.y + dy }))
    } else if (pointers.current.size === 2 && pinchRef.current) {
      const [a, b] = [...pointers.current.values()]
      const dist = Math.hypot(a.x - b.x, a.y - b.y)
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
      const { dist: d0, mid: m0 } = pinchRef.current
      setCam((c) => {
        const fit = fitRef.current
        const k = clampNum(c.k * (dist / d0), fit, fit * maxZoom)
        const r = k / c.k
        return { k, x: mid.x - (m0.x - c.x) * r, y: mid.y - (m0.y - c.y) * r }
      })
      pinchRef.current = { dist, mid }
    }
  }

  const onPointerUp = (e) => {
    pointers.current.delete(e.pointerId)
    if (pointers.current.size < 2) pinchRef.current = null
  }

  const onKeyDown = (e) => {
    const step = 80
    const map = {
      '+': () => zoomBy(1.4),
      '=': () => zoomBy(1.4),
      '-': () => zoomBy(1 / 1.4),
      _: () => zoomBy(1 / 1.4),
      0: () => reset(),
      ArrowLeft: () => setCam((c) => ({ ...c, x: c.x + step })),
      ArrowRight: () => setCam((c) => ({ ...c, x: c.x - step })),
      ArrowUp: () => setCam((c) => ({ ...c, y: c.y + step })),
      ArrowDown: () => setCam((c) => ({ ...c, y: c.y - step })),
    }
    const fn = map[e.key]
    if (!fn) return
    e.preventDefault()
    fn()
  }

  const fit = size.w ? Math.min(size.w / iw, size.h / ih) : 0
  const homeK = size.w ? homeScale(size.w, size.h, iw, ih, home) : 0
  return {
    cam,
    size,
    fit,
    ready: cam.k > 0,
    // "zoomed" and the readout are measured from the resting (home) view, not the whole-image fit
    zoomed: homeK > 0 && cam.k > homeK * 1.02,
    zoomRatio: homeK ? cam.k / homeK : 1,
    hint,
    flyTo,
    reset,
    zoomIn: () => zoomBy(1.5),
    zoomOut: () => zoomBy(1 / 1.5),
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: onPointerUp,
      onKeyDown,
    },
  }
}
