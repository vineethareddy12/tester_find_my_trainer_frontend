import React from 'react';
import { Link } from 'react-router-dom';

export const TRAINER_REVIEW_AREAS = [
  { key: 'CONTACT', label: 'Name or phone', path: '/trainer/profile' },
  { key: 'HEADLINE', label: 'Professional headline', path: '/trainer/profile' },
  { key: 'EXPERTISE', label: 'Primary expertise', path: '/trainer/profile' },
  { key: 'EXPERIENCE', label: 'Teaching or work experience', path: '/trainer/profile' },
  { key: 'CITY', label: 'City / location', path: '/trainer/profile' },
  { key: 'BIO', label: 'Professional bio', path: '/trainer/profile' },
  { key: 'SKILLS', label: 'Teaching skills', path: '/trainer/skills' },
  { key: 'DOCUMENTS', label: 'Resume or documents', path: '/trainer/profile' },
  { key: 'CERTIFICATIONS', label: 'Certifications', path: '/trainer/profile' },
  { key: 'DELIVERY', label: 'Delivery preferences', path: '/trainer/offerings' },
  { key: 'OTHER', label: 'Other profile details', path: '/trainer/profile' },
] as const;

export const TrainerProfileReviewFeedback: React.FC<{
  fields?: string[];
  notes: string | null;
  trainerView?: boolean;
}> = ({ fields, notes, trainerView = false }) => {
  const areas = TRAINER_REVIEW_AREAS.filter((area) => fields?.includes(area.key));
  return (
    <section className="space-y-2 rounded-control border border-amber-300 bg-amber-50 p-3">
      <h3 className="text-sm font-semibold text-amber-950">Profile Updates Requested</h3>
      {areas.length > 0 && <ul className="list-disc space-y-1 ps-4 text-xs">
        {areas.map((area) => <li key={area.key}>{trainerView ? (
          <Link to={area.path} className="font-medium text-brand-primary underline">{area.label}</Link>
        ) : area.label}</li>)}
      </ul>}
      {notes && <p className="whitespace-pre-wrap break-words text-xs text-amber-950">{notes}</p>}
      {trainerView && <p className="text-xs text-amber-950">Save your changes. Admin will review the profile again before it can be published.</p>}
    </section>
  );
};
