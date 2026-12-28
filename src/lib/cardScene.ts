import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { AnimationStyleId, HoloCardConfig } from '../types/holocard';
import { CARD_TEMPLATES, THICKNESS_MAP } from './cardTemplates';
import { createRoughnessMap, renderBackCanvas, renderFrontCanvas } from './cardTextures';

export const CARD_WIDTH = 3.5;
export const CARD_HEIGHT = 2.0;

function createRoundedCardShape(width: number, height: number, radius: number): THREE.Shape {
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width * 0.12, height * 0.18);
  const shape = new THREE.Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + r);
  shape.lineTo(x + width, y + height - r);
  shape.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  shape.lineTo(x + r, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

function createRoundedPlaneGeo(width: number, height: number, radius: number): THREE.ShapeGeometry {
  const shape = createRoundedCardShape(width, height, radius);
  const geo = new THREE.ShapeGeometry(shape, 18);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i += 1) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    uv.setXY(i, (px + width / 2) / width, (py + height / 2) / height);
  }
  uv.needsUpdate = true;
  return geo;
}

export interface CardAnimationPose {
  rotX: number;
  rotY: number;
  rotZ: number;
  posY: number;
}

/**
 * Deterministic looping pose generator for t in [0, 1).
 * At t = 0 and t = 1, pose is identical so WebP stickers loop smoothly.
 */
export function getAnimationPose(style: AnimationStyleId, t: number): CardAnimationPose {
  const phase = t * Math.PI * 2;
  switch (style) {
    case 'turntable':
      return {
        rotX: 0.12 + Math.sin(phase * 2) * 0.08,
        rotY: phase,
        rotZ: Math.sin(phase) * 0.04,
        posY: Math.sin(phase * 2) * 0.06,
      };
    case 'pendulum':
      return {
        rotX: Math.sin(phase * 2) * 0.12,
        rotY: Math.sin(phase) * 0.46,
        rotZ: Math.sin(phase) * 0.045,
        posY: Math.sin(phase * 2) * 0.05,
      };
    case 'flip-reveal': {
      let rotY = 0;
      if (t < 0.22) {
        rotY = Math.sin((t / 0.22) * Math.PI) * 0.18;
      } else if (t < 0.5) {
        const u = (t - 0.22) / 0.28;
        rotY = THREE.MathUtils.lerp(0, Math.PI, 0.5 - Math.cos(u * Math.PI) * 0.5);
      } else if (t < 0.72) {
        rotY = Math.PI + Math.sin(((t - 0.5) / 0.22) * Math.PI) * 0.18;
      } else {
        const u = (t - 0.72) / 0.28;
        rotY = THREE.MathUtils.lerp(Math.PI, Math.PI * 2, 0.5 - Math.cos(u * Math.PI) * 0.5);
      }
      return {
        rotX: Math.sin(phase) * 0.08,
        rotY,
        rotZ: Math.sin(phase * 2) * 0.03,
        posY: Math.sin(phase * 2) * 0.05,
      };
    }
    case 'levitate':
      return {
        rotX: 0.08 + Math.cos(phase) * 0.09,
        rotY: Math.sin(phase) * 0.26,
        rotZ: Math.cos(phase) * 0.025,
        posY: Math.sin(phase) * 0.16,
      };
    default:
      return { rotX: 0, rotY: 0, rotZ: 0, posY: 0 };
  }
}

export interface HoloCardSceneHandle {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  cardGroup: THREE.Group;
  keyLight: THREE.DirectionalLight;
  updateTextures: (config: HoloCardConfig, qrTargetUrl: string) => Promise<void>;
  dispose: () => void;
}

export function buildHoloCardScene(
  renderer: THREE.WebGLRenderer,
  aspect: number
): HoloCardSceneHandle {
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(34, aspect, 0.1, 100);
  camera.position.set(0, 0, 7.6);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmrem.dispose();

  const ambient = new THREE.AmbientLight(0xffffff, 0.58);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.65);
  keyLight.position.set(5, 6, 7);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xbadbff, 1.3);
  rimLight.position.set(-6, 3, -5);
  scene.add(rimLight);

  const fillLight = new THREE.DirectionalLight(0xffffff, 0.72);
  fillLight.position.set(-4, -3, 5);
  scene.add(fillLight);

  const cardGroup = new THREE.Group();
  scene.add(cardGroup);

  let currentFrontTex: THREE.CanvasTexture | null = null;
  let currentBackTex: THREE.CanvasTexture | null = null;
  let currentRoughTex: THREE.CanvasTexture | null = null;
  let bodyGeo: THREE.BufferGeometry | null = null;
  let faceGeo: THREE.BufferGeometry | null = null;

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4af37,
    metalness: 0.92,
    roughness: 0.22,
    clearcoat: 0.5,
  });

  const frontMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0.22,
    roughness: 0.42,
    clearcoat: 0.35,
    clearcoatRoughness: 0.28,
  });

  const backMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0.22,
    roughness: 0.42,
    clearcoat: 0.35,
    clearcoatRoughness: 0.28,
  });

  const bodyMesh = new THREE.Mesh(new THREE.BufferGeometry(), bodyMat);
  const frontMesh = new THREE.Mesh(new THREE.BufferGeometry(), frontMat);
  const backMesh = new THREE.Mesh(new THREE.BufferGeometry(), backMat);
  backMesh.rotation.y = Math.PI;

  cardGroup.add(bodyMesh);
  cardGroup.add(frontMesh);
  cardGroup.add(backMesh);

  const rebuildGeometry = (cornerRadius: number, cardDepth: number) => {
    const bevel = Math.min(0.018, cardDepth * 0.25);
    const shape = createRoundedCardShape(
      CARD_WIDTH - bevel * 2,
      CARD_HEIGHT - bevel * 2,
      cornerRadius
    );
    const nextBody = new THREE.ExtrudeGeometry(shape, {
      depth: cardDepth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 4,
      curveSegments: 18,
    });
    nextBody.center();

    const nextFace = createRoundedPlaneGeo(CARD_WIDTH - 0.024, CARD_HEIGHT - 0.024, cornerRadius);

    bodyGeo?.dispose();
    faceGeo?.dispose();
    bodyGeo = nextBody;
    faceGeo = nextFace;

    bodyMesh.geometry = bodyGeo;
    frontMesh.geometry = faceGeo;
    backMesh.geometry = faceGeo;

    const zOffset = cardDepth / 2 + bevel + 0.0025;
    frontMesh.position.z = zOffset;
    backMesh.position.z = -zOffset;
  };

  rebuildGeometry(0.14, THICKNESS_MAP.standard);

  const updateTextures = async (config: HoloCardConfig, qrTargetUrl: string) => {
    const spec = CARD_TEMPLATES[config.design.templateId];
    const [frontCanvas, backCanvas] = await Promise.all([
      renderFrontCanvas(config),
      renderBackCanvas(config, qrTargetUrl),
    ]);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const nextFrontTex = new THREE.CanvasTexture(frontCanvas);
    nextFrontTex.colorSpace = THREE.SRGBColorSpace;
    nextFrontTex.anisotropy = maxAniso;
    nextFrontTex.needsUpdate = true;

    const nextBackTex = new THREE.CanvasTexture(backCanvas);
    nextBackTex.colorSpace = THREE.SRGBColorSpace;
    nextBackTex.anisotropy = maxAniso;
    nextBackTex.needsUpdate = true;

    const roughCanvas = createRoughnessMap(config.design.patternStyle);
    const nextRoughTex = new THREE.CanvasTexture(roughCanvas);
    nextRoughTex.needsUpdate = true;

    const depth = THICKNESS_MAP[config.design.cardThickness] ?? THICKNESS_MAP.standard;
    rebuildGeometry(config.design.cornerRadius, depth);

    const isGlass = config.design.materialFinish === 'frosted-glass';
    const opacity = isGlass ? 0.9 : 1;

    bodyMat.color.set(config.design.accentColor || spec.edgeColor);
    bodyMat.metalness = Math.max(0.25, config.design.metalness);
    bodyMat.roughness = Math.min(0.48, config.design.roughness);
    bodyMat.transparent = opacity < 1;
    bodyMat.opacity = opacity;
    bodyMat.needsUpdate = true;

    const applyFaceMat = (mat: THREE.MeshPhysicalMaterial, tex: THREE.CanvasTexture) => {
      mat.map = tex;
      mat.roughnessMap = nextRoughTex;
      mat.metalness = config.design.metalness;
      mat.roughness = config.design.roughness;
      mat.clearcoat = config.design.clearcoat;
      mat.clearcoatRoughness = Math.max(0.06, 0.4 - config.design.clearcoat * 0.3);
      mat.iridescence = config.design.iridescence;
      mat.iridescenceIOR = spec.iridescenceIOR;
      mat.transparent = opacity < 1;
      mat.opacity = opacity;
      mat.needsUpdate = true;
    };

    applyFaceMat(frontMat, nextFrontTex);
    applyFaceMat(backMat, nextBackTex);

    currentFrontTex?.dispose();
    currentBackTex?.dispose();
    currentRoughTex?.dispose();
    currentFrontTex = nextFrontTex;
    currentBackTex = nextBackTex;
    currentRoughTex = nextRoughTex;
  };

  const dispose = () => {
    currentFrontTex?.dispose();
    currentBackTex?.dispose();
    currentRoughTex?.dispose();
    bodyGeo?.dispose();
    faceGeo?.dispose();
    bodyMat.dispose();
    frontMat.dispose();
    backMat.dispose();
    envTex.dispose();
  };

  return {
    scene,
    camera,
    cardGroup,
    keyLight,
    updateTextures,
    dispose,
  };
}
