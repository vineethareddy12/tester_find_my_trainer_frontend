import React from 'react';
import { Award, CheckCircle2, PlayCircle, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../../../shared/components';

export const AboutPage: React.FC = () => {
  return (
    <div className="bg-white">
      <section className="bg-gradient-to-b from-brand-light to-white border-b border-brand-border py-12 sm:py-16 px-4 sm:px-6">
        <div className="max-w-[1180px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-4">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-brand-border text-xs font-semibold text-brand-primary">
              About Find My Trainer
            </span>
            <h1 className="fmt-page-title text-3xl sm:text-4xl font-bold text-brand-text leading-tight">
              Built for Quality-First Training Discovery &amp; Structured Coordination
            </h1>
            <p className="text-base text-brand-muted leading-relaxed">
              Find My Trainer connects learners and corporate teams with domain experts through an
              Admin-governed marketplace. Unlike unmoderated directories, every published trainer passes
              credential inspection, skill-specific demo video verification, and structured schedule validation.
            </p>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-card border border-brand-border bg-white p-2 shadow-sm">
              <div className="overflow-hidden rounded-[8px] aspect-[16/10]">
                <img
                  src="/images/about-verification.jpg"
                  alt="Expert reviewers evaluating trainer credentials and sample teaching demo videos"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1180px] mx-auto px-4 sm:px-6 py-12 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="rounded-card border border-brand-border bg-white p-6 space-y-3">
            <ShieldCheck className="h-6 w-6 text-brand-primary" />
            <h2 className="text-base font-semibold text-brand-text">Two-Stage Verification</h2>
            <p className="text-sm text-brand-muted leading-relaxed">
              Trainer accounts and professional profiles are reviewed independently by Platform Admins
              before becoming publicly discoverable.
            </p>
          </div>

          <div className="rounded-card border border-brand-border bg-white p-6 space-y-3">
            <PlayCircle className="h-6 w-6 text-brand-primary" />
            <h2 className="text-base font-semibold text-brand-text">Demo-Gated Offerings</h2>
            <p className="text-sm text-brand-muted leading-relaxed">
              Learners can preview approved teaching demo videos per skill to evaluate clarity,
              depth, and communication style before booking.
            </p>
          </div>

          <div className="rounded-card border border-brand-border bg-white p-6 space-y-3">
            <Award className="h-6 w-6 text-brand-primary" />
            <h2 className="text-base font-semibold text-brand-text">Centralized Operations</h2>
            <p className="text-sm text-brand-muted leading-relaxed">
              Every booking request passes through centralized review, trainer availability checks,
              and transparent batch governance.
            </p>
          </div>
        </div>

        <div className="rounded-card border border-brand-border bg-brand-light p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-lg font-semibold text-brand-text flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-brand-primary" /> Ready to get started?
            </h3>
            <p className="text-sm text-brand-muted">
              Explore published trainers or create your Student, Corporate, or Trainer account.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
            <Link to="/trainers" className="w-full sm:w-auto">
              <Button size="md" fullWidth>Browse Trainers</Button>
            </Link>
            <Link to="/register" className="w-full sm:w-auto">
              <Button variant="outline" size="md" fullWidth>Register Free</Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
