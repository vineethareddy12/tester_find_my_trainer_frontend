export type StatusVariant = 'success' | 'warning' | 'info' | 'danger' | 'neutral';

export interface StatusDisplayConfig {
  label: string;
  variant: StatusVariant;
}

export const STATUS_CONFIG: Record<string, StatusDisplayConfig> = {
  ACTIVE: { label: 'Active', variant: 'success' },
  APPROVED: { label: 'Approved', variant: 'success' },
  PUBLISHED: { label: 'Published', variant: 'success' },
  CONFIRMED: { label: 'Confirmed', variant: 'success' },
  COMPLETED: { label: 'Completed', variant: 'success' },

  PENDING: { label: 'Pending', variant: 'warning' },
  PENDING_APPROVAL: { label: 'Pending Approval', variant: 'warning' },
  PENDING_VERIFICATION: { label: 'Verification Required', variant: 'warning' },
  MORE_INFO_REQUIRED: { label: 'More Info Required', variant: 'warning' },
  UNDER_ADMIN_REVIEW: { label: 'Under Admin Review', variant: 'warning' },
  PENDING_ADMIN_CONFIRMATION: { label: 'Pending Admin Confirmation', variant: 'warning' },
  RESCHEDULE_REQUESTED: { label: 'Reschedule Requested', variant: 'warning' },

  REQUESTED: { label: 'Requested', variant: 'info' },
  ASSIGNED_TO_TRAINER: { label: 'Assigned to Trainer', variant: 'info' },
  ACCEPTED_BY_TRAINER: { label: 'Accepted by Trainer', variant: 'info' },
  ALTERNATIVE_TRAINER_ASSIGNED: { label: 'Alternative Trainer Assigned', variant: 'info' },

  REJECTED: { label: 'Rejected', variant: 'danger' },
  REJECTED_BY_TRAINER: { label: 'Rejected by Trainer', variant: 'danger' },
  CANCELLED: { label: 'Cancelled', variant: 'danger' },
  SUSPENDED: { label: 'Suspended', variant: 'danger' },

  INACTIVE: { label: 'Inactive', variant: 'neutral' },
  UNPUBLISHED: { label: 'Unpublished', variant: 'neutral' },
  DRAFT: { label: 'Draft', variant: 'neutral' },
};

export function getStatusConfig(status: string): StatusDisplayConfig {
  return (
    STATUS_CONFIG[status] ?? {
      label: status.replace(/_/g, ' '),
      variant: 'neutral',
    }
  );
}

/**
 * Applicant-facing booking status label mapper.
 * Keeps internal Admin <-> Trainer assignment/acceptance/rejection steps opaque
 * so learners and corporate clients only see calm progress milestones.
 */
export function getApplicantFacingStatusConfig(
  status: string,
  requiresReplacementApproval = false,
): StatusDisplayConfig {
  switch (status) {
    case 'REQUESTED':
      return { label: 'Request Submitted', variant: 'info' };
    case 'UNDER_ADMIN_REVIEW':
      return { label: 'Under Review', variant: 'warning' };
    case 'ASSIGNED_TO_TRAINER':
    case 'ACCEPTED_BY_TRAINER':
    case 'REJECTED_BY_TRAINER':
    case 'PENDING_ADMIN_CONFIRMATION':
      return { label: 'Processing Booking', variant: 'warning' };
    case 'ALTERNATIVE_TRAINER_ASSIGNED':
      return requiresReplacementApproval
        ? { label: 'Trainer Update Available', variant: 'info' }
        : { label: 'Processing Booking', variant: 'warning' };
    case 'RESCHEDULE_REQUESTED':
      return { label: 'Reschedule Under Review', variant: 'warning' };
    case 'CONFIRMED':
      return { label: 'Confirmed', variant: 'success' };
    case 'COMPLETED':
      return { label: 'Completed', variant: 'success' };
    case 'CANCELLED':
      return { label: 'Cancelled', variant: 'danger' };
    default:
      return getStatusConfig(status);
  }
}

/**
 * Trainer-facing booking status label mapper.
 * Clearly highlights whether the trainer's response is pending or already sent.
 */
export function getTrainerFacingStatusConfig(status: string): StatusDisplayConfig {
  switch (status) {
    case 'ASSIGNED_TO_TRAINER':
    case 'ALTERNATIVE_TRAINER_ASSIGNED':
      return { label: 'Awaiting Your Response', variant: 'warning' };
    case 'ACCEPTED_BY_TRAINER':
      return { label: 'Response Sent: Accepted', variant: 'success' };
    case 'REJECTED_BY_TRAINER':
      return { label: 'Response Sent: Declined', variant: 'danger' };
    case 'PENDING_ADMIN_CONFIRMATION':
      return { label: 'Response Sent: Processing', variant: 'info' };
    case 'CONFIRMED':
      return { label: 'Confirmed Session', variant: 'success' };
    case 'COMPLETED':
      return { label: 'Completed', variant: 'success' };
    case 'CANCELLED':
      return { label: 'Cancelled', variant: 'danger' };
    default:
      return getStatusConfig(status);
  }
}
