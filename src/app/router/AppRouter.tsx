import { GuestBookingApprovalPage } from '../../modules/public/pages/GuestBookingApprovalPage';
import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminApplicantsPage } from '../../modules/admin/applicants/AdminApplicantsPage';
import { AdminAvailabilityPage } from '../../modules/admin/availability/AdminAvailabilityPage';
import { AdminBookingsPage } from '../../modules/admin/bookings/AdminBookingsPage';
import { AdminCorporatePage } from '../../modules/admin/corporate/AdminCorporatePage';
import { AdminDashboardPage } from '../../modules/admin/dashboard/AdminDashboardPage';
import { AdminInquiriesPage } from '../../modules/admin/inquiries/AdminInquiriesPage';
import { AdminWorkshopsPage } from '../../modules/admin/workshops/AdminWorkshopsPage';
import { WorkshopsPage } from '../../modules/public/pages/WorkshopsPage';
import { WorkshopDetailPage } from '../../modules/public/pages/WorkshopDetailPage';
import { AdminLayout } from '../../modules/admin/layouts/AdminLayout';
import { AdminNotificationsPage } from '../../modules/admin/notifications/AdminNotificationsPage';
import { AdminReportsPage } from '../../modules/admin/reports/AdminReportsPage';
import { AdminReviewsPage } from '../../modules/admin/reviews/AdminReviewsPage';
import { AdminSettingsPage } from '../../modules/admin/settings/AdminSettingsPage';
import { AdminSkillsPage } from '../../modules/admin/skills/AdminSkillsPage';
import { AdminTrainerDetailPage } from '../../modules/admin/trainers/AdminTrainerDetailPage';
import { AdminTrainersPage } from '../../modules/admin/trainers/AdminTrainersPage';
import { AdminInterviewsPage } from '../../modules/admin/interviews/AdminInterviewsPage';
import { AdminPaymentsPage } from '../../modules/admin/payments/AdminPaymentsPage';
import { AdminTrainingPage } from '../../modules/admin/training/AdminTrainingPage';
import { ApplicantBookingsPage } from '../../modules/applicant/bookings/ApplicantBookingsPage';
import { ApplicantCorporatePage } from '../../modules/applicant/corporate/ApplicantCorporatePage';
import { ApplicantDashboardPage } from '../../modules/applicant/dashboard/ApplicantDashboardPage';
import { ApplicantReviewsPage } from '../../modules/applicant/reviews/ApplicantReviewsPage';
import { HomePage } from '../../modules/applicant/home/HomePage';
import { ApplicantLayout } from '../../modules/applicant/layouts/ApplicantLayout';
import { ApplicantProfilePage } from '../../modules/applicant/profile/ApplicantProfilePage';
import { ForgotPasswordPage } from '../../modules/auth/pages/ForgotPasswordPage';
import { LoginPage } from '../../modules/auth/pages/LoginPage';
import { RegisterPage } from '../../modules/auth/pages/RegisterPage';
import { ResetPasswordPage } from '../../modules/auth/pages/ResetPasswordPage';
import { VerifyEmailPage } from '../../modules/auth/pages/VerifyEmailPage';
import { NotificationsPage } from '../../modules/notifications/pages/NotificationsPage';
import { AboutPage } from '../../modules/public/pages/AboutPage';
import { CompareTrainersPage } from '../../modules/public/pages/CompareTrainersPage';
import { ContactPage } from '../../modules/public/pages/ContactPage';
import { FaqPage } from '../../modules/public/pages/FaqPage';
import { FindTrainersPage } from '../../modules/public/pages/FindTrainersPage';
import { PublicDemosPage } from '../../modules/public/pages/PublicDemosPage';
import { TrainerPublicDetailPage } from '../../modules/public/pages/TrainerPublicDetailPage';
import { TrainerAvailabilityPage } from '../../modules/trainer/availability/TrainerAvailabilityPage';
import { TrainerBookingsPage } from '../../modules/trainer/bookings/TrainerBookingsPage';
import { TrainerSessionsPage } from '../../modules/trainer/bookings/TrainerSessionsPage';
import { TrainerCorporateInquiriesPage } from '../../modules/trainer/corporate/TrainerCorporateInquiriesPage';
import { TrainerDashboardPage } from '../../modules/trainer/dashboard/TrainerDashboardPage';
import { TrainerDemosPage } from '../../modules/trainer/demos/TrainerDemosPage';
import { TrainerLayout } from '../../modules/trainer/layouts/TrainerLayout';
import { TrainerOfferingsPage } from '../../modules/trainer/offerings/TrainerOfferingsPage';
import { TrainerProfilePage } from '../../modules/trainer/profile/TrainerProfilePage';
import { TrainerSkillsPage } from '../../modules/trainer/skills/TrainerSkillsPage';
import { AccountSettingsPage } from '../../shared/components/AccountSettingsPage';
import { PublicBrandBoundary } from '../../shared/layouts/PublicBrandBoundary';
import { PublicLayout } from '../../shared/layouts/PublicLayout';
import { useAuthStore } from '../../shared/stores/authStore';
import { PermissionGuard } from '../guards/PermissionGuard';
import { ProtectedRoute } from '../guards/ProtectedRoute';
import { RoleGuard } from '../guards/RoleGuard';

const PORTAL_ROUTE_PRIORITIES: Record<
  'ADMIN' | 'TRAINER' | 'APPLICANT',
  Array<{ to: string; permission?: string }>
> = {
  ADMIN: [
    { to: '/admin/dashboard', permission: 'admin.dashboard.view' },
    { to: '/admin/trainers', permission: 'admin.trainers.view' },
    { to: '/admin/bookings', permission: 'admin.bookings.view' },
    { to: '/admin/settings', permission: 'admin.settings.manage' },
    { to: '/admin/notifications' },
  ],
  TRAINER: [
    { to: '/trainer/dashboard', permission: 'trainer.dashboard.view' },
    { to: '/trainer/profile', permission: 'trainer.profile.view' },
    { to: '/trainer/bookings', permission: 'trainer.bookings.view' },
    { to: '/trainer/settings' },
  ],
  APPLICANT: [
    { to: '/applicant/dashboard', permission: 'applicant.dashboard.view' },
    { to: '/applicant/find-trainers', permission: 'applicant.trainers.search' },
    { to: '/applicant/bookings', permission: 'applicant.bookings.view' },
    { to: '/applicant/corporate', permission: 'applicant.corporate.manage' },
    { to: '/applicant/reviews', permission: 'applicant.reviews.create' },
    { to: '/applicant/profile', permission: 'applicant.profile.update' },
    { to: '/applicant/settings' },
  ],
};

const PortalHomeRedirect: React.FC<{ portal: 'ADMIN' | 'TRAINER' | 'APPLICANT' }> = ({
  portal,
}) => {
  const user = useAuthStore((s) => s.user);
  const candidates = PORTAL_ROUTE_PRIORITIES[portal];
  const target =
    candidates.find(
      (c) => !c.permission || !user || user.permissions.includes(c.permission),
    )?.to ?? candidates[candidates.length - 1].to;
  return <Navigate to={target} replace />;
};

export const AppRouter: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/trainers" element={<FindTrainersPage />} />
          <Route path="/trainers/compare" element={<CompareTrainersPage />} />
          <Route path="/trainers/:id" element={<TrainerPublicDetailPage />} />
          <Route path="/demos" element={<PublicDemosPage />} />
          <Route path="/workshops" element={<WorkshopsPage />} />
          <Route path="/workshops/:slug" element={<WorkshopDetailPage />} />
          <Route path="/corporate-training" element={<Navigate to="/#team-training" replace />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/faq" element={<FaqPage />} />
        </Route>

        <Route element={<PublicBrandBoundary />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/guest-booking-approval" element={<GuestBookingApprovalPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/accept-trainer-invite" element={<ResetPasswordPage invitation />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          {/* MODULE A: ADMIN PORTAL */}
          <Route element={<RoleGuard allowedRoles={['ADMIN']} />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<PortalHomeRedirect portal="ADMIN" />} />
              <Route
                path="dashboard"
                element={
                  <PermissionGuard permission="admin.dashboard.view" showDenied>
                    <AdminDashboardPage />
                  </PermissionGuard>
                }
              />
              <Route
                path="trainers"
                element={
                  <PermissionGuard permission="admin.trainers.view" showDenied>
                    <AdminTrainersPage />
                  </PermissionGuard>
                }
              />
              <Route
                path="interviews"
                element={
                  <PermissionGuard permission="admin.trainers.view" showDenied>
                    <AdminInterviewsPage />
                  </PermissionGuard>
                }
              />
              <Route
                path="payments"
                element={
                  <PermissionGuard permission="admin.corporate.manage" showDenied>
                    <AdminPaymentsPage />
                  </PermissionGuard>
                }
              />
              <Route
                path="trainers/compare"
                element={
                  <PermissionGuard permission="applicant.trainers.search" showDenied>
                    <CompareTrainersPage inPortal />
                  </PermissionGuard>
                }
              />
              <Route
                path="trainers/:id"
                element={
                  <PermissionGuard permission="admin.trainers.view" showDenied>
                    <AdminTrainerDetailPage />
                  </PermissionGuard>
                }
              />
              <Route
                path="training"
                element={
                  <PermissionGuard permission="admin.training.manage" showDenied>
                    <AdminTrainingPage />
                  </PermissionGuard>
                }
              />
              <Route
                path="workshops"
                element={
                  <PermissionGuard permission="admin.training.manage" showDenied>
                    <AdminWorkshopsPage />
                  </PermissionGuard>
                }
              />
              <Route
                path="availability"
                element={
                  <PermissionGuard permission="admin.availability.manage" showDenied>
                    <AdminAvailabilityPage />
                  </PermissionGuard>
                }
              />
              <Route
                path="bookings"
                element={
                  <PermissionGuard permission="admin.bookings.view" showDenied>
                    <AdminBookingsPage />
                  </PermissionGuard>
                }
              />
              <Route
                path="inquiries"
                element={
                  <PermissionGuard permission="admin.inquiries.view" showDenied>
                    <AdminInquiriesPage />
                  </PermissionGuard>
                }
              />
              <Route
                path="corporate"
                element={
                  <PermissionGuard permission="admin.corporate.manage" showDenied>
                    <AdminCorporatePage />
                  </PermissionGuard>
                }
              />
              <Route
                path="applicants"
                element={
                  <PermissionGuard permission="admin.applicants.manage" showDenied>
                    <AdminApplicantsPage />
                  </PermissionGuard>
                }
              />
              <Route
                path="reviews"
                element={
                  <PermissionGuard permission="admin.reviews.moderate" showDenied>
                    <AdminReviewsPage />
                  </PermissionGuard>
                }
              />
              <Route
                path="reports"
                element={
                  <PermissionGuard permission="admin.reports.view" showDenied>
                    <AdminReportsPage />
                  </PermissionGuard>
                }
              />
              <Route
                path="skills"
                element={
                  <PermissionGuard permission="admin.skills.manage" showDenied>
                    <AdminSkillsPage />
                  </PermissionGuard>
                }
              />
              <Route path="notifications" element={<AdminNotificationsPage />} />
              <Route
                path="settings"
                element={
                  <PermissionGuard permission="admin.settings.manage" showDenied>
                    <AdminSettingsPage />
                  </PermissionGuard>
                }
              />
            </Route>
          </Route>

          {/* MODULE B: TRAINER PORTAL */}
          <Route element={<RoleGuard allowedRoles={['TRAINER']} />}>
            <Route path="/trainer" element={<TrainerLayout />}>
              <Route index element={<PortalHomeRedirect portal="TRAINER" />} />
              <Route
                path="dashboard"
                element={
                  <PermissionGuard permission="trainer.dashboard.view" showDenied>
                    <TrainerDashboardPage />
                  </PermissionGuard>
                }
              />
              <Route
                path="profile"
                element={
                  <PermissionGuard permission="trainer.profile.view" showDenied>
                    <TrainerProfilePage />
                  </PermissionGuard>
                }
              />
              <Route
                path="skills"
                element={
                  <PermissionGuard permission="trainer.skills.manage" showDenied>
                    <TrainerSkillsPage />
                  </PermissionGuard>
                }
              />
              <Route
                path="demos"
                element={
                  <PermissionGuard permission="trainer.demos.manage" showDenied>
                    <TrainerDemosPage />
                  </PermissionGuard>
                }
              />
              <Route
                path="offerings"
                element={
                  <PermissionGuard permission="trainer.offerings.manage" showDenied>
                    <TrainerOfferingsPage />
                  </PermissionGuard>
                }
              />
              <Route
                path="availability"
                element={
                  <PermissionGuard permission="trainer.availability.manage" showDenied>
                    <TrainerAvailabilityPage />
                  </PermissionGuard>
                }
              />
              <Route
                path="bookings"
                element={
                  <PermissionGuard permission="trainer.bookings.view" showDenied>
                    <TrainerBookingsPage />
                  </PermissionGuard>
                }
              />
              <Route
                path="sessions"
                element={
                  <PermissionGuard permission="trainer.sessions.view" showDenied>
                    <TrainerSessionsPage />
                  </PermissionGuard>
                }
              />
              <Route
                path="corporate-inquiries"
                element={
                  <PermissionGuard permission="trainer.bookings.view" showDenied>
                    <TrainerCorporateInquiriesPage />
                  </PermissionGuard>
                }
              />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="settings" element={<AccountSettingsPage />} />
            </Route>
          </Route>

          {/* MODULE C: APPLICANT PORTAL */}
          <Route element={<RoleGuard allowedRoles={['APPLICANT']} />}>
            <Route path="/applicant" element={<ApplicantLayout />}>
              <Route index element={<PortalHomeRedirect portal="APPLICANT" />} />
              <Route
                path="dashboard"
                element={
                  <PermissionGuard permission="applicant.dashboard.view" showDenied>
                    <ApplicantDashboardPage />
                  </PermissionGuard>
                }
              />
              <Route
                path="find-trainers"
                element={
                  <PermissionGuard permission="applicant.trainers.search" showDenied>
                    <FindTrainersPage inPortal />
                  </PermissionGuard>
                }
              />
              <Route
                path="trainers/:id"
                element={
                  <PermissionGuard permission="applicant.trainers.view" showDenied>
                    <TrainerPublicDetailPage inPortal />
                  </PermissionGuard>
                }
              />
              <Route
                path="bookings"
                element={
                  <PermissionGuard permission="applicant.bookings.view" showDenied>
                    <ApplicantBookingsPage />
                  </PermissionGuard>
                }
              />
              <Route
                path="corporate"
                element={
                  <PermissionGuard permission="applicant.corporate.manage" showDenied>
                    <ApplicantCorporatePage />
                  </PermissionGuard>
                }
              />
              <Route
                path="reviews"
                element={
                  <PermissionGuard permission="applicant.reviews.create" showDenied>
                    <ApplicantReviewsPage />
                  </PermissionGuard>
                }
              />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route
                path="profile"
                element={
                  <PermissionGuard permission="applicant.profile.update" showDenied>
                    <ApplicantProfilePage />
                  </PermissionGuard>
                }
              />
              <Route path="settings" element={<AccountSettingsPage />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};
