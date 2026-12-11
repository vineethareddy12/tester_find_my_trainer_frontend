import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Star } from 'lucide-react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from '../../../shared/components';
import { publicApi, PublicTrainerDetail } from '../services/publicApi';

export const CompareTrainersPage: React.FC<{ inPortal?: boolean }> = ({ inPortal = false }) => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const originSearch = typeof location.state?.originSearch === 'string' &&
    location.state.originSearch.startsWith('?') ? location.state.originSearch : '';
  const browsePath = inPortal ? '/applicant/find-trainers' : '/trainers';
  const trainerPath = (id: string) => inPortal ? `/applicant/trainers/${id}` : `/trainers/${id}`;

  const ids = (searchParams.get('ids') ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3);

  const { data: trainers, isLoading, isError, refetch } = useQuery({
    queryKey: ['public-compare-trainers', ids],
    queryFn: () => Promise.all(ids.map((id) => publicApi.getTrainerDetail(id))),
    enabled: ids.length >= 2,
  });

  if (ids.length < 2) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12">
        <EmptyState
          title="Select 2 to 3 trainers to compare"
          description="Return to Find Trainers and check Compare on at least two verified trainer cards."
          action={
            <Link to={{ pathname: browsePath, search: originSearch }}>
              <Button size="sm">Browse Trainers</Button>
            </Link>
          }
        />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8">
        <LoadingSkeleton variant="card" rows={3} />
      </div>
    );
  }

  if (isError || !trainers) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12">
        <ErrorState message="Could not load comparison profiles." onRetry={() => refetch()} />
      </div>
    );
  }

  const attributes: Array<{ label: string; getValue: (t: PublicTrainerDetail) => React.ReactNode }> = [
    {
      label: 'Experience',
      getValue: (t) => `${t.experienceYears} years`,
    },
    {
      label: 'Skills',
      getValue: (t) => (
        <div className="flex flex-wrap gap-1">
          {t.skills.map((s) => (
            <Badge key={s.id} variant="neutral">{s.name}</Badge>
          ))}
        </div>
      ),
    },
    {
      label: 'Delivery Modes',
      getValue: (t) => t.modes.join(', ') || 'Mode by arrangement',
    },
    {
      label: 'Fee',
      getValue: () => 'Quoted by Admin',
    },
    {
      label: 'Approved Demos',
      getValue: (t) => `${t.approvedDemos.length} verified demo${t.approvedDemos.length === 1 ? '' : 's'}`,
    },
    {
      label: 'Location / Cities',
      getValue: (t) => (t.offlineCities.length > 0 ? t.offlineCities.join(', ') : t.city || 'Remote'),
    },
    {
      label: 'Languages',
      getValue: (t) => t.languages.join(', ') || 'English',
    },
    {
      label: 'Rating',
      getValue: (t) =>
        t.rating !== null ? (
          <span className="inline-flex items-center gap-1 font-medium">
            <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-400" />
            {t.rating} ({t.reviewCount})
          </span>
        ) : (
          'New verified trainer'
        ),
    },
  ];

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="fmt-page-lead flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Link to={{ pathname: browsePath, search: originSearch }} className="text-xs font-medium text-brand-primary hover:underline inline-flex items-center gap-1 mb-1">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Find Trainers
          </Link>
          <h1 className="fmt-page-title text-2xl font-bold text-brand-text">Compare Verified Trainers</h1>
        </div>
      </div>

      {/* Mobile: Vertical Stacked Comparison Cards (Zero Horizontal Overflow) */}
      <div className="md:hidden space-y-4">
        {trainers.map((t) => (
          <div key={t.id} className="rounded-card border border-brand-border bg-white p-5 space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-brand-border">
              <Avatar src={t.photoUrl} name={t.fullName} size="md" />
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-brand-text truncate">{t.fullName}</h2>
                <p className="text-xs text-brand-muted truncate">{t.headline ?? 'Verified Trainer'}</p>
              </div>
            </div>
            <dl className="space-y-2.5 text-sm">
              {attributes.map((attr) => (
                <div key={attr.label} className="flex flex-col gap-0.5">
                  <dt className="text-xs font-medium text-brand-muted">{attr.label}</dt>
                  <dd className="text-brand-text">{attr.getValue(t)}</dd>
                </div>
              ))}
            </dl>
            <Button fullWidth size="sm" onClick={() => navigate(trainerPath(t.id), { state: { originSearch } })}>
              View Full Profile
            </Button>
          </div>
        ))}
      </div>

      {/* Desktop / Tablet: Side-by-Side Structured Grid */}
      <div className="hidden md:block rounded-card border border-brand-border bg-white overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-brand-border bg-brand-light/40">
              <th className="p-4 text-xs font-semibold uppercase tracking-wide text-brand-muted w-48">
                Comparison Attribute
              </th>
              {trainers.map((t) => (
                <th key={t.id} className="p-4 align-top">
                  <div className="flex items-center gap-3">
                    <Avatar src={t.photoUrl} name={t.fullName} size="md" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-brand-text">{t.fullName}</p>
                      <p className="text-xs text-brand-muted font-normal line-clamp-1">
                        {t.headline ?? 'Verified Trainer'}
                      </p>
                    </div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {attributes.map((attr) => (
              <tr key={attr.label} className="border-b border-brand-border last:border-b-0">
                <td className="p-4 text-xs font-semibold text-brand-muted bg-brand-light/20 align-top">
                  {attr.label}
                </td>
                {trainers.map((t) => (
                  <td key={t.id} className="p-4 text-sm text-brand-text align-top">
                    {attr.getValue(t)}
                  </td>
                ))}
              </tr>
            ))}
            <tr>
              <td className="p-4 bg-brand-light/20" />
              {trainers.map((t) => (
                <td key={t.id} className="p-4">
                  <Button size="sm" fullWidth onClick={() => navigate(trainerPath(t.id), { state: { originSearch } })}>
                    View Profile
                  </Button>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};
