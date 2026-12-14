import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Plus, Minus, Maximize2 } from 'lucide-react'
import { useZoomPan } from '../../hooks/useZoomPan'
import { MAP_IMAGE, ROUTE_PATH, routeRatio } from './leonidaRoute'

const { width: IW, height: IH } = MAP_IMAGE

export default function LeonidaMap({ regions, selectedId, onSelect }) {
  const reduce = useReducedMotion()
  const viewportRef = useRef(null)
  const zp = useZoomPan(viewportRef, {
    width: IW,
    height: IH,
    maxZoom: 5,
    reducedMotion: Boolean(reduce),
    home: MAP_IMAGE.home,
  })
  const { cam, ready } = zp
  const [dpr] = useState(() => (typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1))
  const firstSelect = useRef(true)

  // Full-resolution source only once the low-res image would be visibly upscaled.
  const useHigh = ready && IW * cam.k * dpr > MAP_IMAGE.low.width * 1.15

  // Camera flight to the selected stop (skipped on first render so the whole state is visible).
  const selected = regions.find((r) => r.id === selectedId)
  const { flyTo } = zp
  useEffect(() => {
    if (!ready || !selected) return
    if (firstSelect.current) {
      firstSelect.current = false
      return
    }
    flyTo(selected.mapCoords.x, selected.mapCoords.y, 2.6)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, ready])

  const src = useHigh ? MAP_IMAGE.high : MAP_IMAGE.low
  const progress = Math.max(routeRatio(selectedId) * 100, 1.5)
  const strokePx = (px) => (cam.k ? px / cam.k : px)

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ backgroundColor: MAP_IMAGE.ocean }}>
      {/* Blurred placeholder while the image decodes */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-center bg-contain bg-no-repeat blur-xl scale-105 opacity-60"
        style={{ backgroundImage: `url(${MAP_IMAGE.low.jpg})` }}
      />

      <div
        ref={viewportRef}
        tabIndex={0}
        role="application"
        aria-roledescription="interactive map"
        aria-label="Map of Leonida. Drag to pan, Ctrl plus scroll or pinch to zoom, plus and minus keys to zoom, arrow keys to pan, 0 to reset."
        className={`absolute inset-0 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-coral ${
          zp.zoomed ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
        }`}
        style={{ touchAction: zp.zoomed ? 'none' : 'pan-y' }}
        {...zp.handlers}
      >
        {/* Stage in image space */}
        <div
          className="absolute left-0 top-0 origin-top-left will-change-transform"
          style={{
            width: IW,
            height: IH,
            transform: `translate3d(${cam.x}px, ${cam.y}px, 0) scale(${cam.k || 0.0001})`,
            opacity: ready ? 1 : 0,
            transition: 'opacity 400ms ease',
          }}
        >
          <picture>
            <source type="image/avif" srcSet={src.avif} />
            <img
              src={src.webp}
              alt=""
              draggable={false}
              decoding="async"
              width={IW}
              height={IH}
              className="block h-full w-full select-none pointer-events-none"
            />
          </picture>

          <svg viewBox={`0 0 ${IW} ${IH}`} className="absolute inset-0 h-full w-full pointer-events-none" aria-hidden="true">
            <defs>
              <linearGradient id="routeGold" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F7B98E" />
                <stop offset="55%" stopColor="#F08A6C" />
                <stop offset="100%" stopColor="#C25A9C" />
              </linearGradient>
            </defs>
            <path d={ROUTE_PATH} fill="none" stroke="#0B0E14" strokeOpacity="0.45" strokeWidth={strokePx(9)} strokeLinecap="round" strokeLinejoin="round" />
            <path
              d={ROUTE_PATH}
              fill="none"
              stroke="#EFE4D0"
              strokeOpacity="0.9"
              strokeWidth={strokePx(2.5)}
              strokeDasharray={`${strokePx(6)} ${strokePx(7)}`}
              strokeLinecap="round"
            />
            <motion.path
              d={ROUTE_PATH}
              pathLength="100"
              fill="none"
              stroke="url(#routeGold)"
              strokeWidth={strokePx(5)}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={false}
              animate={{ strokeDasharray: `${progress} 100` }}
              transition={{ duration: reduce ? 0 : 1, ease: [0.22, 1, 0.36, 1] }}
            />
          </svg>
        </div>

        {/* Pins (HTML, screen-space so they stay crisp and accessible at any zoom) */}
        {ready &&
          regions.map((region, idx) => {
            const isSelected = region.id === selectedId
            const left = cam.x + region.mapCoords.x * cam.k
            const top = cam.y + region.mapCoords.y * cam.k
            return (
              <button
                key={region.id}
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => onSelect(region.id)}
                aria-label={`${region.regionName} — ${region.roundLabel}: ${region.title}`}
                aria-pressed={isSelected}
                className="group absolute z-10 -translate-x-1/2 -translate-y-full cursor-pointer focus:outline-none"
                style={{ left, top }}
              >
                {/* Tooltip / label */}
                <span
                  className={`absolute bottom-full left-1/2 -translate-x-1/2 mb-2 whitespace-nowrap px-3 py-1.5 bg-ink text-champagne shadow-lg transition-all duration-300 ${
                    isSelected
                      ? 'opacity-100 translate-y-0'
                      : 'opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0'
                  }`}
                >
                  <span className="block font-display uppercase tracking-wide text-sm leading-none">{region.regionName}</span>
                  <span className="block mt-1 text-[10px] uppercase tracking-[0.16em] text-sand/80">{region.roundLabel}</span>
                </span>

                {/* Marker */}
                <span className="relative flex flex-col items-center">
                  {isSelected && !reduce && (
                    <span
                      aria-hidden="true"
                      className="absolute top-0 h-9 w-9 rounded-full animate-ping opacity-40"
                      style={{ backgroundColor: region.accent }}
                    />
                  )}
                  <span
                    className={`relative flex items-center justify-center rounded-full border-2 font-display text-sm transition-all duration-300 group-focus-visible:ring-2 group-focus-visible:ring-champagne ${
                      isSelected ? 'h-9 w-9 bg-ink text-champagne' : 'h-7 w-7 bg-ink/85 text-champagne/80 group-hover:scale-110'
                    }`}
                    style={{ borderColor: region.accent }}
                  >
                    {idx + 1}
                  </span>
                  <span aria-hidden="true" className="h-3 w-0.5 bg-ink" />
                  <span aria-hidden="true" className="h-1.5 w-3 rounded-full bg-ink/50 blur-[1px]" />
                </span>
              </button>
            )
          })}

        {/* Ctrl+scroll hint */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 flex items-center justify-center bg-ink/35 transition-opacity duration-300 ${
            zp.hint ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <span className="px-4 py-2 bg-ink/85 label-caps text-champagne">Hold Ctrl / ⌘ and scroll to zoom</span>
        </div>
      </div>

      {/* Controls */}
      <div className="absolute right-3 bottom-3 z-20 flex flex-col bg-ink/90 text-champagne divide-y divide-sand/15 shadow-xl">
        <button type="button" onClick={zp.zoomIn} aria-label="Zoom in" className="p-2.5 hover:bg-dusk cursor-pointer">
          <Plus className="h-4 w-4" />
        </button>
        <button type="button" onClick={zp.zoomOut} aria-label="Zoom out" className="p-2.5 hover:bg-dusk cursor-pointer">
          <Minus className="h-4 w-4" />
        </button>
        <button type="button" onClick={zp.reset} aria-label="Show the whole map" className="p-2.5 hover:bg-dusk cursor-pointer">
          <Maximize2 className="h-4 w-4" />
        </button>
      </div>

      {/* Zoom readout */}
      <div aria-hidden="true" className="absolute left-3 bottom-3 z-20 px-2.5 py-1 bg-ink/80 text-[10px] tabular-nums uppercase tracking-[0.16em] text-sand">
        {zp.zoomRatio.toFixed(1)}×
      </div>
    </div>
  )
}
