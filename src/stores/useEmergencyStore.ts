import { create } from 'zustand';
import { Emergency } from '../types';
import { isAuthError, handleGlobalLogout, getAuthHeaders } from '../utils/apiUtils';
import { parseDate } from '../utils/dateUtils';

interface PaginationState {
  page: number;
  limit: number;
  totalPages: number;
  totalItems: number;
}

interface FilterOptions {
  startDate: string;
  endDate: string;
  status: string;
  searchTerm: string;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
  onlyWithLocation: boolean;
}

interface EmergencyStore {
  // State
  activeEmergencies: Emergency[];
  historyEmergencies: Emergency[];
  pagination: PaginationState;
  filters: FilterOptions;
  isLoading: boolean;
  focusedEmergencyId: string | null;
  stats: {
    total: number;
    active: number;
    attending: number;
    pending_confirmation: number;
    resolved: number;
    cancelled: number;
  };
  isTacticalFeedExpanded: boolean;

  // Actions
  setActiveEmergencies: (emergencies: Emergency[]) => void;
  addActiveEmergency: (emergency: Emergency) => void;
  updateActiveEmergency: (emergency: Emergency) => void;
  removeActiveEmergency: (id: string) => void;
  
  setHistoryEmergencies: (emergencies: Emergency[]) => void;
  setPagination: (pagination: Partial<PaginationState>) => void;
  setFilters: (filters: Partial<FilterOptions>) => void;
  setIsLoading: (isLoading: boolean) => void;
  setFocusedEmergencyId: (id: string | null) => void;
  setStats: (stats: any) => void;
  setIsTacticalFeedExpanded: (isExpanded: boolean) => void;
  
  // Async actions
  fetchHistory: () => Promise<void>;
}

export const useEmergencyStore = create<EmergencyStore>()((set: any, get: any) => ({
  activeEmergencies: [],
  historyEmergencies: [],
  pagination: {
    page: 1,
    limit: 10,
    totalPages: 1,
    totalItems: 0,
  },
  filters: {
    startDate: '',
    endDate: '',
    status: 'all',
    searchTerm: '',
    sortBy: 'date',
    sortOrder: 'desc',
    onlyWithLocation: false,
  },
  isLoading: false,
  focusedEmergencyId: null,
  stats: {
    total: 0,
    active: 0,
    attending: 0,
    pending_confirmation: 0,
    resolved: 0,
    cancelled: 0,
  },
  isTacticalFeedExpanded: false,

  setActiveEmergencies: (emergencies: Emergency[]) => set((state: EmergencyStore) => {
    // Optimization: If no emergencies provided, do nothing
    if (!emergencies || emergencies.length === 0) return state;

    // Merge with existing ones
    const merged = [...state.activeEmergencies, ...emergencies];
    const uniqueMap = new Map();
    
    // Efficient deduplication: keep latest version (the one currently in emergencies list)
    merged.forEach(e => uniqueMap.set(e.id, e));
    const unique = Array.from(uniqueMap.values());
    
    // Sort by date descending
    unique.sort((a, b) => {
      const dateA = parseDate(a.activatedAt || a.timestamp || 0).getTime();
      const dateB = parseDate(b.activatedAt || b.timestamp || 0).getTime();
      return dateB - dateA;
    });

    return { activeEmergencies: unique };
  }),
  
  addActiveEmergency: (emergency: Emergency) => set((state: EmergencyStore) => ({ 
    activeEmergencies: [...state.activeEmergencies, emergency] 
  })),

  updateActiveEmergency: (emergency: Emergency) => set((state: EmergencyStore) => ({
    activeEmergencies: state.activeEmergencies.map((e: Emergency) => 
      e.id === emergency.id ? { ...e, ...emergency } : e
    )
  })),

  removeActiveEmergency: (id: string) => set((state: EmergencyStore) => ({
    activeEmergencies: state.activeEmergencies.filter((e: Emergency) => e.id !== id)
  })),

  setHistoryEmergencies: (emergencies: Emergency[]) => set({ historyEmergencies: emergencies }),

  setPagination: (pagination: Partial<PaginationState>) => set((state: EmergencyStore) => ({ 
    pagination: { ...state.pagination, ...pagination } 
  })),

  setFilters: (filters: Partial<FilterOptions>) => set((state: EmergencyStore) => ({ 
    filters: { ...state.filters, ...filters },
    pagination: { ...state.pagination, page: 1 } // Reset to page 1 on filter change
  })),

  setIsLoading: (isLoading: boolean) => set({ isLoading }),

  setFocusedEmergencyId: (focusedEmergencyId: string | null) => set({ focusedEmergencyId }),

  setStats: (stats: any) => set((state: EmergencyStore) => ({ 
    stats: { ...state.stats, ...stats } 
  })),

  setIsTacticalFeedExpanded: (isExpanded: boolean) => set({ isTacticalFeedExpanded: isExpanded }),

  fetchHistory: async () => {
    // Get latest state
    const { pagination: currentPagination, filters: currentFilters } = get();
    set({ isLoading: true });
    
    try {
      const queryParams = new URLSearchParams({
        page: currentPagination.page.toString(),
        limit: currentPagination.limit.toString(),
        status: currentFilters.status,
        startDate: currentFilters.startDate,
        endDate: currentFilters.endDate,
        searchTerm: currentFilters.searchTerm,
        sortBy: currentFilters.sortBy,
        sortOrder: currentFilters.sortOrder,
        onlyWithLocation: currentFilters.onlyWithLocation.toString(),
      });

      const token = localStorage.getItem('authToken');
      const headers: HeadersInit = {
        'Content-Type': 'application/json'
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`/api/emergencies?${queryParams}`, {
        headers
      });
      const data = await response.json();
      
      if (isAuthError(response, data)) {
        handleGlobalLogout();
        return;
      }

      if (response.ok) {
        set((state: EmergencyStore) => {
          const totalItems = data.stats?.total || 0;
          return {
            historyEmergencies: data.emergencies || [],
            pagination: {
              ...state.pagination,
              totalItems,
              totalPages: Math.ceil(totalItems / state.pagination.limit)
            }
          };
        });
      }
    } catch (error) {
      console.error('❌ Error fetching history:', error);
    } finally {
      set({ isLoading: false });
    }
  },
}));
