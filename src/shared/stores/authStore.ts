import { create } from 'zustand';
import { AuthUser, RoleCode } from '../types/auth.types';

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  isInitialized: boolean;
  setSession: (user: AuthUser, accessToken: string) => void;
  updateUser: (partial: Partial<AuthUser>) => void;
  setAccessToken: (accessToken: string | null) => void;
  clearSession: () => void;
  markInitialized: () => void;
  hasPermission: (permission: string) => boolean;
  hasRole: (role: RoleCode) => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accessToken: null,
  isInitialized: false,

  setSession: (user, accessToken) => set({ user, accessToken, isInitialized: true }),
  updateUser: (partial) =>
    set((state) => ({
      user: state.user ? { ...state.user, ...partial } : null,
    })),
  setAccessToken: (accessToken) => set({ accessToken }),
  clearSession: () => set({ user: null, accessToken: null, isInitialized: true }),
  markInitialized: () => set({ isInitialized: true }),

  hasPermission: (permission) => {
    const user = get().user;
    return Boolean(user?.permissions.includes(permission));
  },

  hasRole: (role) => {
    const user = get().user;
    return Boolean(user?.roles.includes(role));
  },
}));
