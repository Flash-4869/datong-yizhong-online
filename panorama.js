// Equirectangular stills, centered on north. No GPU or interaction handlers required.
const sources = new Map();
async function readSource(url) {
  const image = new Image();
  image.decoding = 'async';
  if (new URL(url, document.baseURI).origin !== location.origin) image.crossOrigin = 'anonymous';
  await new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = () => reject(new Error('全景图加载失败'));
    image.src = url;
  });
  const buffer = document.createElement('canvas');
  try {
    const scale = Math.min(1, 4096 / image.naturalWidth, 2048 / image.naturalHeight);
    buffer.width = Math.max(1, Math.round(image.naturalWidth * scale));
    buffer.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const ctx = buffer.getContext('2d', { alpha: false, willReadFrequently: true });
    if (!ctx) throw new Error('浏览器无法读取全景图');
    ctx.drawImage(image, 0, 0, buffer.width, buffer.height);
    return ctx.getImageData(0, 0, buffer.width, buffer.height);
  } finally {
    buffer.width = buffer.height = 0;
  }
}

// Reference-count simultaneous requests for the same image during view changes.
function acquire(url) {
  let entry = sources.get(url);
  if (!entry) {
    entry = { pixels: readSource(url), users: 0 };
    sources.set(url, entry);
  }
  entry.users++;
  return entry.pixels;
}
function release(url) {
  if (--sources.get(url).users === 0) sources.delete(url);
}

export async function loadPanorama(canvas, url) {
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('浏览器不支持二维画布');
  let source, output, src32, out32;
  try {
    source = await acquire(url);
    src32 = new Uint32Array(source.data.buffer);
  } catch (error) {
    release(url);
    throw error;
  }
  const sw = source.width, sh = source.height;
  const unitX = sw / (2 * Math.PI), unitY = sh / Math.PI;
  function draw(yaw, pitch, fov, active = false) {
    if (!source) return;
    const cssW = canvas.clientWidth, cssH = canvas.clientHeight;
    if (!cssW || !cssH) return;
    const scale = Math.min(window.devicePixelRatio || 1, 4096 / Math.max(cssW, cssH),
      Math.sqrt((active ? 300000 : 2400000) / (cssW * cssH)));
    const w = Math.max(1, Math.round(cssW * scale)), h = Math.max(1, Math.round(cssH * scale));
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    if (!output || output.width !== w || output.height !== h) {
      output = ctx.createImageData(w, h);
      out32 = new Uint32Array(output.data.buffer);
    }
    const src = source.data, dst = output.data;
    const focal = h / (2 * Math.tan(Math.min(175, Math.max(1, fov)) * Math.PI / 360));
    const center = ((yaw * unitX) % sw + sw * 1.5) % sw;
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    let pixel = 0;
    for (let y = 0; y < h; y++) {
      // Rotate the view ray about the camera's right axis. Yaw adds a longitude offset.
      const up = h * .5 - y - .5;
      const north = focal * cp - up * sp, altitude = focal * sp + up * cp;
      let east = .5 - w * .5;
      let lon = Math.atan2(east, north) * unitX;
      let lat = Math.atan2(altitude, Math.sqrt(north * north + east * east)) * unitY;
      for (let x = 0; x < w;) {
        // Interpolate short spans away from poles. Never interpolate across the date line.
        const steps = Math.min(w - x, Math.abs(east) + Math.abs(north) < 110 ||
          (north <= 0 && east < 0 && east >= -8) ? 1 : 8);
        east += steps;
        const nextLon = Math.atan2(east, north) * unitX;
        const nextLat = Math.atan2(altitude, Math.sqrt(north * north + east * east)) * unitY;
        const du = (nextLon - lon) / steps, dv = (lat - nextLat) / steps;
        let u = center + lon - .5, v = sh * .5 - lat - .5;
        x += steps;
        for (let j = 0; j < steps; j++, pixel++, u += du, v += dv) {
          if (active) {
            let sx = Math.floor(u + .5);
            sx = sx < 0 ? sx + sw : sx >= sw ? sx - sw : sx;
            const sy = Math.min(sh - 1, Math.max(0, Math.floor(v + .5)));
            out32[pixel] = src32[sy * sw + sx];
            continue;
          }
          const ux = Math.floor(u), vy = Math.min(sh - 1, Math.max(0, v)), sy = Math.floor(vy);
          const sx = ux < 0 ? ux + sw : ux >= sw ? ux - sw : ux;
          const i = 4 * (sy * sw + sx), k = sx === sw - 1 ? i - 4 * sx : i + 4;
          const row = sy < sh - 1 ? 4 * sw : 0;
          const a = u - ux, b = vy - sy;
          for (let ch = 0; ch < 3; ch++) {
            const upper = src[i+ch] * (1-a) + src[k+ch] * a;
            const lower = src[i+row+ch] * (1-a) + src[k+row+ch] * a;
            dst[4*pixel+ch] = upper * (1-b) + lower * b;
          }
          dst[4*pixel+3] = 255;
        }
        lon = nextLon;
        lat = nextLat;
      }
    }
    ctx.putImageData(output, 0, 0);
  }
  return {
    draw,
    dispose() {
      if (!source) return;
      release(url);
      source = output = src32 = out32 = null;
    }
  };
}
