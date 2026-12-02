import { useState, useEffect, useCallback } from "react";
import {
  getFavorites,
  addFavorite,
  removeFavorite,
} from "../services/favoritesService";

export default function useFavoritesState(ownerId) {
  const [ids, setIds] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    getFavorites(ownerId).then((list) => {
      if (!ignore) {
        setIds(list);
        setLoading(false);
      }
    });
    return () => {
      ignore = true;
    };
  }, [ownerId]);

  const isFavorite = useCallback((planetId) => ids.includes(planetId), [ids]);

  const toggleFavorite = useCallback(
    async (planetId) => {
      const list = ids.includes(planetId)
        ? await removeFavorite(ownerId, planetId)
        : await addFavorite(ownerId, planetId);
      setIds(list);
    },
    [ids, ownerId],
  );

  return { ids, loading, isFavorite, toggleFavorite };
}
