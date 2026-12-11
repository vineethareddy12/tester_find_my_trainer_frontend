import React from 'react';
import { Breadcrumb, BreadcrumbItem } from './Breadcrumb';

export interface PageHeaderProps {
  title: string;
  description?: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: React.ReactNode;
  workspaceIntro?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  description,
  breadcrumbs,
  actions,
  workspaceIntro,
}) => {
  return (
    <div className={`fmt-page-header flex flex-col gap-3 pb-5 border-b border-brand-border mb-6 ${workspaceIntro ? "fmt-overview-hero" : ""}`}>
      {breadcrumbs && breadcrumbs.length > 0 && <Breadcrumb items={breadcrumbs} />}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          {workspaceIntro && <p className="fmt-workspace-kicker">{workspaceIntro}</p>}
          <h1 className="text-xl sm:text-2xl font-bold text-brand-text tracking-tight">
            {title}
          </h1>
          {description && (
            <p className="mt-1 text-sm text-brand-muted max-w-2xl">{description}</p>
          )}
        </div>
        {actions && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
};
