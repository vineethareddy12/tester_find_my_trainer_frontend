import React from 'react';
import { ArrowUpRight, BadgeCheck, Briefcase, Languages, MapPin, Monitor, PlayCircle, Star } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';
import { Avatar } from './Avatar';
import { Badge } from './Badge';
import { Button } from './Button';

export interface TrainerCardProps {
  name: string;
  publicCard?: boolean;
  headline: string;
  photoUrl?: string | null;
  experienceYears: number;
  skills: string[];
  modesLabel: string;
  location?: string | null;
  languages: string[];
  rating?: number;
  reviewCount?: number;
  startingPrice?: number | null;
  currency?: string;
  hasApprovedDemo?: boolean;
  onViewProfile: () => void;
  onRequestBooking?: () => void;
}

export const TrainerCard: React.FC<TrainerCardProps> = ({
  name,
  publicCard = false,
  headline,
  photoUrl,
  experienceYears,
  skills,
  modesLabel,
  location,
  languages,
  rating,
  reviewCount,
  startingPrice,
  currency = 'INR',
  hasApprovedDemo = false,
  onViewProfile,
  onRequestBooking,
}) => {
  if (publicCard) {
    const reviewed = rating !== undefined && Boolean(reviewCount && reviewCount > 0);
    return (
      <article className="fmt-trainer-card">
        <div className="fmt-trainer-cover">
          <Avatar src={photoUrl} name={name} size="lg" className="fmt-trainer-avatar" />
          <span className="fmt-trainer-verified"><BadgeCheck size={14} aria-hidden="true" /> Verified trainer</span>
        </div>
        <div className="fmt-trainer-body">
          <div className="fmt-trainer-name">
            <h3>{name}</h3>
            {reviewed && <span><Star size={14} fill="currentColor" aria-hidden="true" /> {rating!.toFixed(1)} ({reviewCount})</span>}
          </div>
          <p className="fmt-trainer-headline">{headline}</p>
          <div className="fmt-trainer-skills">
            {skills.slice(0, 4).map(skill => <Badge key={skill} variant="neutral">{skill}</Badge>)}
          </div>
          <ul className="fmt-trainer-facts">
            <li><Briefcase size={15} aria-hidden="true" /> {experienceYears} {experienceYears === 1 ? 'year' : 'years'} experience</li>
            <li><Monitor size={15} aria-hidden="true" /> {modesLabel}</li>
            {location && <li><MapPin size={15} aria-hidden="true" /> {location}</li>}
            {!!languages.length && <li><Languages size={15} aria-hidden="true" /> {languages.join(', ')}</li>}
          </ul>
          {hasApprovedDemo && <span className="fmt-trainer-demo"><PlayCircle size={15} aria-hidden="true" /> Approved teaching demo</span>}
          {startingPrice != null && <p className="fmt-trainer-headline">Starting from {formatCurrency(startingPrice, currency)}</p>}
        </div>
        <div className="fmt-trainer-actions">
          <Button variant="outline" size="sm" onClick={onViewProfile}>View Profile</Button>
          {onRequestBooking && <Button size="sm" onClick={onRequestBooking}>Request Booking <ArrowUpRight size={15} aria-hidden="true" /></Button>}
        </div>
      </article>
    );
  }

  return (
    <article className="rounded-card border border-brand-border bg-white p-5 flex flex-col justify-between gap-4 min-w-0 hover:border-brand-secondary/50 transition-colors">
      <div className="space-y-3 min-w-0">
        <div className="flex items-start gap-3.5 min-w-0">
          <Avatar src={photoUrl} name={name} size="lg" />
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-semibold text-brand-text truncate">{name}</h3>
            <p className="text-sm text-brand-primary font-medium line-clamp-2">{headline}</p>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-brand-muted">
              <span>{experienceYears} yrs exp</span>
              {rating !== undefined && reviewCount !== undefined && reviewCount > 0 && (
                <span className="inline-flex items-center gap-1 text-brand-text font-medium">
                  <Star className="h-3.5 w-3.5 fill-[#D97706] text-[#D97706]" />
                  {rating.toFixed(1)} ({reviewCount})
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {skills.slice(0, 4).map((skill) => (
            <Badge key={skill} variant="brand">
              {skill}
            </Badge>
          ))}
        </div>

        <div className="space-y-1 text-xs text-brand-muted">
          <p className="font-medium text-brand-text">{modesLabel}</p>
          {location && (
            <p className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{location}</span>
            </p>
          )}
          {languages.length > 0 && <p className="truncate">Languages: {languages.join(', ')}</p>}
        </div>

        {hasApprovedDemo && (
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-secondary bg-brand-light px-2.5 py-1 rounded-md border border-brand-border">
            <PlayCircle className="h-3.5 w-3.5 shrink-0" />
            <span>Verified Demo Available</span>
          </div>
        )}
      </div>

      <div className="pt-3 border-t border-brand-border space-y-3">
        {startingPrice !== undefined && startingPrice !== null && (
          <p className="text-sm font-semibold text-brand-text tabular-nums">
            Starting from {formatCurrency(startingPrice, currency)}
          </p>
        )}
        <div className="flex flex-col sm:flex-row gap-2">
          <Button variant="outline" size="sm" onClick={onViewProfile} className="flex-1">
            View Profile
          </Button>
          {onRequestBooking && (
            <Button variant="primary" size="sm" onClick={onRequestBooking} className="flex-1">
              Request Booking
            </Button>
          )}
        </div>
      </div>
    </article>
  );
};
