import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { HoloCardConfig } from '../types/holocard';
import { buildHoloCardScene, getAnimationPose, HoloCardSceneHandle } from '../lib/cardScene';

interface HoloCardViewportProps {
  config: HoloCardConfig;
  qrTargetUrl: string;
  playing: boolean;
  showSafeZone?: boolean;
  checkerBackdrop?: boolean;
  flipSignal: number;
  resetSignal: number;
  durationMs: number;
  ariaLabel?: string;
}

export const HoloCardViewport: React.FC<HoloCardViewportProps> = ({
  config,
  qrTargetUrl,
  playing,
  showSafeZone = false,
  checkerBackdrop = false,
  flipSignal,
  resetSignal,
  durationMs,
  ariaLabel = 'Interactive 3D HoloCard preview. Drag or use arrow keys to rotate.',
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<HoloCardSceneHandle | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const playingRef = useRef(playing);
  const styleRef = useRef(config.design.animationStyle);
  const durationRef = useRef(durationMs);

  const dragRef = useRef({
    active: false,
    lastX: 0,
    lastY: 0,
    offsetX: 0.1,
    offsetY: -0.18,
    targetFlipY: 0,
    velX: 0,
    velY: 0,
    userInteracted: false,
  });

  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);

  useEffect(() => {
    styleRef.current = config.design.animationStyle;
  }, [config.design.animationStyle]);

  useEffect(() => {
    durationRef.current = Math.max(1200, durationMs);
  }, [durationMs]);

  useEffect(() => {
    if (flipSignal > 0) {
      dragRef.current.targetFlipY += Math.PI;
      dragRef.current.userInteracted = true;
    }
  }, [flipSignal]);

  useEffect(() => {
    if (resetSignal > 0) {
      dragRef.current.offsetX = 0.08;
      dragRef.current.offsetY = -0.14;
      dragRef.current.targetFlipY = 0;
      dragRef.current.velX = 0;
      dragRef.current.velY = 0;
      dragRef.current.userInteracted = false;
    }
  }, [resetSignal]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('WebGL is unavailable in this browser. The sticker exporter still requires WebGL to render 3D frames.');
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const width = Math.max(host.clientWidth, 260);
    const height = Math.max(host.clientHeight, 260);
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const handle = buildHoloCardScene(renderer, width / height);
    sceneRef.current = handle;

    const updateSize = () => {
      if (!host) return;
      const w = Math.max(host.clientWidth, 240);
      const h = Math.max(host.clientHeight, 240);
      const aspect = w / h;
      renderer.setSize(w, h, false);
      handle.camera.aspect = aspect;
      // Pull camera back on narrow portrait containers so the card never clips horizontally
      const baseZ = showSafeZone ? 7.2 : 6.7;
      handle.camera.position.z = aspect < 1 ? baseZ / Math.max(aspect, 0.56) : baseZ;
      handle.camera.updateProjectionMatrix();
    };

    updateSize();
    let resizeRaf = 0;
    const resizeObserver = new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(updateSize);
    });
    resizeObserver.observe(host);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsedMs = 0;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(now - lastTime, 64);
      lastTime = now;

      const drag = dragRef.current;

      if (playingRef.current && !drag.active) {
        elapsedMs = (elapsedMs + dt) % durationRef.current;
      }

      if (!drag.active) {
        drag.offsetY += drag.velY;
        drag.offsetX = THREE.MathUtils.clamp(drag.offsetX + drag.velX, -1.1, 1.1);
        drag.velX *= 0.92;
        drag.velY *= 0.92;
      }

      const t = elapsedMs / durationRef.current;
      const pose = playingRef.current
        ? getAnimationPose(styleRef.current, t)
        : { rotX: 0, rotY: 0, rotZ: 0, posY: 0 };

      const targetX = playingRef.current
        ? pose.rotX + (drag.userInteracted ? drag.offsetX : 0)
        : drag.offsetX;
      const targetY = playingRef.current
        ? pose.rotY + drag.targetFlipY + (drag.userInteracted ? drag.offsetY : 0)
        : drag.targetFlipY + drag.offsetY;
      const targetZ = playingRef.current ? pose.rotZ : 0;
      const targetPosY = playingRef.current ? pose.posY : 0;

      handle.cardGroup.rotation.x = THREE.MathUtils.lerp(handle.cardGroup.rotation.x, targetX, 0.14);
      handle.cardGroup.rotation.y = THREE.MathUtils.lerp(handle.cardGroup.rotation.y, targetY, 0.14);
      handle.cardGroup.rotation.z = THREE.MathUtils.lerp(handle.cardGroup.rotation.z, targetZ, 0.14);
      handle.cardGroup.position.y = THREE.MathUtils.lerp(handle.cardGroup.position.y, targetPosY, 0.14);

      renderer.render(handle.scene, handle.camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(resizeRaf);
      resizeObserver.disconnect();
      handle.dispose();
      renderer.dispose();
      sceneRef.current = null;
    };
  }, [showSafeZone]);

  useEffect(() => {
    let active = true;
    const handle = sceneRef.current;
    if (!handle) return;
    handle.updateTextures(config, qrTargetUrl).catch(() => {
      if (active) setWebglError('Could not update card textures.');
    });
    return () => {
      active = false;
    };
  }, [config, qrTargetUrl]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current.active = true;
    dragRef.current.userInteracted = true;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;

    dragRef.current.offsetY += dx * 0.012;
    dragRef.current.offsetX = THREE.MathUtils.clamp(
      dragRef.current.offsetX + dy * 0.008,
      -1.1,
      1.1
    );
    dragRef.current.velY = dx * 0.003;
    dragRef.current.velX = dy * 0.002;
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      dragRef.current.userInteracted = true;
      dragRef.current.offsetY -= 0.25;
    } else if (e.key === 'ArrowRight') {
      dragRef.current.userInteracted = true;
      dragRef.current.offsetY += 0.25;
    } else if (e.key === 'ArrowUp') {
      dragRef.current.userInteracted = true;
      dragRef.current.offsetX = THREE.MathUtils.clamp(dragRef.current.offsetX - 0.16, -1.1, 1.1);
    } else if (e.key === 'ArrowDown') {
      dragRef.current.userInteracted = true;
      dragRef.current.offsetX = THREE.MathUtils.clamp(dragRef.current.offsetX + 0.16, -1.1, 1.1);
    }
  };

  if (webglError) {
    return (
      <div className="notice-box error" role="alert" style={{ margin: 20 }}>
        {webglError}
      </div>
    );
  }

  return (
    <div
      className={`viewport-frame ${checkerBackdrop ? 'checker-on' : ''}`}
      style={{ width: '100%', height: '100%' }}
    >
      <div
        ref={hostRef}
        className="viewport-canvas-host"
        role="application"
        tabIndex={0}
        aria-label={ariaLabel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
      />
      {showSafeZone && (
        <div className="safe-zone-overlay" aria-hidden="true">
          <span className="safe-zone-corner tl" />
          <span className="safe-zone-corner tr" />
          <span className="safe-zone-corner bl" />
          <span className="safe-zone-corner br" />
          <span className="safe-zone-label mono">512 × 512 WhatsApp sticker frame</span>
        </div>
      )}
    </div>
  );
};
