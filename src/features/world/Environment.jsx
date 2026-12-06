import Forest from "./Forest";
import Terrain from "./Terrain";
import { groundHeight, signOffsets, zonePositions } from "./hamlet";
import { useMemo, useRef, useState, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF, Float, Text } from "@react-three/drei";
import { AdditiveBlending, Box3, Object3D, Vector3 } from "three";
import { SkeletonUtils } from "three-stdlib";
import useStore from "../../store/useStore";
import { RigidBody } from "@react-three/rapier";

const BASE_URL = import.meta.env.BASE_URL;

const cleanPath = (path) => (path.startsWith("/") ? path.substring(1) : path);

const Zone = ({
  position,
  rotationY = 0,
  modelPath,
  name,
  scale = 1,
  alignBase = false,
  signRot = 0,
}) => {
  const setZone = useStore((state) => state.setZone);
  const currentZone = useStore((state) => state.currentZone);
  const enableReadingMode = useStore((state) => state.enableReadingMode);
  const isReadingMode = useStore((state) => state.isReadingMode);
  const content = useStore((state) => state.content);
  const [signX, signZ] = signOffsets[name];
  const skillsSign = name === "Competences";
  const label = content[name]?.title || name;

  const { scene: modelScene } = useGLTF(BASE_URL + cleanPath(modelPath));
  const building = useMemo(() => SkeletonUtils.clone(modelScene), [modelScene]);

  const modelLift = useMemo(
    () => (alignBase ? -new Box3().setFromObject(modelScene).min.y * scale : 0),
    [alignBase, modelScene, scale],
  );

  const { scene: signScene } = useGLTF(`${BASE_URL}models/props/sign.glb`);
  const sign = useMemo(() => SkeletonUtils.clone(signScene), [signScene]);

  const [hovered, setHover] = useState(false);

  useEffect(() => {
    building.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
  }, [building]);

  useEffect(() => {
    if (hovered) {
      document.body.classList.add("hovering-3d");
    } else {
      document.body.classList.remove("hovering-3d");
    }

    return () => {
      document.body.classList.remove("hovering-3d");
    };
  }, [hovered]);

  const playerWorldPos = useMemo(() => new Vector3(), []);
  const zonePos = useMemo(() => new Vector3(...position), [position]);

  const signPos = useMemo(() => {
    const x = position[0] + signX;
    const z = position[2] + signZ;
    return new Vector3(x, groundHeight(x, z), z);
  }, [position, signX, signZ]);

  useFrame((state) => {
    if (isReadingMode) {
      return;
    }
    const player = state.scene.getObjectByName("Player");
    if (player) {
      player.getWorldPosition(playerWorldPos);
      const dist = Math.min(
        playerWorldPos.distanceTo(zonePos),
        playerWorldPos.distanceTo(signPos),
      );
      if (dist < 4 && currentZone !== name) {
        setZone(name);
      } else if (currentZone === name && dist > 4.1) {
        setZone(null);
      }
    }
  });

  const isActive = currentZone === name || hovered;

  const handleClick = (e) => {
    e.stopPropagation();
    setZone(name);
    enableReadingMode(true);
  };
  const handleOver = (e) => {
    e.stopPropagation();
    setHover(true);
  };
  const handleOut = () => setHover(false);

  return (
    <group position={position}>
      <RigidBody type="fixed" colliders="trimesh">
        <group
          position={[0, modelLift, 0]}
          rotation={[0, rotationY, 0]}
          scale={scale}
        >
          <primitive
            object={building}
            onClick={handleClick}
            onPointerOver={handleOver}
            onPointerOut={handleOut}
          />
        </group>
      </RigidBody>

      <group
        position={[signX, signPos.y - position[1], signZ]}
        rotation={[0, signRot, 0]}
      >
        <RigidBody type="fixed" colliders="hull">
          <group scale={[skillsSign ? 2.25 : 1.95, 1.35, 1]}>
            <primitive
              object={sign}
              onClick={handleClick}
              onPointerOver={handleOver}
              onPointerOut={handleOut}
            />
          </group>
        </RigidBody>
        <Text
          font={`${BASE_URL}${cleanPath("/fonts/PersonalFont.ttf")}`}
          position={[0, 2.16, 0.19]}
          fontSize={skillsSign ? 0.35 : 0.34}
          maxWidth={skillsSign ? 2.38 : 2.05}
          textAlign="center"
          lineHeight={1.0}
          color={isActive ? "#ffd700" : "white"}
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.02}
          outlineColor="#000000"
        >
          {label}
        </Text>
        <group visible={isActive}>
          <Float speed={10} rotationIntensity={0} floatIntensity={0.5}>
            <Text
              position={[0, 2.95, 0.3]}
              fontSize={0.5}
              color="#ffd700"
              outlineWidth={0.02}
              outlineColor="black"
            >
              ▼
            </Text>
          </Float>
        </group>
      </group>
    </group>
  );
};

const Decoration = ({
  modelPath,
  position,
  scale = 1,
  rotation = [0, 0, 0],
}) => {
  const { scene } = useGLTF(BASE_URL + cleanPath(modelPath));
  const clone = useMemo(() => SkeletonUtils.clone(scene), [scene]);
  useEffect(() => {
    clone.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
  }, [clone]);
  return (
    <RigidBody
      type="fixed"
      colliders="trimesh"
      position={position}
      rotation={rotation}
    >
      <group scale={scale}>
        <primitive object={clone} />
      </group>
    </RigidBody>
  );
};

const Fireflies = () => {
  const meshRef = useRef();
  const count = 100;
  const dummy = useMemo(() => new Object3D(), []);

  const particles = useRef([]);

  useEffect(() => {
    const temp = [];
    for (let i = 0; i < count; i++) {
      const r = Math.sqrt(Math.random()) * 25;
      const theta = Math.random() * 2 * Math.PI;

      const x = r * Math.cos(theta);
      const z = r * Math.sin(theta);

      temp.push({
        t: Math.random() * 100,
        speed: 0.005 + Math.random() * 0.015,
        x: x,
        y: Math.random() * 5 + 0.5,
        z: z,
        radiusOffset: Math.random() * 2,
      });
    }
    particles.current = temp;
  }, []);

  useFrame(() => {
    if (!meshRef.current) {
      return;
    }

    particles.current.forEach((particle, i) => {
      particle.t += particle.speed;

      const xPos = particle.x + Math.cos(particle.t) * particle.radiusOffset;
      const zPos = particle.z + Math.sin(particle.t) * particle.radiusOffset;
      const yPos = particle.y + Math.sin(particle.t * 2) * 0.5;

      dummy.position.set(xPos, yPos, zPos);

      const scale = 0.5 + Math.sin(particle.t * 5) * 0.3;
      dummy.scale.set(scale, scale, scale);

      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[null, null, count]}
      frustumCulled={false}
    >
      <sphereGeometry args={[0.08, 6, 6]} />
      <meshBasicMaterial
        color={[3, 3, 0]}
        toneMapped={false}
        transparent
        opacity={0.8}
        blending={AdditiveBlending}
      />
    </instancedMesh>
  );
};

const groves = [
  ["tree", -20, 2, 1.5],
  ["bush", -18.5, 4, 4],
  ["rock", -11, -11, 2.5],
  ["tree", -18, -9, 1.7],
  ["tree", -16, -12, 1.25],
  ["bush", -17, -10, 5],
  ["rock", 19, -10, 4],
  ["bush", 18, -11, 4],
  ["tree", 13, -14, 1.6],
  ["tree", 17, 12, 1.4],
  ["rock", 14, 15, 2],
  ["bush", -9, 11.5, 4],
  ["tree", -3, -11, 1.5],
];
function Environment() {
  return (
    <group>
      <Terrain />
      <Forest />

      <Zone
        position={zonePositions.Propos}
        modelPath="/models/buildings/house.glb"
        name="Propos"
        rotationY={Math.PI / 6}
        scale={11}
        signRot={-0.12}
      />
      <Zone
        position={zonePositions.Parcours}
        modelPath="/models/buildings/runeStone.glb"
        name="Parcours"
        rotationY={-Math.PI - 3.3}
        scale={2.5}
        signRot={-0.16}
      />
      <Zone
        position={zonePositions.Projets}
        modelPath="/models/buildings/tower.glb"
        name="Projets"
        rotationY={Math.PI / 7}
        scale={0.39}
        signRot={0.14}
      />
      <Zone
        position={zonePositions.Competences}
        modelPath="/models/buildings/treeStump.glb"
        name="Competences"
        rotationY={-Math.PI}
        scale={10.6}
        signRot={0.12}
      />
      <Zone
        position={zonePositions.Loisirs}
        modelPath="/models/buildings/fountain.glb"
        name="Loisirs"
        alignBase
        rotationY={0}
        scale={1.85}
        signRot={0.16}
      />

      {groves.map(([kind, x, z, scale], i) => (
        <Decoration
          key={i}
          modelPath={`/models/nature/${kind}.glb`}
          position={[
            x,
            groundHeight(x, z) +
              (kind === "tree" ? 1.734 * scale * 1.3 - 0.06 : 0),
            z,
          ]}
          scale={scale * (kind === "tree" ? 1.3 : 1.15)}
          rotation={[0, i * 1.73, 0]}
        />
      ))}

      <Fireflies />
    </group>
  );
}

export default Environment;
