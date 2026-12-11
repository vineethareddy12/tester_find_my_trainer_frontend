import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../../../shared/components';

const FAQ_ITEMS = [
  {
    q: 'How are trainers verified before appearing on Find My Trainer?',
    a: 'Every trainer goes through a multi-stage verification: account identity review, professional profile & credential checks, and independent review of skill-specific demo videos before the Admin team approves public publishing.',
  },
  {
    q: 'Why can I watch demo videos before booking?',
    a: 'All skill demo videos shown publicly are explicitly approved by Admin reviewers so learners and corporate teams can verify teaching clarity, pacing, and subject mastery beforehand.',
  },
  {
    q: 'How does centralized booking work?',
    a: 'Choose a trainer or offering and send a request without picking a time. Admin checks the trainer’s schedule and proposes a time for you to accept or decline. A request isn’t a confirmed booking.',
  },
  {
    q: 'Can companies book private batches for corporate teams?',
    a: 'Yes. Choose Request Team Training on the homepage. Share the skill and number of learners, and we’ll contact you to coordinate. You don’t need to register.',
  },
  {
    q: 'What delivery modes are supported?',
    a: 'Trainers configure Online delivery (Zoom, Google Meet, MS Teams with clear timezone labels), Offline / Classroom sessions across specific cities & localities, or both.',
  },
];

export const FaqPage: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="max-w-[900px] mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="fmt-page-lead space-y-2 text-center">
        <h1 className="text-3xl font-bold text-brand-text">Frequently Asked Questions</h1>
        <p className="text-sm text-brand-muted">
          Everything you need to know about verified trainer discovery, demos, and centralized bookings.
        </p>
      </div>

      <div className="space-y-3">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={item.q} className="fmt-faq-item rounded-card border border-brand-border bg-white overflow-hidden">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-brand-light/40 transition-colors"
              >
                <span className="text-sm font-semibold text-brand-text">{item.q}</span>
                {isOpen ? (
                  <ChevronUp className="h-4 w-4 text-brand-primary shrink-0" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-brand-muted shrink-0" />
                )}
              </button>
              {isOpen && (
                <div className="px-5 pb-4 pt-1 text-sm text-brand-muted leading-relaxed border-t border-brand-border/60">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="text-center pt-4 space-y-3">
        <p className="text-sm text-brand-muted">Still have questions?</p>
        <Link to="/contact">
          <Button variant="outline" size="sm">Contact Our Support Team</Button>
        </Link>
      </div>
    </div>
  );
};
