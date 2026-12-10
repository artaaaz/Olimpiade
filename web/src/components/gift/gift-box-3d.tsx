"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import * as THREE from "three";

/**
 * Kotak kado 3D (three.js). Modul ini dimuat lazy oleh GiftModal, sehingga
 * three tidak ikut ke bundle halaman lain.
 *
 * - Diam: kotak berputar pelan + melayang; bisa diputar dengan drag.
 * - `opened` = true: tutup terangkat & berputar lalu memudar, kilau keluar,
 *   lalu `onOpened` dipanggil sekali.
 * - Jika WebGL tidak tersedia / pengguna memilih kurangi gerakan:
 *   `onUnavailable` dipanggil agar modal menampilkan fallback statis.
 */

const COLOR = {
  body: 0x3a4efb,
  ribbon: 0xe3ff3b,
  lid: 0x252943,
  sky: 0x33a4fa,
  white: 0xffffff,
};

const OPEN_DURATION = 1.15; // detik
const PARTICLES = 140;

export default function GiftBox3D({
  opened,
  onOpened,
  onUnavailable,
}: {
  opened: boolean;
  onOpened: () => void;
  onUnavailable: () => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const openedRef = useRef(opened);
  const callbacks = useRef({ onOpened, onUnavailable });

  // Simpan nilai terbaru di ref lewat effect (bukan saat render).
  useLayoutEffect(() => {
    openedRef.current = opened;
    callbacks.current = { onOpened, onUnavailable };
  });

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      callbacks.current.onUnavailable();
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      callbacks.current.onUnavailable();
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.touchAction = "none";
    renderer.domElement.setAttribute("aria-hidden", "true");
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.set(0, 1.7, 6.4);
    camera.lookAt(0, 0.35, 0);

    // Pencahayaan lembut.
    scene.add(new THREE.HemisphereLight(COLOR.white, COLOR.lid, 1.2));
    const key = new THREE.DirectionalLight(COLOR.white, 1.8);
    key.position.set(3, 5, 4);
    scene.add(key);
    const rim = new THREE.DirectionalLight(COLOR.sky, 0.9);
    rim.position.set(-4, 2, -3);
    scene.add(rim);

    // Kumpulkan semua resource agar mudah dibersihkan.
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const geo = <T extends THREE.BufferGeometry>(g: T) => (geometries.push(g), g);
    const mat = <T extends THREE.Material>(m: T) => (materials.push(m), m);

    const bodyMat = mat(new THREE.MeshStandardMaterial({ color: COLOR.body, roughness: 0.45, metalness: 0.1 }));
    const ribbonMat = mat(new THREE.MeshStandardMaterial({ color: COLOR.ribbon, roughness: 0.35, metalness: 0.25 }));
    const lidMat = mat(new THREE.MeshStandardMaterial({ color: COLOR.lid, roughness: 0.5, metalness: 0.1, transparent: true }));
    const lidRibbonMat = mat(new THREE.MeshStandardMaterial({ color: COLOR.ribbon, roughness: 0.35, metalness: 0.25, transparent: true }));

    const gift = new THREE.Group();
    scene.add(gift);

    // Badan kotak (alas di y = -0.65).
    gift.add(new THREE.Mesh(geo(new THREE.BoxGeometry(1.6, 1.3, 1.6)), bodyMat));
    gift.add(new THREE.Mesh(geo(new THREE.BoxGeometry(0.28, 1.32, 1.62)), ribbonMat));
    gift.add(new THREE.Mesh(geo(new THREE.BoxGeometry(1.62, 1.32, 0.28)), ribbonMat));

    // Tutup + pita + simpul.
    const lid = new THREE.Group();
    const LID_Y = 0.65 + 0.16;
    lid.position.y = LID_Y;
    lid.add(new THREE.Mesh(geo(new THREE.BoxGeometry(1.76, 0.32, 1.76)), lidMat));
    lid.add(new THREE.Mesh(geo(new THREE.BoxGeometry(0.3, 0.34, 1.78)), lidRibbonMat));
    lid.add(new THREE.Mesh(geo(new THREE.BoxGeometry(1.78, 0.34, 0.3)), lidRibbonMat));
    const loopGeo = geo(new THREE.TorusGeometry(0.24, 0.075, 14, 36));
    for (const side of [-1, 1]) {
      const loop = new THREE.Mesh(loopGeo, lidRibbonMat);
      loop.position.set(side * 0.2, 0.34, 0);
      loop.rotation.set(Math.PI / 2.4, 0, side * 0.6);
      loop.rotation.y = side * 0.35;
      lid.add(loop);
    }
    gift.add(lid);

    // Bayangan palsu di bawah kotak.
    const shadowMat = mat(new THREE.MeshBasicMaterial({ color: COLOR.lid, transparent: true, opacity: 0.18, depthWrite: false }));
    const shadow = new THREE.Mesh(geo(new THREE.CircleGeometry(1.2, 40)), shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -0.95;
    scene.add(shadow);

    // Partikel kilau yang keluar saat dibuka.
    const pGeo = geo(new THREE.BufferGeometry());
    const positions = new Float32Array(PARTICLES * 3);
    const colors = new Float32Array(PARTICLES * 3);
    const velocities = new Float32Array(PARTICLES * 3);
    const palette = [new THREE.Color(COLOR.ribbon), new THREE.Color(COLOR.white), new THREE.Color(COLOR.sky)];
    for (let i = 0; i < PARTICLES; i++) {
      const c = palette[i % palette.length];
      colors.set([c.r, c.g, c.b], i * 3);
      const a = Math.random() * Math.PI * 2;
      const r = 0.6 + Math.random() * 1.4;
      velocities.set([Math.cos(a) * r, 2.2 + Math.random() * 2.6, Math.sin(a) * r], i * 3);
    }
    pGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    pGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const pMat = mat(
      new THREE.PointsMaterial({ size: 0.09, vertexColors: true, transparent: true, opacity: 0, depthWrite: false }),
    );
    const particles = new THREE.Points(pGeo, pMat);
    particles.position.y = 0.6;
    gift.add(particles);

    // Interaksi drag untuk memutar.
    const drag = { active: false, lastX: 0, lastY: 0, yaw: 0, pitch: 0 };
    const onDown = (e: PointerEvent) => {
      drag.active = true;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
      renderer.domElement.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!drag.active) return;
      drag.yaw += (e.clientX - drag.lastX) * 0.01;
      drag.pitch = THREE.MathUtils.clamp(drag.pitch + (e.clientY - drag.lastY) * 0.006, -0.35, 0.35);
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
    };
    const onUp = () => {
      drag.active = false;
    };
    renderer.domElement.addEventListener("pointerdown", onDown);
    renderer.domElement.addEventListener("pointermove", onMove);
    renderer.domElement.addEventListener("pointerup", onUp);
    renderer.domElement.addEventListener("pointercancel", onUp);

    const resize = () => {
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    resize();

    let lastFrame = performance.now(); // pengganti THREE.Clock (usang di three r18x)
    let raf = 0;
    let t = 0;
    let openT = -1; // -1 = belum mulai membuka
    let reported = false;
    let spin = 0;

    const tick = () => {
      raf = requestAnimationFrame(tick);
      const frameNow = performance.now();
      const dt = Math.min((frameNow - lastFrame) / 1000, 0.05);
      lastFrame = frameNow;
      t += dt;

      // Putaran & melayang (melambat setelah terbuka).
      spin += dt * (openT < 0 ? 0.55 : 0.2);
      gift.rotation.y = spin + drag.yaw;
      gift.rotation.x = THREE.MathUtils.lerp(gift.rotation.x, drag.pitch, 0.12);
      gift.position.y = Math.sin(t * 1.6) * 0.08;
      shadow.scale.setScalar(1 - gift.position.y * 0.6);

      if (openedRef.current && openT < 0) openT = 0;

      if (openT >= 0) {
        openT += dt;
        const p = Math.min(1, openT / OPEN_DURATION);
        const ease = 1 - Math.pow(1 - p, 3);
        lid.position.y = LID_Y + ease * 2.4;
        lid.rotation.z = ease * 0.9;
        lid.rotation.x = -ease * 0.5;
        const fade = 1 - Math.max(0, (p - 0.55) / 0.45);
        lidMat.opacity = fade;
        lidRibbonMat.opacity = fade;
        lid.visible = fade > 0.01;

        // Kotak sedikit "memantul" saat tutup terlepas.
        const bounce = p < 0.25 ? Math.sin((p / 0.25) * Math.PI) * 0.08 : 0;
        gift.scale.set(1 + bounce, 1 - bounce, 1 + bounce);

        // Kilau menyembur ke atas lalu jatuh pelan.
        const st = Math.max(0, openT - 0.15);
        pMat.opacity = st > 0 ? Math.max(0, 1 - st / 2.4) : 0;
        for (let i = 0; i < PARTICLES; i++) {
          const k = i * 3;
          positions[k] = velocities[k] * st;
          positions[k + 1] = velocities[k + 1] * st - 1.6 * st * st;
          positions[k + 2] = velocities[k + 2] * st;
        }
        pGeo.attributes.position.needsUpdate = true;

        if (!reported && openT >= OPEN_DURATION + 0.1) {
          reported = true;
          callbacks.current.onOpened();
        }
      }

      renderer.render(scene, camera);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onDown);
      renderer.domElement.removeEventListener("pointermove", onMove);
      renderer.domElement.removeEventListener("pointerup", onUp);
      renderer.domElement.removeEventListener("pointercancel", onUp);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={hostRef} className="absolute inset-0 cursor-grab active:cursor-grabbing" />;
}
