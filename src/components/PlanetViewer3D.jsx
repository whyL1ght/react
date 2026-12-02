import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useI18n } from "../context/I18nContext";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

const HEIGHT = 340;
const MAX_MOONS = 6;

// small random generator with a seed, so the same planet always looks the same
function seededRandom(seed) {
  let s = seed * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

// Draws the surface of the planet on a canvas. Colors depend on type and temperature.
function createTexture(planet) {
  const rand = seededRandom(planet.id);
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  const gas = planet.type === "Gas giant" || planet.type === "Neptune-like";

  if (gas) {
    // horizontal bands
    const palette =
      planet.type === "Gas giant"
        ? ["#c4742a", "#e8b77a", "#f4dcb0", "#a85a1e", "#d99a58"]
        : ["#3f5fc0", "#5a7fe0", "#7d62d6", "#2e4a9e", "#6a8fe8"];
    let y = 0;
    while (y < canvas.height) {
      const h = 10 + rand() * 30;
      ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
      ctx.fillRect(0, y, canvas.width, h);
      y += h;
    }
    // storms
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.05 + rand() * 0.12})`;
      ctx.beginPath();
      ctx.ellipse(rand() * 512, rand() * 256, 15 + rand() * 40, 4 + rand() * 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // rocky planet: hot, cold or normal
    let sea = "#2b6fb3";
    let land = ["#3a8f5c", "#7a9a4a", "#9a7b4f"];
    if (planet.temperatureK > 600) {
      sea = "#5a1f12";
      land = ["#c2410c", "#f97316", "#7c2d12"];
    } else if (planet.temperatureK < 200) {
      sea = "#bcd7ee";
      land = ["#ffffff", "#dbeafe", "#93c5fd"];
    }
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 55; i++) {
      ctx.fillStyle = land[Math.floor(rand() * land.length)];
      ctx.beginPath();
      ctx.ellipse(rand() * 512, rand() * 256, 10 + rand() * 45, 6 + rand() * 25, rand() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // clouds only if there is an atmosphere
    if (planet.atmosphere !== "None") {
      for (let i = 0; i < 30; i++) {
        ctx.fillStyle = `rgba(255,255,255,${0.08 + rand() * 0.15})`;
        ctx.beginPath();
        ctx.ellipse(rand() * 512, rand() * 256, 20 + rand() * 50, 3 + rand() * 8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function glowColor(planet) {
  if (planet.temperatureK > 600) return 0xff7a3d;
  if (planet.type === "Gas giant") return 0xffc78a;
  if (planet.type === "Neptune-like") return 0x7d9cff;
  return 0x6ab7ff;
}

// 3D model of a planet: surface, atmosphere glow, ring (gas giants) and moons
export default function PlanetViewer3D({ planet }) {
  const { t } = useI18n();
  const containerRef = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setFailed(true); // WebGL is not available
      return;
    }

    const width = container.clientWidth;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, HEIGHT);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / HEIGHT, 0.1, 100);
    camera.position.set(0, 1, 5);

    scene.add(new THREE.AmbientLight(0x6070a0, 0.8));
    const sun = new THREE.DirectionalLight(0xffffff, 2.4);
    sun.position.set(5, 3, 5);
    scene.add(sun);

    // size depends on the real radius of the planet
    const radius = 0.9 + (Math.min(planet.radiusEarth, 14) / 14) * 0.7;

    const body = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 64, 64),
      new THREE.MeshStandardMaterial({ map: createTexture(planet), roughness: 0.9 }),
    );
    scene.add(body);

    if (planet.atmosphere !== "None") {
      const glow = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 1.06, 48, 48),
        new THREE.MeshBasicMaterial({
          color: glowColor(planet),
          transparent: true,
          opacity: 0.18,
          side: THREE.BackSide,
        }),
      );
      scene.add(glow);
    }

    if (planet.type === "Gas giant") {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(radius * 1.4, radius * 2.1, 96),
        new THREE.MeshBasicMaterial({
          color: 0xd9b98a,
          transparent: true,
          opacity: 0.5,
          side: THREE.DoubleSide,
        }),
      );
      ring.rotation.x = Math.PI / 2 - 0.5; // tilted so the ring is visible from the camera
      scene.add(ring);
    }

    // moons fly around the planet
    const moons = [];
    const moonCount = Math.min(planet.moons, MAX_MOONS);
    for (let i = 0; i < moonCount; i++) {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.07 + (i % 3) * 0.03, 24, 24),
        new THREE.MeshStandardMaterial({ color: 0xb8b8c8, roughness: 1 }),
      );
      scene.add(mesh);
      moons.push({ mesh, orbit: radius * 1.6 + i * 0.3, speed: 0.6 - i * 0.07, angle: i * 1.7 });
    }

    // background stars
    const starPositions = [];
    for (let i = 0; i < 500; i++) {
      const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5);
      starPositions.push(...v.normalize().multiplyScalar(25 + Math.random() * 15).toArray());
    }
    const starGeometry = new THREE.BufferGeometry();
    starGeometry.setAttribute("position", new THREE.Float32BufferAttribute(starPositions, 3));
    scene.add(new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: 0xffffff, size: 0.1 })));

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 2.5;
    controls.maxDistance = 9;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const clock = new THREE.Clock();
    let frameId;

    function animate() {
      frameId = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      if (!reduceMotion) {
        body.rotation.y += delta * 0.2;
        moons.forEach((moon) => {
          moon.angle += delta * moon.speed;
          moon.mesh.position.set(
            Math.cos(moon.angle) * moon.orbit,
            Math.sin(moon.angle) * moon.orbit * 0.15,
            Math.sin(moon.angle) * moon.orbit,
          );
        });
      }
      controls.update();
      renderer.render(scene, camera);
    }
    animate();

    // keep the right size when the window changes
    const observer = new ResizeObserver(() => {
      const w = container.clientWidth;
      renderer.setSize(w, HEIGHT);
      camera.aspect = w / HEIGHT;
      camera.updateProjectionMatrix();
    });
    observer.observe(container);

    // cleanup: free the GPU memory when the page is closed
    return () => {
      cancelAnimationFrame(frameId);
      observer.disconnect();
      controls.dispose();
      scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) {
          if (object.material.map) object.material.map.dispose();
          object.material.dispose();
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [planet]);

  if (failed) {
    return <p className="empty">{t("viewer.unsupported")}</p>;
  }

  return (
    <div>
      <div
        ref={containerRef}
        className="viewer3d"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={t("viewer.label", { name: planet.name })}
      />
      <small>
        {t("viewer.hint")}{" "}
        {planet.moons > MAX_MOONS
          ? t("viewer.moonsLimited", { shown: MAX_MOONS, count: planet.moons })
          : t("viewer.moons", { count: planet.moons })}
      </small>
    </div>
  );
}
