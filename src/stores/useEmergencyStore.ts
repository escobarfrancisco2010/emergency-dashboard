import { create } from 'zustand';
import { Emergency } from '../types';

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
}

interface EmergencyStore {
  // State
  activeEmergencies: Emergency[];
  historyEmergencies: Emergency[];
  pagination: PaginationState;
  filters: FilterOptions;
  isLoading: boolean;
  focusedEmergencyId: string | null;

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
  
  // Async actions
  fetchHistory: () => Promise<void>;
}

export const useEmergencyStore = create<EmergencyStore>((set, get) => ({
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
  },
  isLoading: false,
  focusedEmergencyId: null,

  setActiveEmergencies: (emergencies) => set({ activeEmergencies: emergencies }),
  
  addActiveEmergency: (emergency) => set((state) => ({ 
    activeEmergencies: [...state.activeEmergencies, emergency] 
  })),

  updateActiveEmergency: (emergency) => set((state) => ({
    activeEmergencies: state.activeEmergencies.map((e) => 
      e.id === emergency.id ? { ...e, ...emergency } : e
    )
  })),

  removeActiveEmergency: (id) => set((state) => ({
    activeEmergencies: state.activeEmergencies.filter((e) => e.id !== id)
  })),

  setHistoryEmergencies: (emergencies) => set({ historyEmergencies: emergencies }),

  setPagination: (pagination) => set((state) => ({ 
    pagination: { ...state.pagination, ...pagination } 
  })),

  setFilters: (filters) => set((state) => ({ 
    filters: { ...state.filters, ...filters },
    pagination: { ...state.pagination, page: 1 } // Reset to page 1 on filter change
  })),

  setIsLoading: (isLoading) => set({ isLoading }),

  setFocusedEmergencyId: (focusedEmergencyId) => set({ focusedEmergencyId }),

  fetchHistory: async () => {
    const { pagination, filters } = get();
    set({ isLoading: true });
    
    try {
      const queryParams = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
        status: filters.status,
        startDate: filters.startDate,
        endDate: filters.endDate,
        searchTerm: filters.searchTerm,
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder,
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
      if (response.ok) {
        const data = await response.json();
        set({ 
          historyEmergencies: data.emergencies || [],
          pagination: {
            ...pagination,
            totalItems: data.stats?.total || 0,
            totalPages: Math.ceil((data.stats?.total || 0) / pagination.limit)
          }
        });
      }
    } catch (error) {
      console.error('❌ Error fetching history:', error);
    } finally {
      set({ isLoading: false });
    }
  },
}));
