import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarCheck, MessageSquarePlus, Star } from 'lucide-react';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Input,
  LoadingSkeleton,
  Modal,
  PageHeader,
  Textarea,
} from '../../../shared/components';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { getApiErrorMessage } from '../../../shared/services/apiClient';
import {
  EligibleReviewBookingDto,
  REVIEW_STATUS_BADGE,
  reviewsApi,
} from '../../reviews/services/reviewsApi';

export const ApplicantReviewsPage: React.FC = () => {
  const showToast = useToastStore((s) => s.showToast);
  const queryClient = useQueryClient();

  const [selectedBooking, setSelectedBooking] = useState<EligibleReviewBookingDto | null>(null);
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');

  const eligibleQuery = useQuery({
    queryKey: ['applicant', 'reviews-eligible'],
    queryFn: () => reviewsApi.listEligibleBookings(),
  });

  const myReviewsQuery = useQuery({
    queryKey: ['applicant', 'my-reviews'],
    queryFn: () => reviewsApi.listMyReviews(),
  });

  const submitMutation = useMutation({
    mutationFn: () => {
      if (!selectedBooking) throw new Error('No booking selected');
      if (!rating) throw new Error('Select a star rating before submitting');
      return reviewsApi.submitReview({
        bookingId: selectedBooking.bookingId,
        rating,
        title: title.trim() || undefined,
        comment: comment.trim() || undefined,
      });
    },
    onSuccess: () => {
      showToast('Thank you! Your review was submitted for Admin moderation.', 'success');
      setSelectedBooking(null);
      setRating(0);
      setTitle('');
      setComment('');
      queryClient.invalidateQueries({ queryKey: ['applicant', 'reviews-eligible'] });
      queryClient.invalidateQueries({ queryKey: ['applicant', 'my-reviews'] });
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const eligible = eligibleQuery.data ?? [];
  const myReviews = myReviewsQuery.data ?? [];

  return (
    <div className="space-y-8">
      <PageHeader
        title="Training Reviews & Ratings"
        description="Share verified post-completion feedback on trainers once your training sessions are completed."
      />

      {/* Eligible Completed Sessions */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-brand-text">
          Completed Trainings Awaiting Feedback ({eligible.length})
        </h2>

        {eligibleQuery.isLoading ? (
          <LoadingSkeleton rows={3} />
        ) : eligibleQuery.isError ? (
          <ErrorState
            title="Could not load completed trainings"
            message={getApiErrorMessage(eligibleQuery.error)}
            onRetry={() => eligibleQuery.refetch()}
          />
        ) : eligible.length === 0 ? (
          <EmptyState
            title="No completed sessions awaiting a review"
            description="Once Admin marks a confirmed training booking as Completed, you can rate and review the trainer here."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {eligible.map((item) => (
              <div
                key={item.bookingId}
                className="rounded-card border border-brand-border bg-white p-5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-brand-primary tabular-nums">
                      {item.bookingNumber}
                    </span>
                    <Badge variant="success">Completed</Badge>
                  </div>
                  <h3 className="text-base font-semibold text-brand-text">{item.skillName}</h3>
                  <p className="text-xs text-brand-muted">
                    Trainer: <strong className="text-brand-text">{item.trainerName}</strong>
                  </p>
                  <p className="text-xs text-brand-muted flex items-center gap-1.5">
                    <CalendarCheck className="h-3.5 w-3.5 text-brand-primary" />
                    <span>
                      {item.completedDate} • {item.trainingMode}
                    </span>
                  </p>
                </div>

                <Button
                  size="sm"
                  onClick={() => {
                    setSelectedBooking(item);
                    setRating(0);
                    setTitle('');
                    setComment('');
                  }}
                >
                  <MessageSquarePlus className="h-4 w-4 mr-1.5" />
                  Rate &amp; Review Trainer
                </Button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Submitted Review History */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-brand-text">
          My Submitted Reviews ({myReviews.length})
        </h2>

        {myReviewsQuery.isLoading ? (
          <LoadingSkeleton rows={3} />
        ) : myReviewsQuery.isError ? (
          <ErrorState
            title="Could not load review history"
            message={getApiErrorMessage(myReviewsQuery.error)}
            onRetry={() => myReviewsQuery.refetch()}
          />
        ) : myReviews.length === 0 ? (
          <EmptyState
            title="You have not submitted any reviews yet"
            description="Your published and pending reviews will appear here."
          />
        ) : (
          <div className="space-y-3">
            {myReviews.map((rev) => {
              const badge = REVIEW_STATUS_BADGE[rev.status];
              return (
                <div
                  key={rev.id}
                  className="rounded-card border border-brand-border bg-white p-5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div>
                      <p className="text-xs text-brand-muted tabular-nums">
                        {rev.bookingNumber || 'Verified Booking'} • {rev.trainerName}
                      </p>
                      <div className="flex items-center gap-1 mt-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-4 w-4 ${
                              star <= rev.rating
                                ? 'fill-amber-500 text-amber-500'
                                : 'text-brand-border'
                            }`}
                          />
                        ))}
                        <span className="ml-1.5 text-xs font-semibold text-brand-text tabular-nums">
                          {rev.rating}/5
                        </span>
                      </div>
                    </div>
                    <Badge variant={badge.variant}>{badge.label}</Badge>
                  </div>
                  {rev.title && <h3 className="text-sm font-semibold text-brand-text">{rev.title}</h3>}
                  {rev.comment && <p className="text-sm text-brand-muted leading-relaxed">{rev.comment}</p>}
                  {rev.moderationNotes && (
                    <p className="text-xs text-brand-primary bg-brand-light rounded-control px-3 py-1.5">
                      Admin Note: {rev.moderationNotes}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <Modal
        open={Boolean(selectedBooking)}
        onClose={() => setSelectedBooking(null)}
        title={
          selectedBooking
            ? `Review ${selectedBooking.trainerName} (${selectedBooking.bookingNumber})`
            : 'Write a Review'
        }
        subtitle={selectedBooking ? `${selectedBooking.skillName} • ${selectedBooking.completedDate}` : undefined}
        maxWidth="sm"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setSelectedBooking(null)}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              disabled={rating === 0}
              loading={submitMutation.isPending}
              onClick={() => submitMutation.mutate()}
              className="w-full sm:w-auto"
            >
              Submit Review
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-brand-text">Overall Rating *</label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  aria-label={`Rate ${star} stars`}
                  aria-pressed={star === rating}
                  className="p-1.5 rounded-control hover:bg-brand-light transition-colors"
                >
                  <Star
                    className={`h-6 w-6 ${
                      star <= rating ? 'fill-amber-500 text-amber-500' : 'text-brand-border'
                    }`}
                  />
                </button>
              ))}
              <span className="text-xs font-semibold text-brand-primary ml-1">{rating ? `${rating} / 5` : 'Select a rating'}</span>
            </div>
          </div>

          <Input
            label="Headline (Optional)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Clear architecture labs and real-world debugging"
          />

          <Textarea
            label="Written Feedback (Optional)"
            rows={4}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share teaching clarity, practical relevance, and session pacing..."
          />
          <p className="text-xs text-brand-muted">Approved feedback can appear on the trainer’s public profile. Don’t include personal contact details.</p>
        </div>
      </Modal>
    </div>
  );
};
