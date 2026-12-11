import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, EyeOff, Flag, Star, XCircle } from 'lucide-react';
import {
  Badge,
  Button,
  DataTable,
  DataTableColumn,
  Drawer,
  ErrorState,
  LoadingSkeleton,
  PageHeader,
  Tabs,
  Textarea,
} from '../../../shared/components';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { getApiErrorMessage } from '../../../shared/services/apiClient';
import {
  REVIEW_STATUS_BADGE,
  TrainerReviewDto,
  reviewsApi,
} from '../../reviews/services/reviewsApi';

const ADMIN_REVIEW_TABS = [
  { value: 'ALL', label: 'All Reviews' },
  { value: 'PENDING', label: 'Pending Reviews' },
  { value: 'REPORTED', label: 'Reported Reviews' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'HIDDEN', label: 'Hidden / Rejected' },
];

export const AdminReviewsPage: React.FC = () => {
  const showToast = useToastStore((s) => s.showToast);
  const queryClient = useQueryClient();

  const [tab, setTab] = useState('ALL');
  const [selectedReview, setSelectedReview] = useState<TrainerReviewDto | null>(null);
  const [notes, setNotes] = useState('');

  const reviewsQuery = useQuery({
    queryKey: ['admin', 'reviews', tab],
    queryFn: () => reviewsApi.adminListReviews({ page: 1, limit: 50, tab }),
  });

  const moderateMutation = useMutation({
    mutationFn: ({
      id,
      action,
    }: {
      id: string;
      action: 'APPROVE' | 'REJECT' | 'HIDE' | 'DISMISS_REPORT';
    }) =>
      reviewsApi.adminModerateReview(id, {
        action,
        moderationNotes: notes.trim() || undefined,
      }),
    onSuccess: (updated) => {
      showToast(`Review status updated (${updated.status})`, 'success');
      setSelectedReview(updated);
      setNotes(updated.moderationNotes || '');
      queryClient.invalidateQueries({ queryKey: ['admin', 'reviews'] });
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const columns: DataTableColumn<TrainerReviewDto>[] = [
    {
      key: 'trainer',
      header: 'Trainer & Reviewer',
      render: (r) => (
        <div>
          <p className="text-sm font-semibold text-brand-text">{r.trainerName}</p>
          <p className="text-xs text-brand-muted">
            By {r.applicantName} {r.bookingNumber ? `(${r.bookingNumber})` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'rating',
      header: 'Rating & Comment',
      render: (r) => (
        <div className="space-y-1 max-w-md">
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star
                key={s}
                className={`h-3.5 w-3.5 ${
                  s <= r.rating ? 'fill-amber-500 text-amber-500' : 'text-brand-border'
                }`}
              />
            ))}
            {r.isReported && (
              <Badge variant="danger" className="ml-2">
                Reported
              </Badge>
            )}
          </div>
          {r.title && <p className="text-xs font-medium text-brand-text">{r.title}</p>}
          {r.comment && <p className="text-xs text-brand-muted line-clamp-2">{r.comment}</p>}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => {
        const badge = REVIEW_STATUS_BADGE[r.status];
        return <Badge variant={badge.variant}>{badge.label}</Badge>;
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reviews & Ratings Moderation"
        description="Inspect verified applicant feedback, publish approved reviews to public trainer cards, and resolve flagged reports."
      />

      <Tabs items={ADMIN_REVIEW_TABS} value={tab} onChange={setTab} />

      {reviewsQuery.isLoading ? (
        <LoadingSkeleton rows={4} />
      ) : reviewsQuery.isError ? (
        <ErrorState
          title="Could not load reviews"
          message={getApiErrorMessage(reviewsQuery.error)}
          onRetry={() => reviewsQuery.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          rows={reviewsQuery.data?.items ?? []}
          rowKey={(r) => r.id}
          emptyTitle="No reviews in this queue"
          emptyDescription="Completed-booking reviews will appear here once submitted by learners."
          rowActions={(row) => (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setSelectedReview(row);
                setNotes(row.moderationNotes || '');
              }}
            >
              Moderate
            </Button>
          )}
        />
      )}

      <Drawer
        open={Boolean(selectedReview)}
        onClose={() => setSelectedReview(null)}
        title={selectedReview ? `Review — ${selectedReview.trainerName}` : 'Moderate Review'}
        subtitle={selectedReview ? `Submitted by ${selectedReview.applicantName}` : undefined}
      >
        {selectedReview && (
          <div className="space-y-5">
            <div className="rounded-control border border-brand-border bg-brand-light p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`h-4 w-4 ${
                        s <= selectedReview.rating
                          ? 'fill-amber-500 text-amber-500'
                          : 'text-brand-border'
                      }`}
                    />
                  ))}
                  <span className="ml-1 font-semibold text-brand-text">
                    {selectedReview.rating}/5
                  </span>
                </div>
                <Badge variant={REVIEW_STATUS_BADGE[selectedReview.status].variant}>
                  {REVIEW_STATUS_BADGE[selectedReview.status].label}
                </Badge>
              </div>
              {selectedReview.title && (
                <p className="font-semibold text-brand-text text-sm">{selectedReview.title}</p>
              )}
              {selectedReview.comment && (
                <p className="text-brand-text leading-relaxed">{selectedReview.comment}</p>
              )}
              {selectedReview.isReported && (
                <div className="rounded-control bg-red-50 border border-red-200 p-2.5 text-red-800 flex items-start gap-2">
                  <Flag className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    <strong>Flag Reason:</strong> {selectedReview.reportReason || 'Flagged for inspection'}
                  </span>
                </div>
              )}
            </div>

            <Textarea
              label="Moderation Notes (Optional)"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Document approval or visibility reason for audit trail..."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Button
                loading={moderateMutation.isPending}
                onClick={() => moderateMutation.mutate({ id: selectedReview.id, action: 'APPROVE' })}
              >
                <CheckCircle2 className="h-4 w-4 mr-1.5" />
                Approve &amp; Publish
              </Button>
              <Button
                variant="outline"
                loading={moderateMutation.isPending}
                onClick={() => moderateMutation.mutate({ id: selectedReview.id, action: 'HIDE' })}
              >
                <EyeOff className="h-4 w-4 mr-1.5" />
                Hide Review
              </Button>
              <Button
                variant="danger"
                loading={moderateMutation.isPending}
                onClick={() => moderateMutation.mutate({ id: selectedReview.id, action: 'REJECT' })}
              >
                <XCircle className="h-4 w-4 mr-1.5" />
                Reject Review
              </Button>
              {selectedReview.isReported && (
                <Button
                  variant="secondary"
                  loading={moderateMutation.isPending}
                  onClick={() =>
                    moderateMutation.mutate({ id: selectedReview.id, action: 'DISMISS_REPORT' })
                  }
                >
                  Dismiss Report
                </Button>
              )}
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
};
