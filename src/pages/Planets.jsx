import { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useI18n } from "../context/I18nContext";
import useDebounce from "../hooks/useDebounce";
import useFetch from "../hooks/useFetch";
import { getPlanets } from "../services/planetsService";
import PlanetFilters from "../components/PlanetFilters";
import PlanetCard from "../components/PlanetCard";
import Pagination from "../components/Pagination";
import Loader from "../components/Loader";
import ErrorMessage from "../components/ErrorMessage";

export default function Planets() {
  const { t } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();

  // all values are taken from the URL
  const query = useMemo(
    () => ({
      q: searchParams.get("q") || "",
      type: searchParams.get("type") || "",
      method: searchParams.get("method") || "",
      atmosphere: searchParams.get("atmosphere") || "",
      habitable: searchParams.get("habitable") || "",
      maxDistance: searchParams.get("maxDistance") || "",
      minYear: searchParams.get("minYear") || "",
      sortBy: searchParams.get("sortBy") || "name",
      order: searchParams.get("order") || "asc",
      page: Number(searchParams.get("page")) || 1,
      pageSize: Number(searchParams.get("pageSize")) || 12,
    }),
    [searchParams],
  );

  // the search input keeps its own text, and it goes to the URL with a delay (debounce)
  const [searchText, setSearchText] = useState(query.q);
  const debouncedSearch = useDebounce(searchText, 500);

  useEffect(() => {
    if (debouncedSearch !== query.q) {
      updateParams({ q: debouncedSearch, page: "" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  // if q in the URL was changed from outside (back button), update the input
  useEffect(() => {
    if (query.q !== debouncedSearch) setSearchText(query.q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query.q]);

  function updateParams(changes) {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      Object.entries(changes).forEach(([key, value]) => {
        if (value === "" || value === null) next.delete(key);
        else next.set(key, value);
      });
      return next;
    });
  }

  function handleFilterChange(key, value) {
    if (key === "sort")
      updateParams({ sortBy: value.sortBy, order: value.order, page: "" });
    else updateParams({ [key]: value, page: "" });
  }

  function handleReset() {
    setSearchText("");
    setSearchParams({});
  }

  // the request is sent only when the URL parameters change
  const { data, loading, error, reload } = useFetch(
    () => getPlanets(query),
    [searchParams.toString()],
  );

  return (
    <div>
      <h1>{t("planets.title")}</h1>
      <PlanetFilters
        values={query}
        searchText={searchText}
        onSearchChange={setSearchText}
        onChange={handleFilterChange}
        onReset={handleReset}
      />

      {error && <ErrorMessage message={error} onRetry={reload} />}
      {loading && !data && <Loader text={t("planets.loading")} />}

      {data && (
        <div className={loading ? "dim" : ""}>
          <p className="result-count">{t("planets.found", { count: data.total })}</p>

          {data.items.length === 0 ? (
            <p className="empty">{t("planets.empty")}</p>
          ) : (
            <div className="grid">
              {data.items.map((planet) => (
                <PlanetCard key={planet.id} planet={planet} />
              ))}
            </div>
          )}

          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            pageSize={data.pageSize}
            onPageChange={(page) => updateParams({ page: String(page) })}
            onPageSizeChange={(size) =>
              updateParams({ pageSize: size, page: "" })
            }
          />
        </div>
      )}
    </div>
  );
}
