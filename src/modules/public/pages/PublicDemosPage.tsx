import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  Pagination,
  SearchBar,
  VideoPlayer,
} from '../../../shared/components';
import { useDebounce } from '../../../shared/hooks/useDebounce';
import { publicApi } from '../services/publicApi';

export const PublicDemosPage: React.FC = () => {
  const [searchText, setSearchText] = useState('');
  const debouncedQ = useDebounce(searchText, 300);
  const [categoryId, setCategoryId] = useState('');
  const [skillId, setSkillId] = useState('');
  const [page, setPage] = useState(1);

  const { data: categories = [] } = useQuery({
    queryKey: ['public-skills-demos-filter'],
    queryFn: () => publicApi.listSkills(),
  });

  const skills = useMemo(() => {
    if (!categoryId) return categories.flatMap((c) => c.skills);
    return categories.find((c) => c.id === categoryId)?.skills ?? [];
  }, [categories, categoryId]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['public-demos', { q: debouncedQ, categoryId, skillId, page }],
    queryFn: () =>
      publicApi.listDemos({
        q: debouncedQ || undefined,
        categoryId: categoryId || undefined,
        skillId: skillId || undefined,
        page,
        limit: 12,
      }),
  });

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="rounded-card fmt-page-lead border border-brand-border p-5 sm:p-6 space-y-1.5">
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white border border-brand-border text-[11px] font-semibold text-brand-primary">
          WATCH BEFORE YOU BOOK
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold text-brand-text">
          Watch verified skill demos
        </h1>
        <p className="text-sm text-brand-muted max-w-2xl">
          Watch Admin-reviewed sample teaching sessions from published trainers before submitting a
          booking request.
        </p>
      </div>

      {/* Filters */}
      <div className="fmt-directory-search grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-6">
          <SearchBar
            value={searchText}
            onChange={(val) => {
              setSearchText(val);
              setPage(1);
            }}
            placeholder="Search demo title, skill, or trainer name..."
          />
        </div>
        <div className="md:col-span-3">
          <select
            aria-label="Filter demos by category"
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setSkillId('');
              setPage(1);
            }}
            className="w-full h-11 px-3 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div className="md:col-span-3">
          <select
            aria-label="Filter demos by skill"
            value={skillId}
            onChange={(e) => {
              setSkillId(e.target.value);
              setPage(1);
            }}
            className="w-full h-11 px-3 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text"
          >
            <option value="">All Skills</option>
            {skills.map((sk) => (
              <option key={sk.id} value={sk.id}>{sk.name}</option>
            ))}
          </select>
        </div>
      </div>

      {isLoading ? (
        <LoadingSkeleton variant="card" rows={6} />
      ) : isError ? (
        <ErrorState message="Could not load skill demo videos." onRetry={() => refetch()} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          title="No approved demo videos found"
          description="Only Admin-approved teaching demos from published trainers appear in the public showcase."
        />
      ) : (
        <>
          <div className="fmt-demo-grid">
            {data.items.map((demo) => (
              <article
                key={demo.id}
                className="fmt-demo-card rounded-card border border-brand-border bg-white p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="fmt-demo-title text-brand-text line-clamp-2">{demo.title}</h2>
                    <Badge variant="brand">{demo.skillName}</Badge>
                  </div>
                  <VideoPlayer className="fmt-demo-player" src={demo.videoUrl} title={demo.title} demoId={demo.id} managed={demo.mediaManaged} />
                  {demo.description && (
                    <p className="text-xs text-brand-muted line-clamp-2">{demo.description}</p>
                  )}
                </div>

                <div className="fmt-demo-footer pt-3 border-t border-brand-border flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <Avatar src={demo.trainerPhotoUrl} name={demo.trainerName} size="sm" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-brand-text truncate">{demo.trainerName}</p>
                      <p className="text-[11px] text-brand-muted truncate">{demo.categoryName}</p>
                    </div>
                  </div>
                  <Link to={`/trainers/${demo.trainerId}`}>
                    <Button size="sm" variant="outline">View Profile</Button>
                  </Link>
                </div>
              </article>
            ))}
          </div>

          <Pagination
            page={data.meta.page}
            totalPages={data.meta.totalPages}
            totalItems={data.meta.total}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
};
