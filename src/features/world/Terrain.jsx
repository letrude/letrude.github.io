import { useMemo } from "react";
import { Color, MathUtils, PlaneGeometry, Float32BufferAttribute } from "three";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import {
  groundHeight,
  ridge,
  trail,
  signOffsets,
  zonePositions,
} from "./hamlet";

function terrainCoordinate(value) {
  const beyond = Math.abs(value) - 48;
  if (beyond <= 0) {
    return value;
  }
  return Math.sign(value) * (48 + beyond + beyond ** 3 / 3);
}

function buildTerrain() {
  const geometry = new PlaneGeometry(120, 120, 200, 200);
  geometry.rotateX(-Math.PI / 2);
  const vertices = geometry.attributes.position;
  const colors = [];
  const meadow = new Color("#96ad70");
  const moss = new Color("#617e53");
  const dirt = new Color("#c8aa7b");
  const shade = new Color();
  const patches = Object.entries(signOffsets).map(([name, [dx, dz]]) => {
    const [x, , z] = zonePositions[name];
    return [x + dx, z + dz + 0.85];
  });
  for (let i = 0; i < vertices.count; i++) {
    const x = terrainCoordinate(vertices.getX(i));
    const z = terrainCoordinate(vertices.getZ(i));
    vertices.setXYZ(i, x, groundHeight(x, z), z);
    let wear = 0;
    if (Math.abs(x) < 20 && Math.abs(z) < 13) {
      let nearestSquared = Infinity;
      for (const point of trail) {
        nearestSquared = Math.min(
          nearestSquared,
          (x - point.x) ** 2 + (z - point.z) ** 2,
        );
      }
      const edge = 0.1 * Math.sin(1.4 * x + z) + 0.08 * Math.cos(1.7 * z);
      wear =
        1 - MathUtils.smoothstep(Math.sqrt(nearestSquared) + edge, 0.65, 1.45);
    }
    for (const [cx, cz] of patches) {
      const distance = Math.hypot((x - cx) / 1.75, (z - cz) / 1.1);
      const variation = 0.14 * Math.sin(2 * x + z) + 0.09 * Math.cos(3 * z);
      wear = Math.max(
        wear,
        1 - MathUtils.smoothstep(distance + variation, 0.4, 1.35),
      );
    }
    const patch =
      0.5 + 0.28 * Math.sin(x * 0.32 + z * 0.13) + 0.2 * Math.cos(z * 0.53);
    shade
      .copy(meadow)
      .lerp(moss, patch)
      .lerp(dirt, wear * 0.8);
    colors.push(shade.r, shade.g, shade.b);
  }
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export default function Terrain() {
  const geometry = useMemo(buildTerrain, []);
  return (
    <>
      <RigidBody type="fixed" colliders="trimesh">
        <mesh geometry={geometry} receiveShadow>
          <meshStandardMaterial vertexColors roughness={1} />
        </mesh>
      </RigidBody>
      <RigidBody type="fixed" colliders={false}>
        {ridge.map(([x, z], i) => {
          const [nextX, nextZ] = ridge[(i + 1) % ridge.length];
          return (
            <CuboidCollider
              key={i}
              position={[(x + nextX) / 2, 14, (z + nextZ) / 2]}
              rotation={[0, -Math.atan2(nextZ - z, nextX - x), 0]}
              args={[Math.hypot(nextX - x, nextZ - z) / 2 + 0.1, 16, 0.25]}
            />
          );
        })}
      </RigidBody>
    </>
  );
}
