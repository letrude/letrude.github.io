import { groundHeight, ridge } from "./hamlet.js";

function clearance(x, z) {
  let inside = false;
  let distance = Infinity;
  for (let i = 0; i < ridge.length; i++) {
    const [ax, az] = ridge[i];
    const [bx, bz] = ridge[(i + 1) % ridge.length];
    const dx = bx - ax,
      dz = bz - az;
    const t = Math.max(
      0,
      Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)),
    );
    distance = Math.min(distance, Math.hypot(x - ax - t * dx, z - az - t * dz));
    if (az > z !== bz > z && x < ax + (dx * (z - az)) / dz) {
      inside = !inside;
    }
  }
  return inside ? distance : -distance;
}

function plantForest() {
  let seed = 108101116114117100101;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const forest = { fir: [], birch: [], tree: [] };
  const spacing = 4.6;
  const cells = Math.round(66 / spacing);
  for (let row = -cells; row <= cells; row++) {
    for (let col = -cells; col <= cells; col++) {
      const x = (col + (random() - 0.5) * 0.82) * spacing;
      const z = (row + (random() - 0.5) * 0.82) * spacing;
      const gap = clearance(x, z);
      const scale = 0.72 + random() * 0.58;
      if (gap > 4 || (gap < 1.4 && gap > -(2 * scale + 0.35))) {
        continue;
      }
      if (gap > 0 && random() > 0.65) {
        continue;
      }
      const birchChance = 0.46 + 0.3 * Math.sin(x / 9 + z / 13);
      const baseSpecies = random() < birchChance ? "birch" : "fir";
      const broadleaf = gap < -6 && (row + 3 * col) % 5 === 0;
      const species = broadleaf ? "tree" : baseSpecies;
      const treeScale = broadleaf ? 1.5 + scale * 0.65 : scale;
      forest[species].push({
        x,
        z,
        y: groundHeight(x, z) - 0.08 + (broadleaf ? 1.734 * treeScale : 0),
        scale: treeScale,
        rotation: random() * Math.PI * 2,
        tint: 0.8 + 0.2 * random(),
        reachable: gap > 0,
      });
    }
  }
  return forest;
}

export const forest = plantForest();
