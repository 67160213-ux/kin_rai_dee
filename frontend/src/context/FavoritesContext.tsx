import React, { createContext, useContext, useState, useEffect } from 'react';
import { Restaurant } from '../types';

interface FavoritesContextType {
  favorites: Restaurant[];
  isFavorite: (placeId: string) => boolean;
  toggleFavorite: (restaurant: Restaurant) => void;
  isLoading: boolean;
}

const FavoritesContext = createContext<FavoritesContextType | undefined>(undefined);

export const FavoritesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [favorites, setFavorites] = useState<Restaurant[]>(() => {
    try {
      const saved = localStorage.getItem('kinraidee_guest_favorites');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isLoading, setIsLoading] = useState(false);

  // Save favorites to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('kinraidee_guest_favorites', JSON.stringify(favorites));
    } catch (err) {
      console.error('Failed to save favorites to localStorage:', err);
    }
  }, [favorites]);

  const isFavorite = (placeId: string) => {
    return favorites.some((r) => r.place_id === placeId);
  };

  const toggleFavorite = (restaurant: Restaurant) => {
    const exists = isFavorite(restaurant.place_id);
    if (exists) {
      setFavorites((prev) => prev.filter((r) => r.place_id !== restaurant.place_id));
    } else {
      setFavorites((prev) => [restaurant, ...prev]);
    }
  };

  return (
    <FavoritesContext.Provider value={{ favorites, isFavorite, toggleFavorite, isLoading }}>
      {children}
    </FavoritesContext.Provider>
  );
};

export const useFavorites = () => {
  const context = useContext(FavoritesContext);
  if (!context) throw new Error('useFavorites must be used within a FavoritesProvider');
  return context;
};
