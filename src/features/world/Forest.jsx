import { useLayoutEffect, useMemo, useRef } from "react";
import { useGLTF } from "@react-three/drei";
import { RigidBody } from "@react-three/rapier";
import { Color, Object3D } from "three";
import { forest } from "./forestLayout";

function Grove({ species, trees }) {
  const { scene } = useGLTF(
    `${import.meta.env.BASE_URL}models/nature/${species}.glb`,
  );
  const parts = useMemo(() => {
    scene.updateMatrixWorld(true);
    const meshes = [];
    scene.traverse((part) => {
      if (part.isMesh) {
        meshes.push(part);
      }
    });
    return meshes;
  }, [scene]);
  return parts.map((part) => (
    <GrovePart key={part.uuid} model={part} trees={trees} />
  ));
}

function GrovePart({ model, trees }) {
  const batch = useRef();
  useLayoutEffect(() => {
    const object = new Object3D();
    const color = new Color();
    trees.forEach(({ x, y, z, rotation, scale, tint }, i) => {
      object.position.set(x, y, z);
      object.rotation.y = rotation;
      object.scale.setScalar(scale);
      object.updateMatrix();
      batch.current.setMatrixAt(i, object.matrix.multiply(model.matrixWorld));
      batch.current.setColorAt(i, color.setRGB(tint, tint, tint));
    });
    batch.current.instanceMatrix.needsUpdate = true;
    batch.current.instanceColor.needsUpdate = true;
    batch.current.computeBoundingSphere();
  }, [trees, model]);

  return (
    <instancedMesh
      ref={batch}
      args={[model.geometry, model.material, trees.length]}
      castShadow
      receiveShadow
      dispose={null}
    />
  );
}

function TreeCollisions({ species, trees }) {
  const { nodes } = useGLTF(
    `${import.meta.env.BASE_URL}models/nature/${species}.glb`,
  );
  return trees
    .filter((tree) => tree.reachable)
    .map(({ x, y, z, scale, rotation }) => (
      <RigidBody
        key={x}
        type="fixed"
        position={[x, y, z]}
        rotation={[0, rotation, 0]}
        colliders="trimesh"
        includeInvisible
      >
        <mesh
          geometry={nodes[species].geometry}
          scale={scale}
          visible={false}
        />
      </RigidBody>
    ));
}

export default function Forest() {
  return (
    <>
      {Object.entries(forest).map(([species, trees]) => (
        <group key={species}>
          <Grove species={species} trees={trees} />
          {(species === "fir" || species === "birch") && (
            <TreeCollisions species={species} trees={trees} />
          )}
        </group>
      ))}
    </>
  );
}
