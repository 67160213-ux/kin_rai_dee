import React, { createContext, useContext, useState } from 'react';
import { FilterState } from '../types';

export type VehicleType = 'all' | 'walk' | 'bike' | 'car';

interface FilterContextType {
  filters: FilterState;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  updateFilter: <K extends keyof FilterState>(key: K, value: FilterState[K]) => void;
  setVehicle: (vehicle: VehicleType) => void;
  setBudgetRange: (min?: number, max?: number) => void;
  resetFilters: () => void;
}

const defaultFilters: FilterState = {
  category: 'all',
  budget: 'no_limit',
  minPrice: undefined,
  maxPrice: undefined,
  distance: 5,
  minRating: 0,
  openNow: false,
  hasParking: false,
  popularOnly: false,
  lateNight: false,
  mode: 'fair',
  vehicle: 'all',
};

const FilterContext = createContext<FilterContextType | undefined>(undefined);

export const FilterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [filters, setFilters] = useState<FilterState>(defaultFilters);

  const updateFilter = <K extends keyof FilterState>(key: K, value: FilterState[K]) => {
    setFilters((prev) => {
      // If setting budget to non-custom preset, clear minPrice and maxPrice
      if (key === 'budget' && value !== 'custom') {
        let max: number | undefined;
        if (value === 'under_50') max = 50;
        else if (value === 'under_100') max = 100;
        else if (value === 'under_200') max = 200;
        else if (value === 'under_300') max = 300;
        return { ...prev, budget: value as string, minPrice: undefined, maxPrice: max };
      }
      return { ...prev, [key]: value };
    });
  };

  const setBudgetRange = (min?: number, max?: number) => {
    setFilters((prev) => ({
      ...prev,
      budget: (min !== undefined && min > 0) || (max !== undefined && max < 500) ? 'custom' : 'no_limit',
      minPrice: min,
      maxPrice: max,
    }));
  };

  const setVehicle = (vehicle: VehicleType) => {
    setFilters((prev) => {
      // If clicking the active vehicle, toggle back to 'all'
      if (prev.vehicle === vehicle && vehicle !== 'all') {
        return { ...prev, vehicle: 'all', hasParking: false };
      }
      if (vehicle === 'walk') {
        return { ...prev, vehicle: 'walk', distance: 0.8, hasParking: false };
      } else if (vehicle === 'bike') {
        return { ...prev, vehicle: 'bike', distance: 3, hasParking: false };
      } else if (vehicle === 'car') {
        return { ...prev, vehicle: 'car', distance: Math.max(prev.distance, 5), hasParking: true };
      } else {
        return { ...prev, vehicle: 'all' };
      }
    });
  };

  const resetFilters = () => {
    setFilters(defaultFilters);
  };

  return (
    <FilterContext.Provider value={{ filters, setFilters, updateFilter, setVehicle, setBudgetRange, resetFilters }}>
      {children}
    </FilterContext.Provider>
  );
};

export const useFilter = () => {
  const context = useContext(FilterContext);
  if (!context) throw new Error('useFilter must be used within a FilterProvider');
  return context;
};

