function normalWorker() {
  let source, height, alpha, w, h, blurred, blurredRadius = -1, blurredTileable = false;
  const clamp = (v, max) => Math.max(0, Math.min(max - 1, v));
  const wrap = (v, max) => ((v % max) + max) % max;

  // Separable, alpha-weighted box blur. Sliding sums keep the cost O(w*h),
  // independent of radius. Tileable mode wraps both blur and gradient samples;
  // the original default repeats the edge sample without changing its arithmetic.
  function smooth(radius, tileable) {
    if (!radius) return height;
    if (radius === blurredRadius && tileable === blurredTileable) return blurred;
    const boundary = tileable ? wrap : clamp;
    const weighted = new Float32Array(w * h), weights = new Float32Array(w * h);
    const output = new Float32Array(w * h), diameter = 2 * radius + 1;
    for (let y = 0; y < h; y++) {
      let sum = 0, weight = 0;
      for (let dx = -radius; dx <= radius; dx++) { const i = y * w + boundary(dx, w); sum += height[i] * alpha[i]; weight += alpha[i]; }
      for (let x = 0; x < w; x++) {
        const i = y * w + x; weighted[i] = sum / diameter; weights[i] = weight / diameter;
        const left = y * w + boundary(x - radius, w), right = y * w + boundary(x + radius + 1, w);
        sum += height[right] * alpha[right] - height[left] * alpha[left]; weight += alpha[right] - alpha[left];
      }
    }
    for (let x = 0; x < w; x++) {
      let sum = 0, weight = 0;
      for (let dy = -radius; dy <= radius; dy++) { const i = boundary(dy, h) * w + x; sum += weighted[i]; weight += weights[i]; }
      for (let y = 0; y < h; y++) {
        const i = y * w + x; output[i] = weight > 1e-8 ? sum / weight : height[i];
        const top = boundary(y - radius, h) * w + x, bottom = boundary(y + radius + 1, h) * w + x;
        sum += weighted[bottom] - weighted[top]; weight += weights[bottom] - weights[top];
      }
    }
    blurredRadius = radius; blurredTileable = tileable; blurred = output; return output;
  }
  function process(params) {
    const { strength, blur, direction, tileable = false } = params;
    if (!Number.isFinite(strength) || strength < 0 || strength > 20 || !Number.isInteger(blur) || blur < 0 || blur > 8 || !['opengl','directx'].includes(direction) || typeof tileable !== 'boolean') throw Error('Invalid normal-map parameters');
    const boundary = tileable ? wrap : clamp;
    const heights = smooth(blur, tileable), out = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, q = i * 4;
      const sample = (sx, sy) => { const j = boundary(sy, h) * w + boundary(sx, w); return alpha[j] > 0 ? heights[j] : heights[i]; };
      const dx = alpha[i] ? (sample(x + 1, y) - sample(x - 1, y)) / 2 : 0;
      const dy = alpha[i] ? (sample(x, y + 1) - sample(x, y - 1)) / 2 : 0;
      // Image Y points down; tangent-space +Y points up in this OpenGL encoding.
      const nx = -strength * dx, ny = strength * dy, length = Math.hypot(nx, ny, 1);
      out[q] = Math.round((nx / length * .5 + .5) * 255);
      const green = Math.round((ny / length * .5 + .5) * 255);
      out[q + 1] = direction === 'directx' ? 255 - green : green;
      out[q + 2] = Math.round((1 / length * .5 + .5) * 255);
      out[q + 3] = source[q + 3];
    }
    return out;
  }
  onmessage = event => {
    const message = event.data;
    try {
      if (message.type === 'init') {
        w = message.w; h = message.h; source = new Uint8ClampedArray(message.data);
        if (!Number.isSafeInteger(w) || !Number.isSafeInteger(h) || w < 4 || h < 4 || w * h > 16777216 || Math.max(w,h) > 16384 || source.length !== w * h * 4) throw Error('Invalid image dimensions');
        height = new Float32Array(w * h); alpha = new Float32Array(w * h);
        for (let i = 0; i < w * h; i++) {
          height[i] = (.2126 * source[4*i] + .7152 * source[4*i+1] + .0722 * source[4*i+2]) / 255;
          alpha[i] = source[4*i+3] / 255;
        }
        blurred = null; blurredRadius = -1; return;
      }
      if (!source) throw Error('No image loaded');
      const output = process(message.params);
      postMessage({ id: message.id, data: output.buffer, w, h }, [output.buffer]);
    } catch (error) { postMessage({ id: message.id, error: error.message }); }
  };
}
