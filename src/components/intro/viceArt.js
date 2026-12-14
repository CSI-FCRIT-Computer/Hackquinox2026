// Geometry shared by the cinematic intro (camera rig) and the hero (background placement), so the intro's
// last frame and the hero's resting composition are the same picture, pixel for pixel.
//
// All artwork coordinates are in "art units": pixels of the logo crop of the supplied artwork
// (art-source/gta-vi-logo-artwork.jpg, cropped by scripts/vice-intro-layers.py). The two layers are
// upscaled copies of that crop; they are always drawn at width × height art units.

export const VICE_ART = {
  width: 651,
  height: 581,
  typeSrc: '/intro/vice-type.webp', // letter structure (black gaps, outline, window edges), transparent windows
  artSrc: '/scenes/vice-characters.webp', // Lucia & Jason illustration seen through the letters, type removed
}

// Lucia and Jason as a group (arms to arms, hair to jeans), and the camera's way through the type: the
// widest opening of the lettering, inside the V of VI.
const GROUP = { x: 332, y: 250, w: 325, h: 320 }
export const CROSSING = { x: 372, y: 358 }

// Hero scene layer rests at this scale (Hero.jsx); the intro's final frame includes it.
export const HERO_SCENE_SCALE = 1.02

// Final camera depth: past the type plane (at depth 1), so the lettering is behind the viewer.
const CZ_END = 1.16
const MIN_PUSH = 1.4 // the hero framing is at least this much closer than the establishing shot

function isPortrait(w, h) {
  return w / h < 1.05
}

// Where the illustration rests in the hero, in scene-box coordinates: art origin (x, y) and css px per art unit.
export function heroArtPlacement(w, h) {
  let scale, ax, ay
  if (isPortrait(w, h)) {
    // Characters across the top of the screen, faces clear of the navbar; the copy sits below them.
    scale = Math.min((w * 1.04) / GROUP.w, (h * 0.5) / GROUP.h)
    ax = w * 0.5
    ay = Math.max(h * 0.27, 64 + (GROUP.y - 90) * scale)
  } else {
    // Characters on the right half; the copy keeps the left and the bottom.
    scale = Math.min((w * 0.44) / GROUP.w, (h * 0.8) / GROUP.h)
    ax = w * 0.745
    ay = h * 0.45
  }
  return { x: ax - GROUP.x * scale, y: ay - GROUP.y * scale, scale }
}

// Establishing shot: the whole artwork, centred, with room around it. (The crop carries ~64 units of
// black margin around the logo, hence the generous fractions.)
function establishingScale(vw, vh) {
  return isPortrait(vw, vh)
    ? Math.min((vw * 1.0) / VICE_ART.width, (vh * 0.56) / VICE_ART.height)
    : Math.min((vw * 0.68) / VICE_ART.width, (vh * 0.7) / VICE_ART.height)
}

/*
 * Camera rig. A pinhole camera looks down +z. The type plane sits at depth 1, the illustration plane further
 * back at depth `db`, pre-scaled about the artwork centre so that from the starting position both planes line
 * up exactly into the original artwork. Moving the camera forward then produces real parallax: the lettering
 * grows hyperbolically and passes the lens while the illustration behind it approaches slowly, so the type
 * reads as a physical layer the camera flies through, not an image being enlarged.
 *
 * vw, vh: viewport. scene: the hero scene box in viewport coordinates ({ left, top, width, height }).
 */
export function buildRig(vw, vh, scene) {
  const W = VICE_ART.width
  const H = VICE_ART.height

  const hero = heroArtPlacement(scene.width, scene.height)
  const k = HERO_SCENE_SCALE
  const scx = scene.left + scene.width / 2
  const scy = scene.top + scene.height / 2
  const sE = hero.scale * k
  const R0 = { x: scx + (scene.left + hero.x - scx) * k, y: scy + (scene.top + hero.y - scy) * k }

  const f = Math.min(establishingScale(vw, vh), sE / MIN_PUSH)
  const C = { x: vw / 2, y: vh / 2 }
  const P0 = { x: W / 2, y: H / 2 }

  // Depth of the illustration so that it lands exactly at hero scale when the camera reaches CZ_END.
  const push = sE / f
  const db = (push * CZ_END) / (push - 1)

  // Camera position (in art units) that puts the illustration at R0 at the end.
  const endDist = db - CZ_END
  const end = {
    x: P0.x - ((R0.x + P0.x * sE - C.x) * endDist) / f,
    y: P0.y - ((R0.y + P0.y * sE - C.y) * endDist) / f,
  }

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
  }
}
