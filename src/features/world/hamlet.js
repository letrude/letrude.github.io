import { CatmullRomCurve3, MathUtils, Vector3 } from "three";

export function ridgeRadius(angle) {
  return 27 + 3 * Math.sin(3 * angle) + 2 * Math.cos(5 * angle);
}

export const ridge = Array.from({ length: 80 }, (_, i) => {
  const angle = (i * Math.PI) / 40;
  const radius = ridgeRadius(angle) + 2;
  return [Math.cos(angle) * radius, Math.sin(angle) * radius];
});

function naturalHeight(x, z) {
  const edge = Math.hypot(x, z) - ridgeRadius(Math.atan2(z, x));
  const foreground = MathUtils.smoothstep(z, 0, 15);
  const height = MathUtils.lerp(4, 2.1, foreground);
  const width = MathUtils.lerp(3, 7, foreground);
  const ridge = height * Math.exp(-(((edge - 2) / width) ** 2));
  const hill =
    1.4 *
    Math.exp(
      -((x - landmarks.Projets[0]) ** 2 + (z - landmarks.Projets[1]) ** 2) / 55,
    );
  return ridge + hill + 0.22 * Math.sin(x / 7) * Math.cos(z / 5);
}

const landmarks = {
  Propos: [-9, 2],
  Competences: [-11, -8.8],
  Projets: [5, -11],
  Parcours: [18.5, -2.2],
  Loisirs: [7.5, 2.8],
};

const trailNodes = [
  [0, 0],
  [-5, -4],
  [-10, -5.4],
  [-14.5, -3],
  [-15.5, 2],
  [-13, 6.6],
  [-8.5, 7.4],
  [-4.2, 4.6],
  [0, 0],
  [4.5, -5.3],
  [8.5, -7.2],
  [13.3, -5.7],
  [15.4, -1.4],
  [14.3, 3.7],
  [10, 7.3],
  [6, 6.2],
  [3.2, 3.3],
];

export const trail = new CatmullRomCurve3(
  trailNodes.map(([x, z]) => new Vector3(x, 0, z)),
  true,
).getPoints(trailNodes.length * 16);

export function groundHeight(x, z) {
  const [fx, fz] = landmarks.Loisirs;
  const blend = MathUtils.smoothstep(Math.hypot(x - fx, z - fz), 2.25, 4.0);
  return MathUtils.lerp(naturalHeight(fx, fz), naturalHeight(x, z), blend);
}

export const signOffsets = {
  Propos: [-0.4, 3.8],
  Parcours: [-2.1, 1.8],
  Projets: [1.5, 2.8],
  Competences: [0.5, 2.3],
  Loisirs: [0.7, 2.45],
};

export const zonePositions = Object.fromEntries(
  Object.entries(landmarks).map(([name, [x, z]]) => [
    name,
    [x, groundHeight(x, z), z],
  ]),
);
