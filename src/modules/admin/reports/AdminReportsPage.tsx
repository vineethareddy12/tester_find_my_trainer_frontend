import React, { useState } from 'react';
import { formatPaymentAmount } from '../payments/formatPaymentAmount';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  BarChart3,
  Building2,
  CalendarCheck,
  Clock,
  CreditCard,
  Download,
  GraduationCap,
  Layers,
  Star,
  Users,
} from 'lucide-react';
import {
  Badge,
  Button,
  DataTable,
  DataTableColumn,
  ErrorState,
  LoadingSkeleton,
  PageHeader,
  StatCard,
  Tabs,
} from '../../../shared/components';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { getApiErrorMessage } from '../../../shared/services/apiClient';
import {
  ChartCountItemDto,
  RecentActivityItemDto,
  TopTrainerReportDto,
  reportsApi,
} from './services/reportsApi';

type ReportTab = 'OVERVIEW' | 'TRAINERS' | 'APPLICANTS' | 'BOOKINGS' | 'SKILLS' | 'CORPORATE';

const REPORT_TABS: Array<{ value: ReportTab; label: string }> = [
  { value: 'OVERVIEW', label: 'Overview & Trends' },
  { value: 'TRAINERS', label: 'Trainer Reports' },
  { value: 'APPLICANTS', label: 'Applicant Reports' },
  { value: 'BOOKINGS', label: 'Booking Reports' },
  { value: 'SKILLS', label: 'Skill Demand' },

];

const HorizontalBarChart: React.FC<{
  title: string;
  items: ChartCountItemDto[];
  emptyText?: string;
}> = ({ title, items, emptyText = 'No data recorded yet' }) => {
  const maxVal = Math.max(1, ...items.map((i) => i.count));
  const palette = ['#194EDD', '#3974E9', '#6894E9', '#9BB7EB'];

  return (
    <div className="rounded-card border border-brand-border bg-white p-5 space-y-4">
      <h3 className="text-sm font-semibold text-brand-text flex items-center gap-2">
        <BarChart3 className="h-4 w-4 text-brand-primary" />
        {title}
      </h3>
      {items.length === 0 ? (
        <p className="text-xs text-brand-muted py-4">{emptyText}</p>
      ) : (
        <div className="space-y-3">
          {items.map((item, idx) => {
            const pct = Math.max(4, Math.round((item.count / maxVal) * 100));
            const color = palette[idx % palette.length];
            const textOnBarDark = idx % palette.length < 2;
            return (
              <div key={item.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-medium text-brand-text truncate">{item.label}</span>
                  <span className="font-semibold text-brand-primary tabular-nums shrink-0">
                    {item.count}
                  </span>
                </div>
                <div className="h-3 w-full rounded-full bg-brand-light overflow-hidden border border-brand-border/60">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: color,
                      opacity: textOnBarDark ? 1 : 0.9,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const AdminReportsPage: React.FC = () => {
  const showToast = useToastStore((s) => s.showToast);
  const [tab, setTab] = useState<ReportTab>('OVERVIEW');
  const [downloading, setDownloading] = useState<string | null>(null);

  const summaryQuery = useQuery({
    queryKey: ['admin', 'reports', 'summary'],
    queryFn: () => reportsApi.getSummary(6),
  });

  const handleExport = async (type: 'bookings' | 'trainers' | 'applicants' | 'skills' | 'corporate') => {
    try {
      setDownloading(type);
      await reportsApi.downloadCsv(type);
      showToast(`Exported ${type} CSV report`, 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'CSV export failed'), 'error');
    } finally {
      setDownloading(null);
    }
  };

  const summary = summaryQuery.data;

  const trainerColumns: DataTableColumn<TopTrainerReportDto>[] = [
    {
      key: 'name',
      header: 'Trainer',
      render: (t) => (
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-brand-text">{t.fullName}</span>
          <Badge variant={t.isPublished ? 'success' : 'neutral'}>
            {t.isPublished ? 'Published' : 'Unpublished'}
          </Badge>
        </div>
      ),
    },
    {
      key: 'rating',
      header: 'Avg Rating',
      render: (t) => (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-text tabular-nums">
          <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
          {t.averageRating !== null ? t.averageRating.toFixed(1) : 'N/A'} ({t.reviewCount} reviews)
        </span>
      ),
    },
    {
      key: 'sessions',
      header: 'Sessions',
      render: (t) => (
        <span className="text-xs text-brand-muted tabular-nums">
          {t.completedSessions} completed • {t.confirmedSessions} confirmed
        </span>
      ),
    },
  ];

  const activityColumns: DataTableColumn<RecentActivityItemDto>[] = [
    {
      key: 'action',
      header: 'Governance Action',
      render: (a) => (
        <div>
          <p className="text-xs font-semibold text-brand-primary">{a.action}</p>
          <p className="text-xs text-brand-muted">{a.targetEntity}</p>
        </div>
      ),
    },
    {
      key: 'actor',
      header: 'Admin Actor',
      render: (a) => <span className="text-xs text-brand-text">{a.actorName}</span>,
    },
    {
      key: 'date',
      header: 'Timestamp',
      render: (a) => (
        <span className="text-xs text-brand-muted tabular-nums">
          {new Date(a.createdAt).toLocaleString()}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Operational Analytics"
        description="Real-time PostgreSQL aggregations across trainer onboarding, applicant demand, turnaround speed, and safe CSV exports."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              loading={downloading === 'bookings'}
              onClick={() => handleExport('bookings')}
            >
              <Download className="h-4 w-4 mr-1.5" />
              Export Bookings CSV
            </Button>
            <Button
              size="sm"
              variant="outline"
              loading={downloading === 'trainers'}
              onClick={() => handleExport('trainers')}
            >
              <Download className="h-4 w-4 mr-1.5" />
              Export Trainers CSV
            </Button>
          </div>
        }
      />

      <Tabs items={REPORT_TABS} value={tab} onChange={(v) => setTab(v as ReportTab)} />

      {summaryQuery.isLoading ? (
        <LoadingSkeleton rows={5} />
      ) : summaryQuery.isError ? (
        <ErrorState
          title="Could not load analytics summary"
          message={getApiErrorMessage(summaryQuery.error)}
          onRetry={() => summaryQuery.refetch()}
        />
      ) : summary ? (
        <div className="space-y-6">
          {/* Primary KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard
              title="Trainers"
              value={summary.kpis.totalTrainers}
              subtitle={`${summary.kpis.publishedTrainers} published • ${summary.kpis.pendingTrainerApprovals} pending`}
              icon={<GraduationCap className="h-5 w-5" />}
            />
            <StatCard
              title="Applicants"
              value={summary.kpis.totalApplicants}
              subtitle={`${summary.kpis.studentApplicants} students • ${summary.kpis.corporateApplicants} corporate (${summary.kpis.repeatApplicantRatePct}% repeat)`}
              icon={<Users className="h-5 w-5" />}
            />
            <StatCard
              title="Bookings"
              value={summary.kpis.totalBookings}
              subtitle={`${summary.kpis.confirmedBookings} confirmed • ${summary.kpis.completedBookings} completed`}
              icon={<CalendarCheck className="h-5 w-5" />}
            />
            <StatCard
              title="Avg Turnaround"
              value={`${summary.kpis.averageTurnaroundHours}h`}
              subtitle={`${summary.kpis.pendingReviewsModeration} review(s) awaiting moderation`}
              icon={<Clock className="h-5 w-5" />}
            />
          </div>

          {tab === 'OVERVIEW' && (
            <>
              <section className="rounded-card border border-brand-border bg-white p-5 space-y-3">
                <h3 className="font-semibold">Booking payment totals</h3>
                <p className="text-xs text-brand-muted">All confirmed or completed bookings, including confirmed bookings being rescheduled. Received amounts are manually recorded; cancelled bookings, voided receipts and original unlinked records are excluded.</p>
                {summary.bookingPayments.length ? (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[420px] text-left text-sm">
                      <thead><tr>{['Currency', 'Booked fees', 'Received', 'Outstanding'].map(label => <th key={label} scope="col" className="p-2">{label}</th>)}</tr></thead>
                      <tbody>{summary.bookingPayments.map(row => (
                        <tr className="border-t border-brand-border" key={row.currency}>
                          <th scope="row" className="p-2">{row.currency}</th>
                          <td className="p-2">{formatPaymentAmount(row.currency, row.booked)}</td>
                          <td className="p-2">{formatPaymentAmount(row.currency, row.received)}</td>
                          <td className="p-2">{formatPaymentAmount(row.currency, row.outstanding)}</td>
                        </tr>
                      ))}</tbody>
                    </table>
                  </div>
                ) : <p className="text-sm text-brand-muted">No confirmed booking fees yet.</p>}
              </section>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <HorizontalBarChart
                  title="Monthly Booking Trends (Last 6 Months)"
                  items={summary.monthlyBookingTrends}
                />
                <HorizontalBarChart
                  title="Top Requested Skills"
                  items={summary.skillDemand}
                />
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-brand-text flex items-center gap-2">
                  <Activity className="h-4 w-4 text-brand-primary" />
                  Recent Admin Audit Activity
                </h3>
                <DataTable
                  columns={activityColumns}
                  rows={summary.recentActivity}
                  rowKey={(a) => a.id}
                  emptyTitle="No recent activity logged"
                />
              </div>
            </>
          )}

          {tab === 'TRAINERS' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <Button
                  size="sm"
                  variant="outline"
                  loading={downloading === 'trainers'}
                  onClick={() => handleExport('trainers')}
                >
                  <Download className="h-4 w-4 mr-1.5" />
                  Download Trainers CSV
                </Button>
              </div>
              <DataTable
                columns={trainerColumns}
                rows={summary.topTrainers}
                rowKey={(t) => t.id}
                emptyTitle="No trainers found"
              />
            </div>
          )}

          {tab === 'APPLICANTS' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <Button
                  size="sm"
                  variant="outline"
                  loading={downloading === 'applicants'}
                  onClick={() => handleExport('applicants')}
                >
                  <Download className="h-4 w-4 mr-1.5" />
                  Download Applicants CSV
                </Button>
              </div>
              <HorizontalBarChart
                title="Applicant Segment Breakdown"
                items={[
                  { label: 'Students / Individual Professionals', count: summary.kpis.studentApplicants },
                  { label: 'Corporate Organizations', count: summary.kpis.corporateApplicants },
                ]}
              />
            </div>
          )}

          {tab === 'BOOKINGS' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <HorizontalBarChart
                title="Booking Status Distribution"
                items={summary.bookingStatusDistribution}
              />
              <HorizontalBarChart
                title="Delivery Mode Split"
                items={summary.modeDistribution}
              />
            </div>
          )}

          {tab === 'SKILLS' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <Button
                  size="sm"
                  variant="outline"
                  loading={downloading === 'skills'}
                  onClick={() => handleExport('skills')}
                >
                  <Download className="h-4 w-4 mr-1.5" />
                  Download Skill Demand CSV
                </Button>
              </div>
              <HorizontalBarChart
                title="Most Requested Skills & Technologies"
                items={summary.skillDemand}
              />
            </div>
          )}

          {tab === 'CORPORATE' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <StatCard
                  title="Corporate Inquiries"
                  value={summary.kpis.totalCorporateRequests}
                  subtitle={`${summary.kpis.confirmedCorporateBookings} confirmed enterprise bookings`}
                  icon={<Building2 className="h-5 w-5" />}
                />
                <StatCard
                  title="Payment Gateway Adapter"
                  value={summary.kpis.paymentGateway.mode === 'live_gateway' ? 'Live' : 'Manual Invoicing'}
                  subtitle={summary.kpis.paymentGateway.message}
                  icon={<CreditCard className="h-5 w-5" />}
                />
              </div>
              <div className="flex justify-end">
                <Button
                  size="sm"
                  variant="outline"
                  loading={downloading === 'corporate'}
                  onClick={() => handleExport('corporate')}
                >
                  <Layers className="h-4 w-4 mr-1.5" />
                  Download Corporate Report CSV
                </Button>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
};
