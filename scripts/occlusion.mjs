// Cosine-weighted visibility over a Fibonacci sphere. Bake into vertex colour
// before quantisation so the fold shadows follow the moving cloth, even on
// devices without a shadow map. The soft depth threshold leaves thread visible.
export function occlude(groups, samples = 96) {
  const dim = 1024,
    scale = dim / 4.6,
    depth = new Float32Array(dim * dim);
  const meshes = [...groups.values()].flat().map((g) => {
    const n = g.attributes.position.count;
    return {
      g,
      p: g.attributes.position.array,
      norm: g.attributes.normal.array,
      idx: g.index.array,
      x: new Float32Array(n),
      y: new Float32Array(n),
      z: new Float32Array(n),
      sum: new Float32Array(n),
      weight: new Float32Array(n),
    };
  });
  for (let s = 0; s < samples; s++) {
    const v = (2 * (s + 0.5)) / samples - 1,
      h = Math.sqrt(1 - v * v),
      a = s * 2.3999632297,
      ca = Math.cos(a),
      sa = Math.sin(a);
    depth.fill(-5);
    for (const { p, x, y, z, idx } of meshes) {
      for (let i = 0, j = 0; i < x.length; i++, j += 3) {
        const d = p[j] * sa + p[j + 2] * ca;
        x[i] = dim * 0.5 + scale * (p[j] * ca - p[j + 2] * sa);
        y[i] = dim * 0.5 + scale * (p[j + 1] * h - d * v);
        z[i] = p[j + 1] * v + d * h;
      }
      for (let k = 0; k < idx.length; k += 3) {
        const i = idx[k],
          j = idx[k + 1],
          m = idx[k + 2],
          ax = x[i],
          ay = y[i],
          bx = x[j],
          by = y[j],
          cx = x[m],
          cy = y[m],
          det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
        if (Math.abs(det) < 0.001) continue;
        const ux = (by - cy) / det,
          uy = (cx - bx) / det,
          vx = (cy - ay) / det,
          vy = (ax - cx) / det,
          x0 = Math.ceil(Math.min(ax, bx, cx)),
          x1 = Math.floor(Math.max(ax, bx, cx)),
          y0 = Math.ceil(Math.min(ay, by, cy)),
          y1 = Math.floor(Math.max(ay, by, cy));
        for (let row = y0; row <= y1; row++) {
          let u = (x0 - cx) * ux + (row - cy) * uy,
            t = (x0 - cx) * vx + (row - cy) * vy;
          for (let col = x0; col <= x1; col++, u += ux, t += vx) {
            if (u < 0 || t < 0 || u + t > 1) continue;
            const d = u * z[i] + t * z[j] + (1 - u - t) * z[m],
              f = row * dim + col;
            if (d > depth[f]) depth[f] = d;
          }
        }
      }
    }
    for (const { x, y, z, norm, sum, weight } of meshes) {
      for (let i = 0, j = 0; i < x.length; i++, j += 3) {
        const w = (norm[j] * sa + norm[j + 2] * ca) * h + norm[j + 1] * v;
        if (w <= 0) continue;
        const d =
          depth[Math.round(y[i]) * dim + Math.round(x[i])] -
          z[i] -
          0.004 / Math.max(0.2, w);
        weight[i] += w;
        if (d > 0) sum[i] += (w * Math.min(1, 250 * d)) / (1 + 0.65 * d * d);
      }
    }
  }
  for (const { g, sum, weight } of meshes) {
    const color = g.attributes.color;
    for (let i = 0; i < sum.length; i++) {
      const occ = sum[i] / Math.max(1, weight[i]);
      const c = Math.max(
        0.06,
        color.getX(i) ** 0.69 * (1 - 0.88 * occ) ** 1.55,
      );
      color.setXYZ(i, c, c, c);
    }
  }
}
