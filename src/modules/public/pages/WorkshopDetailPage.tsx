import React, { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, CheckCircle2, Clock, Download, MapPin } from 'lucide-react';
import { Badge, Button, EmptyState, Input, LoadingSkeleton, Textarea } from '../../../shared/components';
import { getApiErrorMessage } from '../../../shared/services/apiClient';
const formatCurrency = (amount: number, currency = 'INR') =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount);
import { workshopsApi } from '../../workshops/services/workshopsApi';

export const WorkshopDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [organization, setOrganization] = useState('');
  const [participantsCount, setParticipantsCount] = useState('1');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const { data: workshop, isLoading, error } = useQuery({
    queryKey: ['public-workshop-detail', slug],
    queryFn: () => workshopsApi.getPublicBySlug(slug!),
    enabled: Boolean(slug),
  });

  const inquiryMutation = useMutation({
    mutationFn: () =>
      workshopsApi.submitInquiry(workshop!.id, {
        name,
        email,
        phone,
        organization: organization || undefined,
        participantsCount: Number(participantsCount) || 1,
        message: message || undefined,
      }),
    onSuccess: () => {
      setSubmitted(true);
    },
  });

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-10">
        <LoadingSkeleton rows={6} />
      </div>
    );
  }

  if (error || !workshop) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <EmptyState
          title="Workshop not found"
          description="This workshop may have been unpublished or removed."
          action={
            <Link to="/workshops">
              <Button variant="outline">Back to Workshops</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const modules = Array.isArray(workshop.curriculumJson) ? workshop.curriculumJson : [];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <Link to="/workshops" className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-primary hover:underline">
        <ArrowLeft className="h-4 w-4" /> Back to Workshops
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left: Full Details & Curriculum */}
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-card border border-brand-border bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="brand">{workshop.category}</Badge>
              <Badge variant="neutral">{workshop.mode}</Badge>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-brand-text">{workshop.title}</h1>
            <p className="text-sm text-brand-muted leading-relaxed">
              {workshop.fullDescription || workshop.shortDescription}
            </p>
            <div className="rounded-control border border-brand-primary/30 bg-brand-light/60 px-4 py-2.5 text-xs text-brand-text">
              <strong className="text-brand-primary">Customizable Workshop:</strong> Course curriculum, training hours, schedule, and delivery mode can be customized to fit your individual or team requirements.
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs text-brand-text">
              <div className="rounded-control bg-brand-light/40 border border-brand-border p-3 flex items-center gap-2">
                <Clock className="h-4 w-4 text-brand-primary shrink-0" />
                <div>
                  <p className="text-brand-muted">Duration</p>
                  <p className="font-semibold">{workshop.duration}</p>
                </div>
              </div>
              <div className="rounded-control bg-brand-light/40 border border-brand-border p-3 flex items-center gap-2">
                <Calendar className="h-4 w-4 text-brand-primary shrink-0" />
                <div>
                  <p className="text-brand-muted">Next Date</p>
                  <p className="font-semibold">
                    {workshop.upcomingDate
                      ? new Date(workshop.upcomingDate).toLocaleDateString('en-IN', { dateStyle: 'medium' })
                      : 'On Request'}
                  </p>
                </div>
              </div>
              <div className="rounded-control bg-brand-light/40 border border-brand-border p-3 flex items-center gap-2">
                <MapPin className="h-4 w-4 text-brand-primary shrink-0" />
                <div>
                  <p className="text-brand-muted">Format / Venue</p>
                  <p className="font-semibold">{workshop.locationOrPlatform || workshop.mode}</p>
                </div>
              </div>
            </div>

            {workshop.curriculumPdfUrl && (
              <div className="pt-2">
                <a
                  href={`${import.meta.env.VITE_API_BASE_URL?.replace(/\/api\/v1$/, '') || ''}${workshop.curriculumPdfUrl}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button variant="outline" size="sm" icon={<Download className="h-4 w-4" />}>
                    Download Curriculum PDF
                  </Button>
                </a>
              </div>
            )}
          </div>

          <div className="rounded-card border border-brand-border bg-white p-6 space-y-4">
            <h2 className="text-lg font-bold text-brand-text">Course Curriculum</h2>
            {modules.length === 0 ? (
              <p className="text-sm text-brand-muted">Detailed curriculum will be shared upon inquiry.</p>
            ) : (
              <div className="space-y-3">
                {modules.map((mod, idx) => (
                  <div key={idx} className="rounded-control border border-brand-border p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-brand-text">
                        Module {idx + 1}: {mod.moduleTitle}
                      </h3>
                      {mod.duration && <span className="text-xs text-brand-muted">{mod.duration}</span>}
                    </div>
                    {mod.topics && mod.topics.length > 0 && (
                      <ul className="list-disc list-inside text-xs text-brand-muted space-y-1">
                        {mod.topics.map((t, tIdx) => (
                          <li key={tIdx}>{t}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Workshop Inquiry Form */}
        <div className="rounded-card border border-brand-border bg-white p-6 space-y-4">
          <div className="border-b border-brand-border pb-3">
            <p className="text-xs text-brand-muted">Workshop Fee</p>
            <p className="text-xl font-bold text-brand-text">
              {workshop.fee !== null ? formatCurrency(workshop.fee, workshop.currency) : 'Custom / On Request'}
            </p>
          </div>

          {submitted ? (
            <div className="rounded-control border border-green-200 bg-green-50 p-4 text-center space-y-2">
              <CheckCircle2 className="h-8 w-8 text-green-700 mx-auto" />
              <p className="text-sm font-semibold text-green-900">Inquiry Submitted!</p>
              <p className="text-xs text-green-800">
                Thank you, {name}. Our team will contact you shortly on {phone}.
              </p>
            </div>
          ) : (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                inquiryMutation.mutate();
              }}
            >
              <h3 className="text-base font-semibold text-brand-text">Inquire / Register</h3>
              {inquiryMutation.error && (
                <p className="text-xs text-red-700" role="alert">
                  {getApiErrorMessage(inquiryMutation.error, 'Could not submit inquiry.')}
                </p>
              )}
              <Input label="Full Name *" required value={name} onChange={(e) => setName(e.target.value)} />
              <Input label="Email *" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              <Input
                label="Phone Number *"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                required
                placeholder="9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              />
              <Input
                label="Organization (Optional)"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
              />
              <Input
                label="Participants"
                type="number"
                min={1}
                value={participantsCount}
                onChange={(e) => setParticipantsCount(e.target.value)}
              />
              <Textarea
                label="Message / Questions"
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
              <Button type="submit" fullWidth loading={inquiryMutation.isPending} disabled={phone.length !== 10}>
                Send Workshop Inquiry
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
