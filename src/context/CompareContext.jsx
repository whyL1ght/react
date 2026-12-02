import { createContext, useContext, useState, useCallback, useMemo } from "react";
import { MAX_COMPARE } from "../utils/compare";

const CompareContext = createContext(null);

// Global state: planets that the user selected for comparison
export function CompareProvider({ children }) {
  const [ids, setIds] = useState([]);

  const toggle = useCallback((planetId) => {
    setIds((prev) => {
      if (prev.includes(planetId)) return prev.filter((id) => id !== planetId);
      if (prev.length >= MAX_COMPARE) return prev;
      return [...prev, planetId];
    });
  }, []);

  const clear = useCallback(() => setIds([]), []);

  const value = useMemo(
    () => ({
      ids,
      toggle,
      clear,
      isSelected: (planetId) => ids.includes(planetId),
      isFull: ids.length >= MAX_COMPARE,
    }),
    [ids, toggle, clear],
  );

  return (
    <CompareContext.Provider value={value}>{children}</CompareContext.Provider>
  );
}

export function useCompare() {
  return useContext(CompareContext);
}
