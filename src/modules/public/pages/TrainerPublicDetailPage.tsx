import React, { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  Award,
  Briefcase,
  Clock,
  Globe,
  Info,
  Languages,
  MapPin,
  PlayCircle,
  ShieldCheck,
  Star,
  Users,
} from 'lucide-react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Input,
  LoadingSkeleton,
  Modal,
  Textarea,
  VideoPlayer,
} from '../../../shared/components';
import { useAuthStore } from '../../../shared/stores/authStore';
import { getApiErrorMessage } from '../../../shared/services/apiClient';
import { formatCurrency } from '../../../shared/utils/formatters';
import { bookingsApi } from '../../bookings/services/bookingsApi';
import { publicApi, PublicOfferingItem } from '../services/publicApi';

export interface TrainerPublicDetailPageProps {
  inPortal?: boolean;
}

export const TrainerPublicDetailPage: React.FC<TrainerPublicDetailPageProps> = ({
  inPortal = false,
}) => {
  const { id = '' } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const originSearch = typeof location.state?.originSearch === 'string' &&
    location.state.originSearch.startsWith('?') ? location.state.originSearch : '';
  const user = useAuthStore((s) => s.user);

  const [selectedOffering, setSelectedOffering] = useState<PublicOfferingItem | null>(null);
  const [bookingModalOpen, setBookingModalOpen] = useState(searchParams.get('book') === '1');

  // Phase 5 Booking Request Form State
  const [trainerSkillId, setTrainerSkillId] = useState('');
  const [offeringId, setOfferingId] = useState(searchParams.get('offering') ?? '');
  const [trainingMode, setTrainingMode] = useState<'ONLINE' | 'OFFLINE'>('ONLINE');
  const [trainingType, setTrainingType] = useState<'ONE_TO_ONE' | 'SMALL_BATCH' | 'GROUP' | 'CORPORATE'>('ONE_TO_ONE');
  const [learnersCount, setLearnersCount] = useState(1);
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
  const [learningGoals, setLearningGoals] = useState('');
  const [applicantNotes, setApplicantNotes] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Public Website Lead-Capture Inquiry State (when !user)
  const [leadName, setLeadName] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadSkillName, setLeadSkillName] = useState('');
  const [leadMode, setLeadMode] = useState('ONLINE');
  const [leadApplicantType, setLeadApplicantType] = useState<'INDIVIDUAL' | 'CORPORATE'>('INDIVIDUAL');
  const [leadDate, setLeadDate] = useState('');
  const [leadMessage, setLeadMessage] = useState('');
  const [leadSubmitted, setLeadSubmitted] = useState(false);

  const { data: trainer, isLoading, isError, refetch } = useQuery({
    queryKey: ['public-trainer-detail', id],
    queryFn: () => publicApi.getTrainerDetail(id),
    enabled: Boolean(id),
  });

  const requestedOfferingId = searchParams.get('offering');
  useEffect(() => {
    if (!trainer) return;
    const matched = trainer.offerings.find((o) => o.id === requestedOfferingId);
    setSelectedOffering(matched ?? null);
    setOfferingId(matched?.id ?? '');
    setTrainerSkillId(matched?.trainerSkillId ?? trainer.skills[0]?.id ?? '');
    setTrainingMode(matched?.trainingMode ?? trainer.modes[0] ?? 'ONLINE');
    setTrainingType(matched?.trainingType ?? 'ONE_TO_ONE');
    setLearnersCount(matched?.minBatchSize ?? 1);
  }, [trainer, requestedOfferingId]);

  const handleOpenBooking = (offering?: PublicOfferingItem) => {
    setSubmitError(null);
    setLeadSubmitted(false);
    if (offering) {
      setSelectedOffering(offering);
      setOfferingId(offering.id);
      setTrainerSkillId(offering.trainerSkillId);
      setTrainingMode(offering.trainingMode);
      setTrainingType(offering.trainingType);
      setLearnersCount(offering.minBatchSize || 1);
      setLeadSkillName(offering.skillName);
      setLeadMode(offering.trainingMode);
    } else {
      setSelectedOffering(null);
      setOfferingId('');
      setTrainerSkillId(trainer?.skills[0]?.id ?? '');
      setTrainingMode(trainer?.modes[0] ?? 'ONLINE');
      setTrainingType('ONE_TO_ONE');
      setLearnersCount(1);
    }
    setBookingModalOpen(true);
  };

  const createBookingMutation = useMutation({
    mutationFn: () =>
      bookingsApi.createRequest({
        trainerId: id,
        trainerSkillId,
        trainingOfferingId: offeringId || undefined,
        trainingMode,
        trainingType,
        learnersCount,
        timeZone,
        learningGoals: learningGoals.trim() || undefined,
        applicantNotes: applicantNotes.trim() || undefined,
      }),
    onSuccess: (created) => {
      setBookingModalOpen(false);
      navigate(`/applicant/bookings?created=${encodeURIComponent(created.bookingNumber)}`);
    },
    onError: (err) => {
      setSubmitError(getApiErrorMessage(err, 'Could not submit booking request.'));
    },
  });

  const submitPublicInquiryMutation = useMutation({
    mutationFn: () =>
      publicApi.submitTrainerInquiry({
        name: leadName.trim(),
        email: leadEmail.trim(),
        phone: leadPhone.trim(),
        trainerProfileId: trainer?.id,
        trainerName: trainer?.fullName,
        skillName:
          leadSkillName.trim() ||
          trainer?.skills.find((s) => s.id === trainerSkillId)?.name ||
          trainer?.skills[0]?.name,
        offeringTitle: selectedOffering?.title,
        preferredMode: leadMode || undefined,
        preferredDate: leadDate || undefined,
        message: `[${leadApplicantType}] ${leadMessage.trim()}`.trim(),
      }),
    onSuccess: () => {
      setSubmitError(null);
      setLeadSubmitted(true);
    },
    onError: (err) => {
      setSubmitError(getApiErrorMessage(err, 'Could not submit your booking inquiry.'));
    },
  });

  if (isLoading) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8">
        <LoadingSkeleton variant="card" rows={3} />
      </div>
    );
  }

  if (isError || !trainer) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12">
        <ErrorState
          message="This trainer profile could not be found or is currently not published."
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  const redirectTarget = `/trainers/${trainer.id}?book=1${offeringId ? `&offering=${offeringId}` : ''}`;
  const canApplicantBook = Boolean(user?.roles.includes('APPLICANT'));

  return (
    <div className={inPortal ? 'space-y-8' : 'max-w-[1200px] mx-auto px-4 sm:px-6 py-8 space-y-8'}>
      <div className="text-xs text-brand-muted flex items-center gap-2">
        <Link to={inPortal ? '/applicant/dashboard' : '/'} className="hover:text-brand-primary">
          {inPortal ? 'Dashboard' : 'Home'}
        </Link>
        <span>/</span>
        <Link
          to={{ pathname: inPortal ? '/applicant/find-trainers' : '/trainers', search: originSearch }}
          className="hover:text-brand-primary"
        >
          Find Trainers
        </Link>
        <span>/</span>
        <span className="text-brand-text font-medium truncate">{trainer.fullName}</span>
      </div>

      {/* Header Profile Card */}
      <section className="rounded-card border border-brand-border bg-white p-6 flex flex-col lg:flex-row gap-6 justify-between items-start">
        <div className="flex flex-col sm:flex-row gap-5 items-start min-w-0 flex-1">
          <Avatar src={trainer.photoUrl} name={trainer.fullName} size="lg" />
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-brand-text">{trainer.fullName}</h1>
              <Badge variant="success">
                <ShieldCheck className="h-3.5 w-3.5 mr-1 inline" /> Verified Trainer
              </Badge>
              {trainer.hasApprovedDemo && <Badge variant="brand">Approved Skill Demos</Badge>}
            </div>
            {trainer.headline && <p className="text-base text-brand-muted">{trainer.headline}</p>}
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-brand-muted pt-1">
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Briefcase className="h-4 w-4 text-brand-primary" />
                {trainer.experienceYears}+ years experience
              </span>
              {(trainer.city || trainer.offlineCities.length > 0) && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-4 w-4 text-brand-primary" />
                  {trainer.offlineCities.length > 0 ? trainer.offlineCities.join(', ') : trainer.city}
                </span>
              )}
              {trainer.languages.length > 0 && (
                <span className="inline-flex items-center gap-1">
                  <Languages className="h-4 w-4 text-brand-primary" />
                  {trainer.languages.join(', ')}
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <Globe className="h-4 w-4 text-brand-primary" />
                {trainer.primaryTimeZone} ({trainer.primaryTimeZoneShort})
              </span>
              {trainer.rating !== null && (
                <span className="inline-flex items-center gap-1 font-semibold text-brand-text tabular-nums">
                  <Star className="h-4 w-4 text-amber-500 fill-amber-400" />
                  {trainer.rating} ({trainer.reviewCount} review{trainer.reviewCount === 1 ? '' : 's'})
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="w-full lg:w-auto shrink-0 flex flex-col sm:flex-row lg:flex-col lg:items-end gap-2.5">
          {trainer.startingPrice !== null ? (
            <p className="text-sm font-semibold text-brand-text tabular-nums lg:text-right">
              Starting from {formatCurrency(trainer.startingPrice, trainer.currency)}
            </p>
          ) : (
            <p className="text-xs font-medium text-brand-muted lg:text-right">
              Session fee finalized by Admin
            </p>
          )}
          <Button size="md" onClick={() => handleOpenBooking()}>
            {canApplicantBook ? 'Request Training' : 'Send Training Inquiry'}
          </Button>
        </div>
      </section>

      {/* About & Verified Skills */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-card border border-brand-border bg-white p-6 space-y-3">
          <h2 className="text-lg font-semibold text-brand-text">About Trainer</h2>
          <p className="text-sm text-brand-text leading-relaxed whitespace-pre-line">
            {trainer.bio || 'No biography provided.'}
          </p>
          {trainer.onlinePlatforms.length > 0 && (
            <p className="text-xs text-brand-muted pt-2">
              <strong className="text-brand-text">Online Platforms:</strong> {trainer.onlinePlatforms.join(', ')}
            </p>
          )}
          {trainer.preferredLocations.length > 0 && (
            <p className="text-xs text-brand-muted">
              <strong className="text-brand-text">Preferred Teaching Areas:</strong>{' '}
              {trainer.preferredLocations.join(', ')}
            </p>
          )}
        </div>

        <div className="lg:col-span-5 rounded-card border border-brand-border bg-white p-6 space-y-3">
          <h2 className="text-lg font-semibold text-brand-text">Verified Skills</h2>
          <div className="space-y-2.5">
            {trainer.skills.map((sk) => (
              <div
                key={sk.id}
                className="flex items-center justify-between rounded-[8px] border border-brand-border bg-brand-light/40 px-3.5 py-2.5"
              >
                <div>
                  <p className="text-sm font-medium text-brand-text">{sk.name}</p>
                  <p className="text-xs text-brand-muted">
                    {sk.categoryName} • {sk.proficiencyLevel} • {sk.yearsOfExperience} yrs
                  </p>
                </div>
                {sk.approvedDemoCount > 0 && (
                  <Badge variant="success">{sk.approvedDemoCount} Demo</Badge>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Approved Skill Demo Videos */}
      <section className="rounded-card border border-brand-border bg-white p-6 space-y-4">
        <div className="flex items-center gap-2">
          <PlayCircle className="h-5 w-5 text-brand-primary" />
          <h2 className="text-lg font-semibold text-brand-text">
            Approved Skill Demo Videos ({trainer.approvedDemos.length})
          </h2>
        </div>

        {trainer.approvedDemos.length === 0 ? (
          <EmptyState
            title="No public demo videos yet"
            description="Only Admin-approved teaching demos are visible here."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {trainer.approvedDemos.map((demo) => (
              <div key={demo.id} className="rounded-card border border-brand-border p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-brand-text truncate">{demo.title}</h3>
                  <Badge variant="brand">{demo.skillName}</Badge>
                </div>
                <VideoPlayer src={demo.videoUrl} title={demo.title} demoId={demo.id} managed={demo.mediaManaged} />
                {demo.description && <p className="text-xs text-brand-muted">{demo.description}</p>}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Active Training Offerings */}
      <section className="rounded-card border border-brand-border bg-white p-6 space-y-4">
        <h2 className="text-lg font-semibold text-brand-text">
          Training Offerings &amp; Pricing ({trainer.offerings.length})
        </h2>

        {trainer.offerings.length === 0 ? (
          <EmptyState
            title="No active offerings published"
            description="Request custom training details via the Request Booking button."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {trainer.offerings.map((off) => (
              <div
                key={off.id}
                className="rounded-card border border-brand-border bg-brand-light/30 p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="brand">{off.skillName}</Badge>
                    <Badge variant="neutral">{off.trainingMode}</Badge>
                    <Badge variant="neutral">{off.trainingType.replace(/_/g, ' ')}</Badge>
                  </div>
                  <h3 className="text-base font-semibold text-brand-text">{off.title}</h3>
                  {off.description && <p className="text-xs text-brand-muted">{off.description}</p>}
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-brand-muted pt-1">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {off.courseDurationValue} {off.courseDurationUnit.toLowerCase()} • {off.totalSessions} sessions
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" />
                      Capacity: {off.minBatchSize}–{off.maxBatchSize} seats
                    </span>
                  </div>
                </div>
                <div className="pt-3 border-t border-brand-border flex items-center justify-between gap-3">
                  {off.price !== null ? (
                    <div>
                      <p className="text-[11px] text-brand-muted">Session Fee</p>
                      <p className="text-base font-bold text-brand-text tabular-nums">
                        {formatCurrency(off.price, off.currency)}
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs font-semibold text-brand-muted">Fee quoted by Admin</p>
                  )}
                  <Button size="sm" onClick={() => handleOpenBooking(off)}>
                    Request Course
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Experience & Certifications */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-card border border-brand-border bg-white p-6 space-y-4">
          <h2 className="text-lg font-semibold text-brand-text flex items-center gap-2">
            <Briefcase className="h-5 w-5 text-brand-primary" />
            Work Experience
          </h2>
          {trainer.experiences.length === 0 ? (
            <p className="text-sm text-brand-muted">No work experience entries listed.</p>
          ) : (
            <div className="space-y-4">
              {trainer.experiences.map((exp) => (
                <div key={exp.id} className="border-l-2 border-brand-primary pl-4 space-y-1">
                  <p className="text-sm font-semibold text-brand-text">{exp.roleTitle}</p>
                  <p className="text-xs font-medium text-brand-primary">{exp.organization}</p>
                  <p className="text-xs text-brand-muted">
                    {exp.startDate} – {exp.isCurrent ? 'Present' : exp.endDate ?? 'N/A'}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-card border border-brand-border bg-white p-6 space-y-4">
          <h2 className="text-lg font-semibold text-brand-text flex items-center gap-2">
            <Award className="h-5 w-5 text-brand-primary" />
            Certifications
          </h2>
          {trainer.certifications.length === 0 ? (
            <p className="text-sm text-brand-muted">No certifications listed.</p>
          ) : (
            <div className="space-y-3">
              {trainer.certifications.map((cert) => (
                <div key={cert.id} className="rounded-[8px] border border-brand-border p-3.5 space-y-1">
                  <p className="text-sm font-semibold text-brand-text">{cert.title}</p>
                  <p className="text-xs text-brand-muted">Issued by {cert.issuingOrganization}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Phase 5 Centralized Booking Request / Public Lead Inquiry Modal */}
      <Modal
        open={bookingModalOpen}
        onClose={() => setBookingModalOpen(false)}
        maxWidth="md"
        title={
          !user
            ? `Training Inquiry — ${trainer.fullName}`
            : canApplicantBook
              ? `Request Booking — ${trainer.fullName}`
              : 'Booking Inquiry'
        }
        subtitle={
          selectedOffering
            ? `${selectedOffering.title} • ${selectedOffering.price !== null ? formatCurrency(selectedOffering.price, selectedOffering.currency) : 'Session fee quoted by Admin'}`
            : 'Schedule to be coordinated by Admin'
        }
        footer={
          !user ? (
            leadSubmitted ? (
              <Button onClick={() => setBookingModalOpen(false)}>Done</Button>
            ) : (
              <>
                <Button variant="outline" onClick={() => setBookingModalOpen(false)}>
                  Cancel
                </Button>
                <Button
                  loading={submitPublicInquiryMutation.isPending}
                  disabled={
                    leadName.trim().length < 2 ||
                    !leadEmail.trim().includes('@') ||
                    leadPhone.trim().length < 6
                  }
                  onClick={() => submitPublicInquiryMutation.mutate()}
                >
                  Submit Booking Inquiry
                </Button>
              </>
            )
          ) : !canApplicantBook ? (
            <Button variant="outline" onClick={() => setBookingModalOpen(false)}>Close</Button>
          ) : (
            <>
              <Button variant="outline" onClick={() => setBookingModalOpen(false)}>
                Cancel
              </Button>
              <Button
                loading={createBookingMutation.isPending}
                disabled={
                  !trainerSkillId || createBookingMutation.isPending ||
                  !Number.isInteger(learnersCount) ||
                  learnersCount < (selectedOffering?.minBatchSize ?? 1) ||
                  learnersCount > (trainingType === 'ONE_TO_ONE' ? 1 : selectedOffering?.maxBatchSize ?? 500)
                }
                onClick={() => createBookingMutation.mutate()}
              >
                Submit Booking Request
              </Button>
            </>
          )
        }
      >
        {!canApplicantBook ? (
          leadSubmitted ? (
            <div className="rounded-[8px] border border-green-200 bg-green-50 p-5 text-center space-y-2.5">
              <p className="text-base font-semibold text-green-900">
                Booking Inquiry Received!
              </p>
              <p className="text-sm text-green-800">
                Thank you, <strong>{leadName}</strong>. Our coordination team has received your
                request for <strong>{trainer.fullName}</strong> and will contact you shortly on{' '}
                <strong>{leadPhone}</strong> / <strong>{leadEmail}</strong>.
              </p>
              <p className="text-xs text-green-700 pt-1">
                Want to track live bookings in your portal?{' '}
                <Link
                  to={`/login?redirect=${encodeURIComponent(redirectTarget)}`}
                  className="font-semibold underline"
                >
                  Sign In
                </Link>
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-[8px] border border-brand-border bg-brand-light px-3.5 py-2.5 text-xs text-brand-text flex items-start gap-2">
                <Info className="h-4 w-4 text-brand-primary shrink-0 mt-0.5" />
                <span>
                  Enter your name, email, and phone number below. Our Admin team will reach out
                  to confirm schedule, pricing, and trainer availability.
                </span>
              </div>

              {submitError && (
                <div className="rounded-[8px] border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                  {submitError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Full Name *"
                  required
                  placeholder="Enter your full name"
                  value={leadName}
                  onChange={(e) => setLeadName(e.target.value)}
                />
                <Input
                  label="Phone Number *"
                  required
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="9876543210"
                  value={leadPhone}
                  onChange={(e) => setLeadPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                />
              </div>

              <Input
                label="Email Address *"
                required
                type="email"
                placeholder="you@example.com"
                value={leadEmail}
                onChange={(e) => setLeadEmail(e.target.value)}
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-brand-text mb-1">
                    Skill / Topic
                  </label>
                  <select
                    value={leadSkillName || trainer.skills[0]?.name || ''}
                    onChange={(e) => setLeadSkillName(e.target.value)}
                    className="w-full h-10 px-3 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text"
                  >
                    {trainer.skills.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                    {trainer.skills.length === 0 && <option value="General">General Training</option>}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-brand-text mb-1">
                    Preferred Mode
                  </label>
                  <select
                    value={leadMode}
                    onChange={(e) => setLeadMode(e.target.value)}
                    className="w-full h-10 px-3 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text"
                  >
                    <option value="ONLINE">Online</option>
                    <option value="OFFLINE">Offline</option>
                  </select>
                </div>
                <Input
                  label="Preferred Start Date"
                  type="date"
                  min={new Date().toISOString().split('T')[0]}
                  value={leadDate}
                  onChange={(e) => setLeadDate(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-brand-text mb-1">
                  Inquiry Type
                </label>
                <select
                  value={leadApplicantType}
                  onChange={(e) => setLeadApplicantType(e.target.value as 'INDIVIDUAL' | 'CORPORATE')}
                  className="w-full h-10 px-3 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text"
                >
                  <option value="INDIVIDUAL">Individual</option>
                  <option value="CORPORATE">Corporate / Team</option>
                </select>
              </div>

              <Textarea
                label="Training Requirements / Notes (Optional)"
                rows={2}
                placeholder="Share your goals, team size, or preferred time slots..."
                value={leadMessage}
                onChange={(e) => setLeadMessage(e.target.value)}
              />
            </div>
          )
        ) : (
          <div className="space-y-4">
            <div className="rounded-[8px] border border-brand-border bg-brand-light px-3.5 py-2.5 text-xs text-brand-text flex items-start gap-2">
              <Info className="h-4 w-4 text-brand-primary shrink-0 mt-0.5" />
              <span>
                <strong>No time selection needed.</strong> Admin will review your request and propose a
                session time for you to accept. Sending the request does not reserve a session.
              </span>
            </div>

            {submitError && (
              <div className="rounded-[8px] border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                {submitError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-brand-text mb-1">Skill *</label>
                <select
                  value={trainerSkillId}
                  onChange={(e) => {
                    setTrainerSkillId(e.target.value);
                    if (selectedOffering && selectedOffering.trainerSkillId !== e.target.value) {
                      setOfferingId('');
                      setSelectedOffering(null);
                    }
                  }}
                  className="w-full h-10 px-3 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text"
                >
                  {trainer.skills.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-brand-text mb-1">Training Offering</label>
                <select
                  value={offeringId}
                  onChange={(e) => {
                    const oid = e.target.value;
                    setOfferingId(oid);
                    const off = trainer.offerings.find((o) => o.id === oid) ?? null;
                    setSelectedOffering(off);
                    if (off) {
                      setTrainerSkillId(off.trainerSkillId);
                      setTrainingMode(off.trainingMode);
                      setTrainingType(off.trainingType);
                      setLearnersCount(off.minBatchSize);
                    }
                  }}
                  className="w-full h-10 px-3 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text"
                >
                  <option value="">Custom Inquiry (No Preset Offering)</option>
                  {trainer.offerings.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.title} ({o.trainingMode} • {o.totalSessions} sessions)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-brand-text mb-1">Mode *</label>
                <select
                  value={trainingMode}
                  disabled={Boolean(selectedOffering)}
                  onChange={(e) => setTrainingMode(e.target.value as 'ONLINE' | 'OFFLINE')}
                  className="w-full h-10 px-3 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text"
                >
                  {(trainer.modes.length ? trainer.modes : (['ONLINE', 'OFFLINE'] as const)).map((mode) => (
                    <option key={mode} value={mode}>{mode === 'ONLINE' ? 'Online' : 'Offline'}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-brand-text mb-1">Training Type *</label>
                <select
                  value={trainingType}
                  disabled={Boolean(selectedOffering)}
                  onChange={(e) => {
                    const type = e.target.value as typeof trainingType;
                    setTrainingType(type);
                    if (type === 'ONE_TO_ONE') setLearnersCount(1);
                  }}
                  className="w-full h-10 px-3 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text"
                >
                  <option value="ONE_TO_ONE">One-to-One</option>
                  <option value="SMALL_BATCH">Small Batch</option>
                  <option value="GROUP">Group</option>
                  <option value="CORPORATE">Corporate</option>
                </select>
              </div>
              <Input
                label="Learners Count *"
                type="number"
                min={selectedOffering?.minBatchSize ?? 1}
                max={trainingType === 'ONE_TO_ONE' ? 1 : selectedOffering?.maxBatchSize ?? 500}
                disabled={trainingType === 'ONE_TO_ONE'}
                value={String(learnersCount)}
                onChange={(e) => setLearnersCount(Math.max(1, Number(e.target.value) || 1))}
              />
            </div>

            <Textarea
              label="Learning Goals & Curriculum Notes"
              rows={2}
              value={learningGoals}
              onChange={(e) => setLearningGoals(e.target.value)}
              placeholder="Share topics you want covered, current level, or team context..."
            />

            <Textarea
              label="Additional Scheduling Notes (Optional)"
              rows={2}
              value={applicantNotes}
              onChange={(e) => setApplicantNotes(e.target.value)}
              placeholder="Any fallback days or timing notes for Admin coordination..."
            />
          </div>
        )}
      </Modal>
    </div>
  );
};
