import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck, ExternalLink } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  PageHeader,
  Pagination,
  Tabs,
} from '../../../shared/components';
import { getApiErrorMessage } from '../../../shared/services/apiClient';
import { notificationsApi, NotificationItemDto } from '../services/notificationsApi';

export const NotificationsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'ALL' | 'UNREAD'>('ALL');
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['my-notifications', { tab, page }],
    queryFn: () =>
      notificationsApi.list({
        unreadOnly: tab === 'UNREAD',
        page,
        limit: 20,
      }),
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => notificationsApi.markRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-notifications'] });
      queryClient.invalidateQueries({ queryKey: ['header-unread-notifications'] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-notifications'] });
      queryClient.invalidateQueries({ queryKey: ['header-unread-notifications'] });
    },
  });

  const handleOpenItem = async (item: NotificationItemDto) => {
    if (!item.isRead) {
      await markReadMutation.mutateAsync(item.id);
    }
    if (item.link) {
      navigate(item.link);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        description="Real-time booking updates, trainer responses, Admin approvals, and schedule confirmations."
        breadcrumbs={[{ label: 'Portal' }, { label: 'Notifications' }]}
        actions={
          <Button
            variant="outline"
            size="sm"
            loading={markAllMutation.isPending}
            disabled={!data || data.unreadCount === 0}
            icon={<CheckCheck className="h-4 w-4" />}
            onClick={() => markAllMutation.mutate()}
          >
            Mark All as Read
          </Button>
        }
      />

      <Tabs
        value={tab}
        onChange={(v) => {
          setTab(v as 'ALL' | 'UNREAD');
          setPage(1);
        }}
        items={[
          { value: 'ALL', label: 'All Notifications' },
          { value: 'UNREAD', label: 'Unread', count: data?.unreadCount ?? 0 },
        ]}
      />

      {isLoading ? (
        <LoadingSkeleton variant="card" rows={5} />
      ) : isError ? (
        <ErrorState message={getApiErrorMessage(error)} onRetry={() => refetch()} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          title="You're all caught up"
          description="Booking updates and action alerts appear here automatically."
        />
      ) : (
        <div className="space-y-3">
          {data.items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleOpenItem(item)}
              className={`w-full text-left rounded-card border p-4 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                item.isRead
                  ? 'border-brand-border bg-white hover:bg-brand-light/30'
                  : 'border-brand-primary bg-brand-light/40 hover:bg-brand-light/60'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <span
                  className={`mt-1 h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${
                    item.isRead
                      ? 'bg-brand-light text-brand-muted'
                      : 'bg-brand-primary text-white'
                  }`}
                >
                  <Bell className="h-4 w-4" />
                </span>
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-brand-text">{item.title}</p>
                    {!item.isRead && <Badge variant="brand">Unread</Badge>}
                  </div>
                  <p className="text-xs text-brand-muted leading-relaxed">{item.message}</p>
                  <p className="text-[11px] text-brand-muted tabular-nums">
                    {new Date(item.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>
              {item.link && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-brand-primary shrink-0">
                  Open <ExternalLink className="h-3.5 w-3.5" />
                </span>
              )}
            </button>
          ))}

          <Pagination
            page={data.meta.page}
            totalPages={data.meta.totalPages}
            totalItems={data.meta.total}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  );
};
