// Bake short-range ambient occlusion once, with no textures, shader hooks or
// shadow maps in the player. Coordinates here are in the shared rest pose.
// Project the triangles onto a depth buffer from a fixed Fibonacci sphere.
const resolution = 192;
const samples = 36;

function rasterize(x, y, z, indices, depth) {
  depth.fill(-Infinity);
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i], b = indices[i + 1], c = indices[i + 2];
    const bx = x[b] - x[a], by = y[b] - y[a], cx = x[c] - x[a], cy = y[c] - y[a];
    const determinant = bx * cy - by * cx;
    if (Math.abs(determinant) < 1e-6) continue;
    const left = Math.ceil(Math.min(x[a], x[b], x[c]));
    const right = Math.max(x[a], x[b], x[c]);
    const top = Math.ceil(Math.min(y[a], y[b], y[c]));
    const bottom = Math.max(y[a], y[b], y[c]);
    for (let row = top; row <= bottom; row++) {
      for (let col = left; col <= right; col++) {
        const u = ((col - x[a]) * cy - (row - y[a]) * cx) / determinant;
        const v = (bx * (row - y[a]) - by * (col - x[a])) / determinant;
        if (u < 0 || v < 0 || u + v > 1) continue;
        const pixel = row * resolution + col;
        depth[pixel] = Math.max(depth[pixel], z[a] + u * (z[b] - z[a]) + v * (z[c] - z[a]));
      }
    }
  }
}

// position and normal contain xyz triples. Return the fraction of the
// cosine-weighted hemisphere blocked at each vertex, in [0, 1].
export function occlusion(position, normal, indices) {
  const count = position.length / 3;
  const x = new Float32Array(count), y = new Float32Array(count), z = new Float32Array(count);
  const sum = new Float32Array(count), total = new Float32Array(count);
  const depth = new Float32Array(resolution * resolution);
  const min = [Infinity, Infinity, Infinity], max = min.map(v => -v);
  for (let i = 0; i < position.length; i++) {
    min[i % 3] = Math.min(min[i % 3], position[i]);
    max[i % 3] = Math.max(max[i % 3], position[i]);
  }
  const center = min.map((lo, i) => (lo + max[i]) / 2);
  const scale = (resolution - 4) / Math.hypot(...max.map((hi, i) => hi - min[i]));
  for (let j = 0; j < samples; j++) {
    const angle = j * Math.PI * (3 - Math.sqrt(5));
    const s = Math.sin(angle), c = Math.cos(angle);
    const h = 1 - (j + .5) * 2 / samples, r = Math.sqrt(1 - h * h);
    for (let i = 0; i < count; i++) {
      const a = (position[i * 3] - center[0]) * scale;
      const b = (position[i * 3 + 1] - center[1]) * scale;
      const d = (position[i * 3 + 2] - center[2]) * scale;
      const across = a * c + d * s;
      x[i] = resolution / 2 + a * s - d * c;
      y[i] = resolution / 2 + b * r - across * h;
      z[i] = across * r + b * h;
    }
    rasterize(x, y, z, indices, depth);
    for (let i = 0; i < count; i++) {
      const cosine = r * (normal[3*i] * c + normal[3*i+2] * s) + normal[3*i+1] * h;
      if (cosine <= 0) continue;
      total[i] += cosine;
      const gap = depth[Math.round(y[i]) * resolution + Math.round(x[i])] - z[i];
      // Slope bias avoids self-shadowing at grazing angles. Fade distant
      // casters so moving a paw or wing won't leave its silhouette behind.
      if (gap * cosine > .82) sum[i] += cosine / (1 + (gap / 29) ** 2);
    }
  }
  const result = sum.map((value, i) => value / (total[i] || 1));
  // Smooth the small number of samples over one ring of connected vertices.
  total.fill(0);
  sum.fill(0);
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i], b = indices[i + 1], c = indices[i + 2];
    sum[a] += result[b] + result[c];
    sum[b] += result[a] + result[c];
    sum[c] += result[a] + result[b];
    total[a] += 2;
    total[b] += 2;
    total[c] += 2;
  }
  return result.map((v, i) => total[i] ? .54 * v + .46 * sum[i] / total[i] : v);
}
