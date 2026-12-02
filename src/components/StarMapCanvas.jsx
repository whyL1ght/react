import { useEffect, useRef, useState } from "react";
import { useI18n } from "../context/I18nContext";

export const TYPE_COLORS = {
  Terrestrial: "#5fcf8a",
  "Super-Earth": "#4aa3ff",
  "Neptune-like": "#9a7bff",
  "Gas giant": "#ffb454",
};

// colors of the flight planner: how big is the chance of success
export const CHANCE_COLORS = {
  high: "#3ecf8e",
  mid: "#ffd34e",
  low: "#ff6b6b",
  far: "#6b7280", // the ship cannot fly there
};

export function chanceLevel(flight) {
  if (!flight || !flight.canFly) return "far";
  if (flight.chance >= 0.7) return "high";
  if (flight.chance >= 0.4) return "mid";
  return "low";
}

const SIZE = 1000; // the SVG is 1000 x 1000 units, Earth is in the center
const CENTER = SIZE / 2;
const MAP_RADIUS = 440; // radius of the outer ring in units
const MAX_DISTANCE = 800; // light years at the outer ring
const RINGS = [200, 400, 600, 800];
const MIN_ZOOM = 0.6;
const MAX_ZOOM = 8;

// position of a planet: the distance gives the radius, the angle is from the service
function toXY(point) {
  const r = (point.distanceLy / MAX_DISTANCE) * MAP_RADIUS;
  return [Math.cos(point.angle) * r, Math.sin(point.angle) * r];
}

// zoom around the point (px, py), which is given relative to the center
function zoomAt(view, factor, px, py) {
  const k = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, view.k * factor));
  const ratio = k / view.k;
  return { k, x: px - (px - view.x) * ratio, y: py - (py - view.y) * ratio };
}

// Interactive map drawn with SVG: zoom with the wheel or buttons, move by dragging
// rangeLy and flights are used only by the planner: the range circle and the result of evaluateFlight for every planet
export default function StarMapCanvas({ points, selectedId, favoriteIds, onSelect, rangeLy = null, flights = null }) {
  const { t } = useI18n();
  const svgRef = useRef(null);
  const dragRef = useRef(null);
  const movedRef = useRef(false);
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });

  // the wheel listener must not be passive, otherwise the page scrolls while we zoom
  useEffect(() => {
    const svg = svgRef.current;

    function handleWheel(e) {
      e.preventDefault();
      const rect = svg.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / rect.width) * SIZE - CENTER;
      const py = ((e.clientY - rect.top) / rect.height) * SIZE - CENTER;
      setView((v) => zoomAt(v, e.deltaY < 0 ? 1.15 : 1 / 1.15, px, py));
    }

    svg.addEventListener("wheel", handleWheel, { passive: false });
    return () => svg.removeEventListener("wheel", handleWheel);
  }, []);

  function handlePointerDown(e) {
    dragRef.current = { startX: e.clientX, startY: e.clientY, x: view.x, y: view.y };
    movedRef.current = false;
  }

  function handlePointerMove(e) {
    const drag = dragRef.current;
    if (!drag) return;
    const rect = svgRef.current.getBoundingClientRect();
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.abs(dx) + Math.abs(dy) > 4) movedRef.current = true;
    const scale = SIZE / rect.width;
    setView((v) => ({ ...v, x: drag.x + dx * scale, y: drag.y + dy * scale }));
  }

  function stopDrag() {
    dragRef.current = null;
  }

  function handleSelect(id) {
    if (movedRef.current) return; // it was a drag, not a click
    onSelect(id);
  }

  // sizes are divided by the zoom, so the points do not become huge when we zoom in
  const unit = 1 / Math.sqrt(view.k);

  return (
    <div className="starmap-wrap">
      <svg
        ref={svgRef}
        className="starmap"
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        role="group"
        aria-label={t("map.canvasLabel")}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={stopDrag}
        onPointerLeave={stopDrag}
      >
        <g transform={`translate(${CENTER + view.x} ${CENTER + view.y}) scale(${view.k})`}>
          {RINGS.map((ly) => {
            const r = (ly / MAX_DISTANCE) * MAP_RADIUS;
            return (
              <g key={ly}>
                <circle r={r} className="map-ring" vectorEffect="non-scaling-stroke" />
                <text y={-r - 4 * unit} textAnchor="middle" className="map-ring-label" fontSize={12 * unit}>
                  {ly} {t("unit.ly")}
                </text>
              </g>
            );
          })}

          {rangeLy !== null && (
            <circle r={(rangeLy / MAX_DISTANCE) * MAP_RADIUS} className="map-range" vectorEffect="non-scaling-stroke" />
          )}

          <circle r={7 * unit} fill="#4aa3ff" stroke="#fff" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          <text y={22 * unit} textAnchor="middle" className="map-earth-label" fontSize={13 * unit}>
            {t("map.earth")}
          </text>

          {points.map((p) => {
            const [x, y] = toXY(p);
            const size = (3 + (Math.min(p.radiusEarth, 14) / 14) * 5) * unit;
            const selected = p.id === selectedId;
            const favorite = favoriteIds.includes(p.id);
            const level = flights ? chanceLevel(flights.get(p.id)) : null;

            return (
              <g
                key={p.id}
                transform={`translate(${x} ${y})`}
                className="map-point"
                tabIndex={0}
                role="button"
                aria-pressed={selected}
                aria-label={t("map.pointLabel", {
                  name: p.name,
                  type: t(`type.${p.type}`),
                  distance: p.distanceLy,
                })}
                onClick={() => handleSelect(p.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelect(p.id);
                  }
                }}
              >
                <circle r={size + 6 * unit} className="map-focus" vectorEffect="non-scaling-stroke" />
                {p.habitable && (
                  <circle r={size + 3 * unit} fill="none" stroke="#3ecf8e" strokeWidth="2" vectorEffect="non-scaling-stroke" />
                )}
                {favorite && (
                  <circle r={size + 5.5 * unit} fill="none" stroke="#ffd34e" strokeWidth="2" vectorEffect="non-scaling-stroke" />
                )}
                <circle r={size} fill={level ? CHANCE_COLORS[level] : TYPE_COLORS[p.type]} opacity={level === "far" ? 0.45 : 1} />
                {selected && (
                  <>
                    <circle r={size + 9 * unit} fill="none" stroke="#fff" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
                    <text y={-(size + 14 * unit)} textAnchor="middle" className="map-selected-label" fontSize={13 * unit}>
                      {p.name}
                    </text>
                  </>
                )}
              </g>
            );
          })}
        </g>
      </svg>

      <div className="map-controls">
        <button className="icon-btn" onClick={() => setView((v) => zoomAt(v, 1.4, 0, 0))} aria-label={t("map.zoomIn")}>
          +
        </button>
        <button className="icon-btn" onClick={() => setView((v) => zoomAt(v, 1 / 1.4, 0, 0))} aria-label={t("map.zoomOut")}>
          −
        </button>
        <button className="icon-btn" onClick={() => setView({ x: 0, y: 0, k: 1 })} aria-label={t("map.zoomReset")} title={t("map.zoomReset")}>
          ⟲
        </button>
      </div>
    </div>
  );
}
