import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { favoritesService } from "../services/api";
import { useAuth } from "./AuthContext";

const STORAGE_KEY = "groomupFavorites";
const FavoritesContext = createContext(null);

const readStoredFavorites = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const FavoritesProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [favorites, setFavorites] = useState(readStoredFavorites);
  const [loading, setLoading] = useState(false);

  const persistLocal = useCallback((items) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  // Sync with backend when authenticated
  useEffect(() => {
    let active = true;
    if (!isAuthenticated) {
      setFavorites(readStoredFavorites());
      return;
    }

    const syncFavorites = async () => {
      setLoading(true);
      try {
        const remote = await favoritesService.getFavorites();
        if (!active) return;
        const local = readStoredFavorites();
        const remoteIds = new Set(remote.map((item) => Number(item.id)));
        const missingLocal = local.filter((item) => item?.id && !remoteIds.has(Number(item.id)));

        if (missingLocal.length > 0) {
          for (const item of missingLocal) {
            try {
              await favoritesService.addFavorite(item.id);
            } catch {
              // Skip invalid or deleted products
            }
          }
          const refreshed = await favoritesService.getFavorites();
          if (active) {
            setFavorites(refreshed);
            persistLocal(refreshed);
          }
        } else {
          setFavorites(remote);
          persistLocal(remote);
        }
      } catch {
        // Keep local favorites if backend is unreachable
      } finally {
        if (active) setLoading(false);
      }
    };

    syncFavorites();
    return () => {
      active = false;
    };
  }, [isAuthenticated, persistLocal]);

  const isFavorite = useCallback(
    (productId) => {
      const targetId = Number(productId);
      return favorites.some((item) => Number(item?.id ?? item?.productId) === targetId);
    },
    [favorites]
  );

  const toggleFavorite = useCallback(
    async (product) => {
      const productId = Number(product?.id ?? product?.productId);
      if (!Number.isFinite(productId)) return;

      const exists = favorites.some((item) => Number(item?.id ?? item?.productId) === productId);
      const next = exists
        ? favorites.filter((item) => Number(item?.id ?? item?.productId) !== productId)
        : [product, ...favorites];

      // Optimistic update
      setFavorites(next);
      persistLocal(next);

      if (isAuthenticated) {
        try {
          const updated = exists
            ? await favoritesService.removeFavorite(productId)
            : await favoritesService.addFavorite(productId);
          if (Array.isArray(updated)) {
            setFavorites(updated);
            persistLocal(updated);
          }
        } catch {
          // Keep optimistic state on transient error
        }
      }
    },
    [favorites, isAuthenticated, persistLocal]
  );

  const removeFavorite = useCallback(
    async (productId) => {
      const targetId = Number(productId);
      const next = favorites.filter((item) => Number(item?.id ?? item?.productId) !== targetId);
      setFavorites(next);
      persistLocal(next);

      if (isAuthenticated) {
        try {
          const updated = await favoritesService.removeFavorite(targetId);
          if (Array.isArray(updated)) {
            setFavorites(updated);
            persistLocal(updated);
          }
        } catch {
          // Ignore transient error
        }
      }
    },
    [favorites, isAuthenticated, persistLocal]
  );

  return (
    <FavoritesContext.Provider
      value={{
        favorites,
        favoritesCount: favorites.length,
        loading,
        isFavorite,
        toggleFavorite,
        removeFavorite,
      }}
    >
      {children}
    </FavoritesContext.Provider>
  );
};

export const useFavorites = () => {
  const ctx = useContext(FavoritesContext);
  if (!ctx) {
    throw new Error("useFavorites must be used within a FavoritesProvider");
  }
  return ctx;
};
