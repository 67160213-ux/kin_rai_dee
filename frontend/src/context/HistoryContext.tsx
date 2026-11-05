import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Restaurant } from '../types';

export interface LocalHistoryItem {
  id: string;
  restaurant: Restaurant;
  timestamp: string;
  mode: 'fair' | 'smart';
  filters?: {
    category?: string;
    distance?: number;
    budget?: string;
  };
}

interface HistoryContextType {
  history: LocalHistoryItem[];
  addHistory: (restaurant: Restaurant, mode: 'fair' | 'smart', filters?: any) => void;
  removeHistoryItem: (id: string) => void;
  clearHistory: () => void;
}

const STORAGE_KEY = 'kin_rai_dee_guest_history';
const MAX_HISTORY = 30;

const HistoryContext = createContext<HistoryContextType | undefined>(undefined);

export const HistoryProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [history, setHistory] = useState<LocalHistoryItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.warn('Failed to parse history from localStorage:', e);
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    } catch (e) {
      console.warn('Failed to save history to localStorage:', e);
    }
  }, [history]);

  const addHistory = (restaurant: Restaurant, mode: 'fair' | 'smart', filters?: any) => {
    const newItem: LocalHistoryItem = {
      id: `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      restaurant,
      timestamp: new Date().toISOString(),
      mode,
      filters,
    };
    setHistory((prev) => [newItem, ...prev.slice(0, MAX_HISTORY - 1)]);
  };

  const removeHistoryItem = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const clearHistory = () => {
    setHistory([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
  };

  return (
    <HistoryContext.Provider value={{ history, addHistory, removeHistoryItem, clearHistory }}>
      {children}
    </HistoryContext.Provider>
  );
};

export const useHistory = () => {
  const context = useContext(HistoryContext);
  if (!context) {
    throw new Error('useHistory must be used within a HistoryProvider');
  }
  return context;
};

