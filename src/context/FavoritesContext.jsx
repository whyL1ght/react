import { createContext, useContext } from "react";
import { useAuth } from "./AuthContext";
import useFavoritesState from "../hooks/useFavoritesState";

const FavoritesContext = createContext(null);

export function FavoritesProvider({ children }) {
  const { user } = useAuth();
  const favorites = useFavoritesState(user ? user.uid : "guest");

  return (
    <FavoritesContext.Provider value={favorites}>
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites() {
  return useContext(FavoritesContext);
}
