import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Calendar, Clock, FileText, MapPin } from 'lucide-react';
import { Badge, Button, EmptyState, Input, LoadingSkeleton, Select } from '../../../shared/components';
const formatCurrency = (amount: number, currency = 'INR') =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount);
import { workshopsApi } from '../../workshops/services/workshopsApi';

export const WorkshopsPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [mode, setMode] = useState('ALL');
  const [upcomingOnly, setUpcomingOnly] = useState(false);

  const { data: workshops = [], isLoading } = useQuery({
    queryKey: ['public-workshops', search, category, mode, upcomingOnly],
    queryFn: () => workshopsApi.listPublic({ search: search || undefined, category, mode, upcomingOnly }),
  });

  const categories = useMemo(() => {
    const set = new Set<string>(workshops.map((w) => w.category).filter(Boolean));
    return ['ALL', ...Array.from(set)];
  }, [workshops]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="space-y-2 max-w-3xl">
        <Badge variant="brand">Hands-On Learning</Badge>
        <h1 className="text-3xl font-bold text-brand-text">Workshops &amp; Bootcamps</h1>
        <p className="text-sm text-brand-muted">
          Explore structured, instructor-led workshops with detailed course curricula. Download the syllabus PDF or send an inquiry for your team or yourself.
        </p>
      </div>

      {/* Search & Filters */}
      <div className="rounded-card border border-brand-border bg-white p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-end">
        <div className="flex-1">
          <Input
            label="Search Workshops"
            placeholder="Search by title, topic, category, or curriculum..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="w-full md:w-64 shrink-0">
          <Select
            label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            options={categories.map((c) => ({ label: c === 'ALL' ? 'All Categories' : c, value: c }))}
          />
        </div>
        <div className="w-full md:w-36 shrink-0">
          <Select
            label="Mode"
            value={mode}
            onChange={(e) => setMode(e.target.value)}
            options={[
              { label: 'All Modes', value: 'ALL' },
              { label: 'Online', value: 'ONLINE' },
              { label: 'Offline', value: 'OFFLINE' },
              { label: 'Hybrid', value: 'HYBRID' },
            ]}
          />
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-medium text-brand-text h-10 px-2 cursor-pointer">
          <input
            type="checkbox"
            checked={upcomingOnly}
            onChange={(e) => setUpcomingOnly(e.target.checked)}
            className="rounded border-brand-border"
          />
          Upcoming only
        </label>
        {(search || category !== 'ALL' || mode !== 'ALL' || upcomingOnly) && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSearch('');
              setCategory('ALL');
              setMode('ALL');
              setUpcomingOnly(false);
            }}
          >
            Reset
          </Button>
        )}
      </div>

      {isLoading ? (
        <LoadingSkeleton rows={4} />
      ) : workshops.length === 0 ? (
        <EmptyState
          title="No workshops found"
          description="Try adjusting your search or filters, or check back soon for upcoming workshops."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {workshops.map((w) => (
            <div
              key={w.id}
              className="rounded-card border border-brand-border bg-white overflow-hidden flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="h-1.5 w-full bg-brand-primary" />
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="brand">{w.category}</Badge>
                    <Badge variant="neutral">{w.mode}</Badge>
                    <Badge variant="success">Customizable</Badge>
                  </div>
                  <h2 className="text-lg font-bold text-brand-text leading-snug">{w.title}</h2>
                  <p className="text-xs text-brand-muted line-clamp-3 leading-relaxed">{w.shortDescription}</p>
                  <div className="rounded-control bg-brand-light/40 border border-brand-border/60 p-3 space-y-1.5 text-xs text-brand-text">
                    <p className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5 text-brand-primary shrink-0" />
                      <span>{w.duration}</span>
                    </p>
                    {w.upcomingDate && (
                      <p className="flex items-center gap-2">
                        <Calendar className="h-3.5 w-3.5 text-brand-primary shrink-0" />
                        <span>{new Date(w.upcomingDate).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</span>
                      </p>
                    )}
                    {w.locationOrPlatform && (
                      <p className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 text-brand-primary shrink-0" />
                        <span className="truncate">{w.locationOrPlatform}</span>
                      </p>
                    )}
                    {w.curriculumPdfUrl && (
                      <p className="flex items-center gap-2 text-brand-primary font-medium">
                        <FileText className="h-3.5 w-3.5 shrink-0" />
                        <span>Curriculum PDF available</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-brand-border flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-brand-muted">Fee</p>
                    <span className="text-base font-bold text-brand-text">
                      {w.fee !== null ? formatCurrency(w.fee, w.currency) : 'Custom Pricing'}
                    </span>
                  </div>
                  <Link to={`/workshops/${w.slug}`}>
                    <Button size="sm">View Full Details</Button>
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
