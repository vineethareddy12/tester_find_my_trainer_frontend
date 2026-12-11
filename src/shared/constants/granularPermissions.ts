export interface GranularPermissionItem {
  code: string;
  label: string;
}

export interface GranularPermissionSubgroup {
  title: string;
  items: GranularPermissionItem[];
}

export interface GranularPermissionModule {
  key: string;
  title: string;
  subgroups: GranularPermissionSubgroup[];
}

export const ADMIN_PERMISSION_MODULES: GranularPermissionModule[] = [
  {
    key: 'dashboard',
    title: 'Dashboard',
    subgroups: [
      {
        title: 'Overview & Widgets',
        items: [
          { code: 'admin.dashboard.view', label: 'Dashboard — View' },
          { code: 'admin.dashboard.stats', label: 'Dashboard — View Statistics' },
          { code: 'admin.dashboard.revenue', label: 'Dashboard — View Revenue' },
          { code: 'admin.dashboard.activities', label: 'Dashboard — View Recent Activities' },
          { code: 'admin.dashboard.reports', label: 'Dashboard — View Reports' },
        ],
      },
    ],
  },
  {
    key: 'trainers',
    title: 'Trainer Management',
    subgroups: [
      {
        title: 'Trainer List & Profile',
        items: [
          { code: 'admin.trainers.view', label: 'Trainer List — View' },
          { code: 'admin.trainers.profile.view', label: 'Trainer Profile — View' },
          { code: 'admin.trainers.profile.edit', label: 'Trainer Profile — Edit' },
          { code: 'admin.trainers.delete', label: 'Trainer — Delete' },
        ],
      },
      {
        title: 'Verification & Status',
        items: [
          { code: 'admin.trainers.approve', label: 'Trainer — Approve' },
          { code: 'admin.trainers.reject', label: 'Trainer — Reject' },
          { code: 'admin.trainers.suspend', label: 'Trainer — Suspend' },
          { code: 'admin.trainers.activate', label: 'Trainer — Activate' },
          { code: 'admin.trainers.documents.verify', label: 'Trainer — Verify Documents' },
          { code: 'admin.trainers.demos.view', label: 'Trainer — View Demo Videos' },
          { code: 'admin.trainers.skills.review', label: 'Trainer — Review Skills' },
        ],
      },
      {
        title: 'Publishing',
        items: [
          { code: 'admin.trainers.publish', label: 'Trainer — Publish Profile' },
          { code: 'admin.trainers.unpublish', label: 'Trainer — Unpublish Profile' },
        ],
      },
    ],
  },
  {
    key: 'interviews',
    title: 'Interviews',
    subgroups: [
      {
        title: 'Interview Scheduling & Evaluation',
        items: [
          { code: 'admin.interviews.view', label: 'Interviews — View' },
          { code: 'admin.interviews.schedule', label: 'Interviews — Schedule' },
          { code: 'admin.interviews.reschedule', label: 'Interviews — Reschedule' },
          { code: 'admin.interviews.cancel', label: 'Interviews — Cancel' },
          { code: 'admin.interviews.assign', label: 'Interviews — Assign Interviewer' },
          { code: 'admin.interviews.status', label: 'Interviews — Update Status' },
          { code: 'admin.interviews.feedback.submit', label: 'Interviews — Submit Feedback' },
          { code: 'admin.interviews.feedback.view', label: 'Interviews — View Feedback' },
        ],
      },
    ],
  },
  {
    key: 'training',
    title: 'Training Management',
    subgroups: [
      {
        title: 'Programs & Configuration',
        items: [
          { code: 'admin.training.manage', label: 'Training Management — Full Access' },
          { code: 'admin.training.programs.view', label: 'Training Programs — View' },
          { code: 'admin.training.programs.create', label: 'Training Programs — Create' },
          { code: 'admin.training.programs.edit', label: 'Training Programs — Edit' },
          { code: 'admin.training.programs.delete', label: 'Training Programs — Delete' },
        ],
      },
    ],
  },
  {
    key: 'bookings',
    title: 'Bookings Management',
    subgroups: [
      {
        title: 'Booking Queue & Actions',
        items: [
          { code: 'admin.bookings.view', label: 'Bookings — View' },
          { code: 'admin.bookings.details.view', label: 'Booking Details — View' },
          { code: 'admin.bookings.create', label: 'Bookings — Create' },
          { code: 'admin.bookings.assign', label: 'Bookings — Assign Trainer' },
          { code: 'admin.bookings.confirm', label: 'Bookings — Confirm' },
          { code: 'admin.bookings.reschedule', label: 'Bookings — Reschedule' },
          { code: 'admin.bookings.cancel', label: 'Bookings — Cancel' },
          { code: 'admin.bookings.payment.view', label: 'Bookings — View Payment Details' },
        ],
      },
    ],
  },
  {
    key: 'inquiries',
    title: 'Public Inquiries',
    subgroups: [
      {
        title: 'Lead Management',
        items: [
          { code: 'admin.inquiries.view', label: 'Inquiries — View' },
          { code: 'admin.inquiries.update', label: 'Inquiries — Update' },
        ],
      },
    ],
  },
  {
    key: 'corporate',
    title: 'Corporate Training',
    subgroups: [
      {
        title: 'Corporate Clients & Requests',
        items: [
          { code: 'admin.corporate.manage', label: 'Corporate Training — Full Access' },
          { code: 'admin.corporate.clients.view', label: 'Corporate Clients — View' },
          { code: 'admin.corporate.requests.view', label: 'Corporate Requests — View' },
          { code: 'admin.corporate.requests.approve', label: 'Corporate Requests — Approve' },
          { code: 'admin.corporate.requests.reject', label: 'Corporate Requests — Reject' },
        ],
      },
    ],
  },
  {
    key: 'applicants',
    title: 'Applicants',
    subgroups: [
      {
        title: 'Applicant Profiles & Actions',
        items: [
          { code: 'admin.applicants.manage', label: 'Applicants — Full Access' },
          { code: 'admin.applicants.view', label: 'Applicants — View' },
          { code: 'admin.applicants.profile.view', label: 'Applicant Profile — View' },
          { code: 'admin.applicants.profile.edit', label: 'Applicant Profile — Edit' },
          { code: 'admin.applicants.suspend', label: 'Applicants — Suspend' },
          { code: 'admin.applicants.activate', label: 'Applicants — Activate' },
          { code: 'admin.applicants.bookings.view', label: 'Applicant Bookings — View' },
        ],
      },
    ],
  },
  {
    key: 'reports',
    title: 'Reports & Analytics',
    subgroups: [
      {
        title: 'Analytics & Exports',
        items: [
          { code: 'admin.reports.view', label: 'Reports — View' },
          { code: 'admin.reports.trainers.view', label: 'Trainer Reports — View' },
          { code: 'admin.reports.applicants.view', label: 'Applicant Reports — View' },
          { code: 'admin.reports.bookings.view', label: 'Booking Reports — View' },
          { code: 'admin.reports.export', label: 'Export / Download Reports' },
        ],
      },
    ],
  },
  {
    key: 'skills',
    title: 'Skills & Categories',
    subgroups: [
      {
        title: 'Catalog Management',
        items: [
          { code: 'admin.skills.manage', label: 'Skills & Categories — Full Access' },
          { code: 'admin.skills.view', label: 'Skills — View' },
          { code: 'admin.skills.create', label: 'Skills — Create' },
          { code: 'admin.skills.edit', label: 'Skills — Edit' },
          { code: 'admin.skills.delete', label: 'Skills — Delete' },
          { code: 'admin.categories.view', label: 'Categories — View' },
          { code: 'admin.categories.create', label: 'Categories — Create' },
          { code: 'admin.categories.edit', label: 'Categories — Edit' },
          { code: 'admin.categories.delete', label: 'Categories — Delete' },
        ],
      },
    ],
  },
  {
    key: 'notifications',
    title: 'Notifications',
    subgroups: [
      {
        title: 'Alerts & Templates',
        items: [
          { code: 'admin.notifications.view', label: 'Notifications — View' },
          { code: 'admin.notifications.send', label: 'Notifications — Send' },
        ],
      },
    ],
  },
  {
    key: 'settings',
    title: 'Settings & RBAC',
    subgroups: [
      {
        title: 'Users, Roles & Audit',
        items: [
          { code: 'admin.settings.manage', label: 'Settings & RBAC — Full Access' },
          { code: 'admin.settings.view', label: 'Settings — View' },
          { code: 'admin.settings.users.view', label: 'Users & Access — View' },
          { code: 'admin.settings.users.invite', label: 'Users & Access — Invite' },
          { code: 'admin.settings.roles.view', label: 'Roles & Permissions — View' },
          { code: 'admin.settings.roles.create', label: 'Roles & Permissions — Create' },
          { code: 'admin.settings.roles.edit', label: 'Roles & Permissions — Edit' },
          { code: 'admin.settings.audit.view', label: 'Audit Trail — View' },
        ],
      },
    ],
  },
];
