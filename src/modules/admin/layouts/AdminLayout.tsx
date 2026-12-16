import React, { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  Calendar,
  CalendarCheck,
  GraduationCap,
  Inbox,
  Layers,
  LayoutDashboard,
  Settings,
  Star,
  Users,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Badge, SearchBar } from '../../../shared/components';
import { useDebounce } from '../../../shared/hooks/useDebounce';
import { PortalShell } from '../../../shared/layouts/PortalShell';
import { NavItem } from '../../../shared/layouts/Sidebar';
import { apiClient } from '../../../shared/services/apiClient';
import { useAuthStore } from '../../../shared/stores/authStore';
import { ApiSuccessResponse } from '../../../shared/types/api.types';

const ADMIN_NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: '/admin/dashboard', icon: <LayoutDashboard className="h-4 w-4" />, section: 'Overview', permission: 'admin.dashboard.view' },
  { label: 'Trainer Management', to: '/admin/trainers', icon: <GraduationCap className="h-4 w-4" />, section: 'Operations', permission: 'admin.trainers.view' },
  { label: 'Interviews', to: '/admin/interviews', icon: <Calendar className="h-4 w-4" />, section: 'Operations', permission: 'admin.trainers.view' },
  { label: 'Training Management', to: '/admin/training', icon: <BookOpen className="h-4 w-4" />, section: 'Operations', permission: 'admin.training.manage' },
  { label: 'Workshops', to: '/admin/workshops', icon: <BookOpen className="h-4 w-4" />, section: 'Operations', permission: 'admin.training.manage' },
  { label: 'Bookings Management', to: '/admin/bookings', icon: <CalendarCheck className="h-4 w-4" />, section: 'Operations', permission: 'admin.bookings.view' },
  { label: 'Public Inquiries', to: '/admin/inquiries', icon: <Inbox className="h-4 w-4" />, section: 'Operations', permission: 'admin.inquiries.view' },
  { label: 'Payments', to: '/admin/payments', icon: <Building2 className="h-4 w-4" />, section: 'Operations', permission: 'admin.corporate.manage' },
  { label: 'Applicants', to: '/admin/applicants', icon: <Users className="h-4 w-4" />, section: 'Operations', permission: 'admin.applicants.manage' },
  { label: 'Reviews Moderation', to: '/admin/reviews', icon: <Star className="h-4 w-4" />, section: 'Operations', permission: 'admin.reviews.moderate' },
  { label: 'Reports & Analytics', to: '/admin/reports', icon: <BarChart3 className="h-4 w-4" />, section: 'Operations', permission: 'admin.reports.view' },
  { label: 'Skills & Categories', to: '/admin/skills', icon: <Layers className="h-4 w-4" />, section: 'Catalog', permission: 'admin.skills.manage' },
  { label: 'Notifications', to: '/admin/notifications', icon: <Bell className="h-4 w-4" />, section: 'Governance' },
  { label: 'Settings & RBAC', to: '/admin/settings', icon: <Settings className="h-4 w-4" />, section: 'Governance', permission: 'admin.settings.manage' },
];

interface QuickTrainer {
  id: string;
  fullName: string;
  email: string;
  accountStatus: string;
}

interface QuickOffering {
  id: string;
  title: string;
  skillName: string;
  trainerName: string;
  trainingMode: string;
}

interface QuickRule {
  id: string;
  trainerName: string;
  skillName: string;
  offeringTitle: string | null;
  trainingMode: string;
  daysOfWeek: string[];
  startTime: string;
  endTime: string;
}

export const AdminLayout: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const debouncedSearch = useDebounce(search.trim(), 250);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const canViewTrainers = !user || user.permissions.includes('admin.trainers.view');
  const canManageTraining = !user || user.permissions.includes('admin.training.manage');
  const canManageAvailability = !user || user.permissions.includes('admin.availability.manage');

  const visibleNavItems = ADMIN_NAV_ITEMS.filter(
    (item) => !item.permission || !user || user.permissions.includes(item.permission),
  );

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const quickQuery = useQuery({
    queryKey: ['admin', 'quick-search', debouncedSearch],
    enabled:
      debouncedSearch.length >= 2 &&
      (canViewTrainers || canManageTraining || canManageAvailability),
    staleTime: 10_000,
    queryFn: async () => {
      const [trainersRes, offeringsRes, rulesRes] = await Promise.all([
        canViewTrainers
          ? apiClient.get<ApiSuccessResponse<QuickTrainer[]>>('/admin/trainers', {
              params: { page: 1, limit: 4, search: debouncedSearch },
            })
          : Promise.resolve({ data: { data: [] as QuickTrainer[] } }),
        canManageTraining
          ? apiClient.get<ApiSuccessResponse<QuickOffering[]>>('/admin/offerings', {
              params: { page: 1, limit: 4, search: debouncedSearch },
            })
          : Promise.resolve({ data: { data: [] as QuickOffering[] } }),
        canManageAvailability
          ? apiClient.get<ApiSuccessResponse<QuickRule[]>>('/admin/availability', {
              params: { page: 1, limit: 4, search: debouncedSearch },
            })
          : Promise.resolve({ data: { data: [] as QuickRule[] } }),
      ]);
      return {
        trainers: trainersRes.data.data,
        offerings: offeringsRes.data.data,
        rules: rulesRes.data.data,
      };
    },
  });

  const handleJump = (path: string) => {
    setOpen(false);
    setSearch('');
    navigate(path);
  };

  const hasResults =
    (quickQuery.data?.trainers.length ?? 0) > 0 ||
    (quickQuery.data?.offerings.length ?? 0) > 0 ||
    (quickQuery.data?.rules.length ?? 0) > 0;

  return (
    <PortalShell
      portalLabel="Admin Control Center"
      navItems={visibleNavItems}
      settingsPath="/admin/settings?tab=profile"
      notificationsPath="/admin/notifications"
      headerSearchSlot={
        <div ref={wrapperRef} className="relative w-full">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (search.trim()) {
                handleJump(`/admin/trainers?search=${encodeURIComponent(search.trim())}`);
              }
            }}
          >
            <SearchBar
              value={search}
              onChange={(val) => {
                setSearch(val);
                setOpen(val.trim().length >= 2);
              }}
              placeholder="Quick search trainers, skills, offerings..."
            />
          </form>

          {open && debouncedSearch.length >= 2 && (
            <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 rounded-card border border-brand-border bg-white shadow-[0_8px_24px_rgba(25,78,221,0.12)] max-h-[70vh] overflow-y-auto">
              {quickQuery.isLoading ? (
                <div className="p-4 text-xs text-brand-muted">Searching Admin Control Center...</div>
              ) : !hasResults ? (
                <div className="p-4 space-y-2 text-xs text-brand-muted">
                  <p>No direct matches for &ldquo;{debouncedSearch}&rdquo;.</p>
                  <button
                    type="button"
                    onClick={() =>
                      handleJump(`/admin/trainers?search=${encodeURIComponent(debouncedSearch)}`)
                    }
                    className="text-brand-primary font-semibold hover:underline"
                  >
                    Search Trainers anyway →
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-brand-border text-xs">
                  {(quickQuery.data?.trainers.length ?? 0) > 0 && (
                    <div className="p-2.5 space-y-1">
                      <p className="px-2 text-[11px] font-semibold uppercase tracking-wide text-brand-muted flex items-center gap-1.5">
                        <Users className="h-3 w-3 text-brand-primary" /> Trainers
                      </p>
                      {quickQuery.data!.trainers.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => handleJump(`/admin/trainers/${t.id}`)}
                          className="w-full text-left px-2.5 py-2 rounded-control hover:bg-brand-light flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-brand-text truncate">{t.fullName}</p>
                            <p className="text-[11px] text-brand-muted truncate">{t.email}</p>
                          </div>
                          <Badge>{t.accountStatus.replace(/_/g, ' ')}</Badge>
                        </button>
                      ))}
                    </div>
                  )}

                  {(quickQuery.data?.offerings.length ?? 0) > 0 && (
                    <div className="p-2.5 space-y-1">
                      <p className="px-2 text-[11px] font-semibold uppercase tracking-wide text-brand-muted flex items-center gap-1.5">
                        <BookOpen className="h-3 w-3 text-brand-primary" /> Training Offerings
                      </p>
                      {quickQuery.data!.offerings.map((o) => (
                        <button
                          key={o.id}
                          type="button"
                          onClick={() =>
                            handleJump(`/admin/training?search=${encodeURIComponent(o.title)}`)
                          }
                          className="w-full text-left px-2.5 py-2 rounded-control hover:bg-brand-light flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-brand-text truncate">{o.title}</p>
                            <p className="text-[11px] text-brand-muted truncate">
                              {o.trainerName} · {o.skillName}
                            </p>
                          </div>
                          <Badge variant="info">{o.trainingMode}</Badge>
                        </button>
                      ))}
                    </div>
                  )}

                  {(quickQuery.data?.rules.length ?? 0) > 0 && (
                    <div className="p-2.5 space-y-1">
                      <p className="px-2 text-[11px] font-semibold uppercase tracking-wide text-brand-muted flex items-center gap-1.5">
                        <Calendar className="h-3 w-3 text-brand-primary" /> Availability Schedules
                      </p>
                      {quickQuery.data!.rules.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() =>
                            handleJump(
                              `/admin/availability?search=${encodeURIComponent(r.trainerName)}`,
                            )
                          }
                          className="w-full text-left px-2.5 py-2 rounded-control hover:bg-brand-light flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-brand-text truncate">
                              {r.trainerName} · {r.skillName}
                            </p>
                            <p className="text-[11px] text-brand-muted truncate">
                              {r.daysOfWeek.join(', ')} {r.startTime}–{r.endTime}
                              {r.offeringTitle ? ` · ${r.offeringTitle}` : ''}
                            </p>
                          </div>
                          <Badge>{r.trainingMode}</Badge>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      }
    />
  );
};
