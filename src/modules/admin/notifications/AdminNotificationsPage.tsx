import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit3, Mail } from 'lucide-react';
import {
  Badge,
  Button,
  DataTable,
  DataTableColumn,
  ErrorState,
  Input,
  LoadingSkeleton,
  Modal,
  PageHeader,
  Tabs,
  Textarea,
} from '../../../shared/components';
import { useAuthStore } from '../../../shared/stores/authStore';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { getApiErrorMessage } from '../../../shared/services/apiClient';
import { NotificationsPage } from '../../notifications/pages/NotificationsPage';
import {
  EmailDeliveryLogDto,
  NotificationTemplateDto,
  reportsApi,
} from '../reports/services/reportsApi';

type AdminNotifTab = 'IN_APP' | 'EMAIL_LOGS' | 'TEMPLATES';

export const AdminNotificationsPage: React.FC = () => {
  const showToast = useToastStore((s) => s.showToast);
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<AdminNotifTab>('IN_APP');
  const canManage = useAuthStore((state) => Boolean(state.user?.permissions.includes('admin.settings.manage')));
  const activeTab = canManage ? tab : 'IN_APP';
  const [editingTemplate, setEditingTemplate] = useState<NotificationTemplateDto | null>(null);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');

  const logsQuery = useQuery({
    queryKey: ['admin', 'email-logs'],
    enabled: activeTab === 'EMAIL_LOGS',
    queryFn: () => reportsApi.listEmailLogs({ page: 1, limit: 30 }),
  });

  const templatesQuery = useQuery({
    queryKey: ['admin', 'notification-templates'],
    enabled: activeTab === 'TEMPLATES',
    queryFn: () => reportsApi.listNotificationTemplates(),
  });

  const saveTemplateMutation = useMutation({
    mutationFn: () => {
      if (!editingTemplate) throw new Error('No template selected');
      return reportsApi.updateNotificationTemplate(editingTemplate.id, {
        subjectTemplate: subject.trim(),
        bodyTemplate: body.trim(),
      });
    },
    onSuccess: () => {
      showToast('Notification template saved', 'success');
      setEditingTemplate(null);
      queryClient.invalidateQueries({ queryKey: ['admin', 'notification-templates'] });
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const logColumns: DataTableColumn<EmailDeliveryLogDto>[] = [
    {
      key: 'recipient',
      header: 'Recipient & Subject',
      render: (l) => (
        <div>
          <p className="text-xs font-semibold text-brand-text">{l.recipientEmail}</p>
          <p className="text-xs text-brand-muted">{l.subject}</p>
        </div>
      ),
    },
    {
      key: 'provider',
      header: 'Provider',
      render: (l) => <Badge variant="neutral">{l.provider.toUpperCase()}</Badge>,
    },
    {
      key: 'status',
      header: 'Delivery Status',
      render: (l) => (
        <div>
          <Badge variant={l.status === 'SENT' ? 'success' : l.status === 'FAILED' ? 'danger' : 'info'}>
            {l.status}
          </Badge>
          {l.errorMessage && <p className="text-[11px] text-red-700 mt-0.5">{l.errorMessage}</p>}
        </div>
      ),
    },
    {
      key: 'date',
      header: 'Timestamp',
      hideOnMobile: true,
      render: (l) => (
        <span className="text-xs text-brand-muted tabular-nums">
          {new Date(l.createdAt).toLocaleString()}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={canManage ? 'Notification Center & Templates' : 'Notification Center'}
        description={canManage ? 'View in-app alerts, email delivery logs, and notification templates.' : 'View your in-app alerts.'}
      />

      <Tabs
        value={activeTab}
        onChange={(v) => setTab(v as AdminNotifTab)}
        items={[
          { value: 'IN_APP', label: 'In-App Notifications' },
          ...(canManage ? [
            { value: 'EMAIL_LOGS', label: 'Email Delivery Logs' },
            { value: 'TEMPLATES', label: 'Notification Templates' },
          ] : []),
        ]}
      />

      {activeTab === 'IN_APP' && <NotificationsPage />}

      {activeTab === 'EMAIL_LOGS' && (
        <DataTable
          columns={logColumns}
          rows={logsQuery.data?.items ?? []}
          rowKey={(l) => l.id}
          loading={logsQuery.isLoading}
          error={logsQuery.isError ? getApiErrorMessage(logsQuery.error) : null}
          onRetry={() => logsQuery.refetch()}
          emptyTitle="No email delivery logs recorded yet"
          emptyDescription="Outbound verification, booking, corporate, and moderation emails appear here automatically."
        />
      )}

      {activeTab === 'TEMPLATES' && (
        <div className="space-y-4">
          {templatesQuery.isLoading ? (
            <LoadingSkeleton rows={4} />
          ) : templatesQuery.isError ? (
            <ErrorState
              title="Could not load notification templates"
              message={getApiErrorMessage(templatesQuery.error)}
              onRetry={() => templatesQuery.refetch()}
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {(templatesQuery.data ?? []).map((tpl) => (
                <div
                  key={tpl.id}
                  className="rounded-card border border-brand-border bg-white p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-brand-primary">{tpl.key}</p>
                        <h3 className="text-sm font-semibold text-brand-text">{tpl.name}</h3>
                      </div>
                      <Badge variant={tpl.isActive ? 'success' : 'neutral'}>
                        {tpl.isActive ? 'Active' : 'Paused'}
                      </Badge>
                    </div>
                    <p className="text-xs text-brand-text font-medium flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-brand-primary" />
                      {tpl.subjectTemplate}
                    </p>
                    <p className="text-xs text-brand-muted leading-relaxed">{tpl.bodyTemplate}</p>
                    <div className="flex flex-wrap gap-1 pt-1">
                      {tpl.placeholders.map((ph) => (
                        <Badge key={ph} variant="brand">{`{{${ph}}}`}</Badge>
                      ))}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEditingTemplate(tpl);
                      setSubject(tpl.subjectTemplate);
                      setBody(tpl.bodyTemplate);
                    }}
                  >
                    <Edit3 className="h-4 w-4 mr-1.5" />
                    Edit Template
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <Modal
        open={canManage && Boolean(editingTemplate)}
        onClose={() => setEditingTemplate(null)}
        title={editingTemplate ? `Edit Template: ${editingTemplate.name}` : 'Edit Template'}
        subtitle={
          editingTemplate
            ? `Allowed placeholders: ${editingTemplate.placeholders.map((p) => `{{${p}}}`).join(', ')}`
            : undefined
        }
        maxWidth="md"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setEditingTemplate(null)}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              loading={saveTemplateMutation.isPending}
              onClick={() => saveTemplateMutation.mutate()}
              className="w-full sm:w-auto"
            >
              Save Template
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="Email / Notification Subject Template"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />
          <Textarea
            label="Message Body Template"
            rows={5}
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  );
};
