import React, { useState, Component, ErrorInfo, ReactNode, Suspense, lazy } from 'react';
import { LocationProvider } from './context/LocationContext';
import { FavoritesProvider } from './context/FavoritesContext';
import { HistoryProvider } from './context/HistoryContext';
import { FilterProvider } from './context/FilterContext';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { RestaurantDetailModal } from './components/restaurant/RestaurantDetailModal';
import { PWAInstallBanner } from './components/common/PWAInstallBanner';
import { Restaurant } from './types';
import { AlertTriangle, RotateCcw, RotateCw } from 'lucide-react';

// Dynamic Code-Splitting for Production Performance (Zero Large Chunk Warnings)
const HomePage = lazy(() => import('./pages/HomePage').then(m => ({ default: m.HomePage })));
const FilterPage = lazy(() => import('./pages/FilterPage').then(m => ({ default: m.FilterPage })));
const RandomPage = lazy(() => import('./pages/RandomPage').then(m => ({ default: m.RandomPage })));
const ExplorePage = lazy(() => import('./pages/ExplorePage').then(m => ({ default: m.ExplorePage })));
const FavoritesPage = lazy(() => import('./pages/FavoritesPage').then(m => ({ default: m.FavoritesPage })));
const HistoryPage = lazy(() => import('./pages/HistoryPage').then(m => ({ default: m.HistoryPage })));
const AdminPage = lazy(() => import('./pages/AdminPage').then(m => ({ default: m.AdminPage })));

const PageLoadingFallback: React.FC = () => (
  <div className="min-h-[50vh] flex flex-col items-center justify-center space-y-3 py-16 animate-fadeIn">
    <div className="w-12 h-12 rounded-2xl bg-cream text-brand-600 flex items-center justify-center shadow-inner">
      <RotateCw className="w-6 h-6 animate-spin" />
    </div>
    <p className="text-xs font-bold text-stone-500 font-thai">กำลังโหลดหน้า...</p>
  </div>
);

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('React ErrorBoundary caught error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-cream-light flex items-center justify-center p-4">
          <div className="bg-white p-8 rounded-3xl border border-orange-200 shadow-xl max-w-md text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold text-darkbrown font-thai">พบข้อผิดพลาดในการโหลดหน้าเว็บ</h2>
            <p className="text-xs text-stone-500 leading-relaxed">
              {this.state.error?.message || 'กรุณาลองรีเฟรชหน้าเว็บอีกครั้ง'}
            </p>
            <button
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.reload();
              }}
              className="px-6 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs shadow-md transition-all inline-flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>รีเฟรชหน้าเว็บ</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const MainApp: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<string>('home');
  const [detailModalRestaurant, setDetailModalRestaurant] = useState<Restaurant | null>(null);

  const handleViewDetails = (restaurant: Restaurant) => {
    setDetailModalRestaurant(restaurant);
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'home':
        return <HomePage setCurrentPage={setCurrentPage} onViewDetails={handleViewDetails} />;
      case 'filter':
        return <FilterPage setCurrentPage={setCurrentPage} />;
      case 'random':
        return <RandomPage setCurrentPage={setCurrentPage} onViewDetails={handleViewDetails} />;
      case 'explore':
        return <ExplorePage onViewDetails={handleViewDetails} />;
      case 'favorites':
        return <FavoritesPage setCurrentPage={setCurrentPage} onViewDetails={handleViewDetails} />;
      case 'history':
        return <HistoryPage setCurrentPage={setCurrentPage} onViewDetails={handleViewDetails} />;
      case 'admin':
        return <AdminPage />;
      default:
        return <HomePage setCurrentPage={setCurrentPage} onViewDetails={handleViewDetails} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-cream-light font-sans text-darkbrown selection:bg-brand-500 selection:text-white">
      {/* Navigation Bar */}
      <Navbar
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
      />

      {/* Main Content with Suspense Code Splitting */}
      <main className="flex-1 animate-fadeIn">
        <Suspense fallback={<PageLoadingFallback />}>
          {renderPage()}
        </Suspense>
      </main>

      {/* Footer */}
      <Footer setCurrentPage={setCurrentPage} />

      {/* PWA Mobile Install Banner */}
      <PWAInstallBanner />

      {/* Modals */}
      {detailModalRestaurant && (
        <RestaurantDetailModal
          restaurant={detailModalRestaurant}
          onClose={() => setDetailModalRestaurant(null)}
        />
      )}
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <LocationProvider>
        <FavoritesProvider>
          <HistoryProvider>
            <FilterProvider>
              <MainApp />
            </FilterProvider>
          </HistoryProvider>
        </FavoritesProvider>
      </LocationProvider>
    </ErrorBoundary>
  );
};

export default App;
