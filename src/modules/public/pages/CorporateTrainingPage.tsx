import React from 'react';
import { Building2, CheckCircle2, FileCheck2, ShieldCheck, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../../../shared/components';
import { useAuthStore } from '../../../shared/stores/authStore';

const CORPORATE_STEPS = [
  {
    title: '1. Submit Team Goals',
    desc: 'Share technology stack, team headcount, preferred training dates, and online/on-site location.',
  },
  {
    title: '2. Shortlisted Verified Trainers',
    desc: 'Our Admin team matches enterprise-ready trainers with approved teaching demos and proven experience.',
  },
  {
    title: '3. Formal Quotations & Scope',
    desc: 'Review itemized quotations, approve commercial terms, and coordinate tailored cohort syllabi.',
  },
  {
    title: '4. Conflict-Free Confirmation',
    desc: 'Admin locks trainer schedules, batch capacity, and dispatches official confirmation with venue links.',
  },
];

export const CorporateTrainingPage: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const proposalTarget = user?.roles?.includes('APPLICANT')
    ? '/applicant/corporate'
    : '/login?redirect=/applicant/corporate';

  return (
    <div className="space-y-12 pb-12">
      <section className="bg-gradient-to-br from-brand-light via-white to-[#F5E8E8]/50 border-b border-brand-border py-12 sm:py-16 px-4 sm:px-6">
        <div className="max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-brand-border text-xs font-semibold text-brand-primary">
              <Building2 className="h-4 w-4" />
              Managed Corporate Upskilling
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold text-brand-text leading-tight">
              Upskill Engineering &amp; Business Teams With Verified Industry Trainers
            </h1>
            <p className="text-sm sm:text-base text-brand-muted leading-relaxed">
              From focused 5-day sprints to multi-week cohort bootcamps, Find My Trainer provides
              Admin-vetted specialists, demo quality assurance, official itemized quotations, and
              conflict-free schedule governance.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <Link to={proposalTarget}>
                <Button size="lg" className="w-full sm:w-auto">
                  Submit Corporate Inquiry
                </Button>
              </Link>
              <Link to="/trainers">
                <Button variant="outline" size="lg" className="w-full sm:w-auto bg-white">
                  Browse Verified Trainers
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <div className="rounded-card border border-brand-border bg-white p-2 shadow-sm">
              <div className="overflow-hidden rounded-[8px] aspect-[16/10]">
                <img
                  src="/images/corporate-cohort.jpg"
                  alt="Corporate team training session led by a verified technical instructor"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-card border border-brand-border bg-white p-3.5 flex items-start gap-2.5 text-xs">
                <ShieldCheck className="h-4 w-4 text-brand-primary shrink-0 mt-0.5" />
                <span className="text-brand-text font-medium">Two-stage credential &amp; demo vetting</span>
              </div>
              <div className="rounded-card border border-brand-border bg-white p-3.5 flex items-start gap-2.5 text-xs">
                <Users className="h-4 w-4 text-brand-primary shrink-0 mt-0.5" />
                <span className="text-brand-text font-medium">Flexible 5 to 100+ seat cohorts</span>
              </div>
              <div className="rounded-card border border-brand-border bg-white p-3.5 flex items-start gap-2.5 text-xs">
                <FileCheck2 className="h-4 w-4 text-brand-primary shrink-0 mt-0.5" />
                <span className="text-brand-text font-medium">Formal itemized Admin quotations</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-6">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold text-brand-text">How Corporate Training Works</h2>
          <p className="text-sm text-brand-muted">
            Structured enterprise coordination from initial intake to confirmed cohort delivery.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {CORPORATE_STEPS.map((item) => (
            <div
              key={item.title}
              className="rounded-card border border-brand-border bg-white p-5 space-y-2.5 hover:border-brand-primary transition-colors"
            >
              <CheckCircle2 className="h-5 w-5 text-brand-primary" />
              <h3 className="text-sm font-semibold text-brand-text">{item.title}</h3>
              <p className="text-xs text-brand-muted leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
