// Geometry for the cinematic intro: the lettering plane, where the hero key art sits behind it, and the camera
// rig that flies through the type and lands exactly on the hero's own framing of that key art.
//
// All coordinates are in "art units": pixels of the logo crop of the supplied artwork
// (art-source/gta-vi-logo-artwork.jpg, cropped by scripts/vice-intro-layers.py). The lettering layer is an
// upscaled copy of that crop and is always drawn at width × height art units.

export const VICE_ART = {
  width: 651,
  height: 581,
  typeSrc: '/intro/vice-type.webp', // black letter structure + outline, transparent letter windows
}

// The camera's way through the type: the widest opening of the lettering, inside the V of VI.
export const CROSSING = { x: 372, y: 358 }

// The lettering's box inside the crop (the crop carries 64 units of margin around the logo).
const LOGO = { x: 64, y: 64, w: 523, h: 453 }

// Lucia and Jason (Lucia's gun to Jason's elbow, heads to thighs) in the hero key art, as fractions of the image.
const GROUP = { x: 0.24, y: 0.07, w: 0.47, h: 0.72 }

// Where the hero <img> actually shows its picture on screen (object-fit: cover, object-position and any
// transform included): { left, top, width, height } in css px. Shared by the intro and the gunshot transition.
export function imageContentRect(el) {
  const r = el.getBoundingClientRect()
  const nw = el.naturalWidth || 2000
  const nh = el.naturalHeight || 1125
  const sc = Math.max(r.width / nw, r.height / nh)
  const width = nw * sc
  const height = nh * sc
  const pos = getComputedStyle(el).objectPosition.split(' ')
  const frac = (v) => (v?.endsWith('%') ? parseFloat(v) / 100 : 0.5)
  return { left: r.left + (r.width - width) * frac(pos[0]), top: r.top + (r.height - height) * frac(pos[1]), width, height }
}

// Where the key art sits behind the lettering, in art units: Lucia and Jason fill the logo, centred on it.
export function keyArtRect(nw, nh) {
  const g = GROUP
  const k = Math.min(LOGO.w / (g.w * nw), LOGO.h / (g.h * nh)) // art units per image pixel
  const cx = (g.x + g.w / 2) * nw * k
  const cy = (g.y + g.h / 2) * nh * k
  return { x: LOGO.x + LOGO.w / 2 - cx, y: LOGO.y + LOGO.h / 2 - cy, w: nw * k, h: nh * k }
}

// Final camera depth: just past the type plane (at depth 1), so the camera comes to rest on the hero framing the
// moment it is through the lettering: no further push onto the picture after the crossing.
const CZ_END = 1.02
const MIN_PUSH = 1.4 // the hero framing is at least this much closer than the establishing shot

function isPortrait(w, h) {
  return w / h < 1.05
}

// Establishing shot: the whole artwork, centred, with room around it. (The crop carries ~64 units of
// black margin around the logo, hence the generous fractions.)
function establishingScale(vw, vh) {
  return isPortrait(vw, vh)
    ? Math.min((vw * 1.0) / VICE_ART.width, (vh * 0.56) / VICE_ART.height)
    : Math.min((vw * 0.68) / VICE_ART.width, (vh * 0.7) / VICE_ART.height)
}

/*
 * Camera rig. A pinhole camera looks down +z. The type plane sits at depth 1, the key art plane further
 * back at depth `db`, pre-scaled about the artwork centre so that from the starting position both planes line
 * up exactly as composed (the key art seen through the letters). Moving the camera forward then produces real
 * parallax: the lettering grows hyperbolically and passes the lens while the key art behind it approaches
 * slowly, so the type reads as a physical layer the camera flies through, not an image being enlarged.
 *
 * vw, vh: viewport. final: where the art-unit origin must end up on screen ({ x, y }) and its css px per art
 * unit ({ s }), i.e. the hero's own on-screen framing of the key art.
 */
export function buildRig(vw, vh, final) {
  const W = VICE_ART.width
  const H = VICE_ART.height

  const sE = final.s

  const f = Math.min(establishingScale(vw, vh), sE / MIN_PUSH)
  const C = { x: vw / 2, y: vh / 2 }
  const P0 = { x: W / 2, y: H / 2 }

  // Depth of the key art so that it lands exactly at hero scale when the camera reaches CZ_END.
  const push = sE / f
  const db = (push * CZ_END) / (push - 1)
  const endDist = db - CZ_END

  // The camera ends where it crosses the type, in the V: no sideways drift once it is through. So the art-unit
  // origin must land at R0 = the point the hero framing puts there, shifted by however far the hero's framing is
  // from that line of sight; `artShift` (art units) moves the key art within its plane to make up the difference,
  // so the picture the camera lands on is still exactly the hero's.
  const end = CROSSING
  const R0 = {
    x: C.x + ((P0.x - end.x) * f) / endDist - P0.x * sE,
    y: C.y + ((P0.y - end.y) * f) / endDist - P0.y * sE,
  }
  const artShift = { x: (final.x - R0.x) / sE, y: (final.y - R0.y) / sE }

  // Lateral path, parameterised by depth so the crossing point is exact at any speed: the camera lines up
  // on the V while it travels into the lettering (arriving square-on as it passes the type plane), then,
  // once through, drifts to the hero framing. Both legs ease in and out, so the path is smooth at the V.
  const smooth = (t) => {
    const x = Math.min(1, Math.max(0, t))
    return x * x * (3 - 2 * x)
  }
  const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
  const camAt = (cz) =>
    cz <= 1 ? lerp(P0, CROSSING, smooth(cz)) : lerp(CROSSING, end, smooth((cz - 1) / (CZ_END - 1)))

  return {
    f,
    C,
    db,
    czEnd: CZ_END,
    camAt,
    // Screen placement of a type slice at depth d: origin and css px per art unit (null once behind the lens).
    typeAt(cz, d = 1) {
      const dist = d - cz
      if (dist <= 0.004) return null
      const cam = camAt(cz)
      const s = f / dist
      return { x: C.x - cam.x * s, y: C.y - cam.y * s, s, dist }
    },
    artAt(cz) {
      const cam = camAt(cz)
      const dist = db - cz
      const s = (f * db) / dist
      return { x: C.x + (f * (P0.x * (1 - db) - cam.x)) / dist, y: C.y + (f * (P0.y * (1 - db) - cam.y)) / dist, s }
    },
    final: { x: R0.x, y: R0.y, s: sE },
    artShift,
  }
}
