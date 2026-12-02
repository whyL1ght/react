import { useI18n } from "../context/I18nContext";
import {
  PLANET_TYPES,
  DISCOVERY_METHODS,
  ATMOSPHERES,
} from "../services/planetsService";

const SORT_OPTIONS = [
  { value: "name:asc", labelKey: "sort.nameAsc" },
  { value: "name:desc", labelKey: "sort.nameDesc" },
  { value: "distanceLy:asc", labelKey: "sort.distanceAsc" },
  { value: "distanceLy:desc", labelKey: "sort.distanceDesc" },
  { value: "radiusEarth:desc", labelKey: "sort.radiusDesc" },
  { value: "discoveryYear:desc", labelKey: "sort.yearDesc" },
];

// Filters form. The values come from the URL, changes go up through onChange(key, value).
// Option values stay in English (they are used in the URL and in the API), only the texts are translated.
export default function PlanetFilters({
  values,
  searchText,
  onSearchChange,
  onChange,
  onReset,
}) {
  const { t } = useI18n();

  return (
    <div className="filters">
      <input
        type="search"
        placeholder={t("filters.search")}
        value={searchText}
        onChange={(e) => onSearchChange(e.target.value)}
        aria-label={t("filters.searchAria")}
      />

      <select
        value={values.type}
        onChange={(e) => onChange("type", e.target.value)}
        aria-label={t("filters.type")}
      >
        <option value="">{t("filters.allTypes")}</option>
        {PLANET_TYPES.map((type) => (
          <option key={type} value={type}>
            {t(`type.${type}`)}
          </option>
        ))}
      </select>

      <select
        value={values.method}
        onChange={(e) => onChange("method", e.target.value)}
        aria-label={t("filters.method")}
      >
        <option value="">{t("filters.anyMethod")}</option>
        {DISCOVERY_METHODS.map((m) => (
          <option key={m} value={m}>
            {t(`method.${m}`)}
          </option>
        ))}
      </select>

      <select
        value={values.atmosphere}
        onChange={(e) => onChange("atmosphere", e.target.value)}
        aria-label={t("filters.atmosphere")}
      >
        <option value="">{t("filters.anyAtmosphere")}</option>
        {ATMOSPHERES.map((a) => (
          <option key={a} value={a}>
            {t(`atmosphere.${a}`)}
          </option>
        ))}
      </select>

      <select
        value={values.maxDistance}
        onChange={(e) => onChange("maxDistance", e.target.value)}
        aria-label={t("filters.distance")}
      >
        <option value="">{t("filters.anyDistance")}</option>
        {[50, 200, 500].map((n) => (
          <option key={n} value={n}>
            {t("filters.upTo", { n })}
          </option>
        ))}
      </select>

      <select
        value={values.minYear}
        onChange={(e) => onChange("minYear", e.target.value)}
        aria-label={t("filters.year")}
      >
        <option value="">{t("filters.anyYear")}</option>
        {[2000, 2010, 2020].map((year) => (
          <option key={year} value={year}>
            {t("filters.since", { year })}
          </option>
        ))}
      </select>

      <label className="checkbox">
        <input
          type="checkbox"
          checked={values.habitable === "true"}
          onChange={(e) =>
            onChange("habitable", e.target.checked ? "true" : "")
          }
        />
        {t("filters.habitableOnly")}
      </label>

      <select
        value={`${values.sortBy}:${values.order}`}
        onChange={(e) => {
          const [sortBy, order] = e.target.value.split(":");
          onChange("sort", { sortBy, order });
        }}
        aria-label={t("filters.sort")}
      >
        {SORT_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {t(o.labelKey)}
          </option>
        ))}
      </select>

      <button className="btn btn-small" onClick={onReset}>
        {t("common.reset")}
      </button>
    </div>
  );
}
