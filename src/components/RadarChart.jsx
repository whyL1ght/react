import { useI18n } from "../context/I18nContext";
import { METRICS, normalize } from "../utils/compare";

export const COMPARE_COLORS = ["#7c5cff", "#4cc9f0", "#ffb454"];

const SIZE = 340;
const CENTER = SIZE / 2;
const RADIUS = 110;

// point on the chart: axis index and value from 0 to 1
function point(index, value) {
  const angle = (Math.PI * 2 * index) / METRICS.length - Math.PI / 2;
  return [CENTER + Math.cos(angle) * RADIUS * value, CENTER + Math.sin(angle) * RADIUS * value];
}

const toPoints = (list) => list.map(([x, y]) => `${x},${y}`).join(" ");

// Radar chart drawn with SVG. Every axis is scaled to the biggest value in the group.
export default function RadarChart({ planets }) {
  const { t } = useI18n();

  return (
    <svg
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      className="radar"
      role="img"
      aria-label={t("compare.radarLabel", { names: planets.map((p) => p.name).join(", ") })}
    >
      {[0.25, 0.5, 0.75, 1].map((level) => (
        <polygon
          key={level}
          points={toPoints(METRICS.map((_, i) => point(i, level)))}
          className="radar-grid"
        />
      ))}

      {METRICS.map((metric, i) => {
        const [x, y] = point(i, 1);
        const [lx, ly] = point(i, 1.22);
        return (
          <g key={metric.key}>
            <line x1={CENTER} y1={CENTER} x2={x} y2={y} className="radar-grid" />
            <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" className="radar-label">
              {t(metric.labelKey)}
            </text>
          </g>
        );
      })}

      {planets.map((planet, index) => (
        <polygon
          key={planet.id}
          points={toPoints(
            METRICS.map((metric, i) => point(i, normalize(planets, metric.key, planet[metric.key]))),
          )}
          fill={COMPARE_COLORS[index]}
          fillOpacity="0.2"
          stroke={COMPARE_COLORS[index]}
          strokeWidth="2"
        />
      ))}
    </svg>
  );
}
