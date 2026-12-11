import { useAuthStore } from '../stores/authStore';
import { RoleCode } from '../types/auth.types';

export function usePermission(permission: string): boolean {
  return useAuthStore((state) => Boolean(state.user?.permissions.includes(permission)));
}

export function useRole(role: RoleCode): boolean {
  return useAuthStore((state) => Boolean(state.user?.roles.includes(role)));
}
