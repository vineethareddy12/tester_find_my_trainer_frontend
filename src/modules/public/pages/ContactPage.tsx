import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Mail, MapPin, Send } from 'lucide-react';
import { Button, Input, Select, Textarea } from '../../../shared/components';
import { getApiErrorMessage } from '../../../shared/services/apiClient';
import { publicApi } from '../services/publicApi';

export const ContactPage: React.FC = () => {
  const [params] = useSearchParams();
  const isTeam = params.get('type') === 'team';
  const [skillName, setSkillName] = useState('');
  const [learnersCount, setLearnersCount] = useState('');
  const [preferredMode, setPreferredMode] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (isTeam) {
        await publicApi.submitTrainerInquiry({
          name,
          email,
          phone: phone.trim(),
          skillName: skillName.trim(),
          trainingType: 'CORPORATE',
          learnersCount: Number(learnersCount),
          preferredMode: preferredMode || undefined,
          message: message.trim() || undefined,
        });
      } else {
        await publicApi.submitContact({ name, email, phone: phone.trim() || undefined, subject, message });
      }
      setSubmitted(true);
      setName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setSkillName('');
      setLearnersCount('');
      setPreferredMode('');
      setMessage('');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to submit your inquiry right now.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-5">
          <h1 className="fmt-page-title text-3xl font-bold text-brand-text">{isTeam ? 'Request Team Training' : 'Contact Our Team'}</h1>
          <p className="text-sm text-brand-muted leading-relaxed">
            {isTeam
              ? 'Share what your team wants to learn. We’ll get in touch to discuss a trainer, schedule, and fee. No account needed.'
              : 'Have questions about finding the right trainer, becoming a trainer, or arranging team training? Reach out below.'}
          </p>

          <div className="rounded-card border border-brand-border bg-brand-light/40 p-5 space-y-4">
            <div className="flex items-start gap-3">
              <Mail className="h-5 w-5 text-brand-primary shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-brand-text">Operations Desk</p>
                <p className="text-xs text-brand-muted">Direct email alerts routed to Platform Admins</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="h-5 w-5 text-brand-primary shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-brand-text">Global &amp; Local Delivery</p>
                <p className="text-xs text-brand-muted">Online worldwide &amp; in-person classroom hubs</p>
              </div>
            </div>
          </div>
        </div>

        <div className="fmt-form-panel lg:col-span-7 rounded-card border border-brand-border bg-white p-6 sm:p-8 space-y-5">
          {submitted ? (
            <div className="rounded-[8px] border border-green-200 bg-green-50 p-6 text-center space-y-3">
              <CheckCircle2 className="h-8 w-8 text-green-700 mx-auto" />
              <h2 className="text-lg font-semibold text-green-900">Inquiry Sent Successfully</h2>
              <p className="text-sm text-green-800">
                Thank you for contacting Find My Trainer. Our team has received your inquiry and will
                respond via email shortly.
              </p>
              <Button variant="outline" size="sm" onClick={() => setSubmitted(false)}>
                Send Another Inquiry
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="text-lg font-semibold text-brand-text">{isTeam ? 'Team Training Inquiry' : 'Send Us a Message'}</h2>
              {error && (
                <div className="rounded-[8px] border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
                  {error}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  id="inquiry-name" label="Full Name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                />
                <Input
                  id="inquiry-email" label="Email Address"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  id="inquiry-phone" label="Phone Number"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="9876543210"
                />
                {isTeam ? (
                  <Select id="inquiry-type" label="Training Type" defaultValue="TEAM" options={[{ label: 'Team', value: 'TEAM' }]} />
                ) : (
                  <Input
                    id="inquiry-subject" label="Subject"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g., Booking question"
                  />
                )}
              </div>
              {isTeam && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input id="inquiry-skill" label="Skill or Topic" required pattern=".*\S.*" maxLength={120} value={skillName}
                      onChange={(e) => setSkillName(e.target.value)} placeholder="e.g., SQL" />
                    <Input id="inquiry-learners" label="Number of Learners" type="number" required min={2} max={500} step={1}
                      value={learnersCount} onChange={(e) => setLearnersCount(e.target.value)} placeholder="e.g., 12" />
                  </div>
                  <Select id="inquiry-mode" label="Preferred Training Mode" value={preferredMode} onChange={(e) => setPreferredMode(e.target.value)}
                    options={[{ label: 'Not decided yet', value: '' }, { label: 'Online', value: 'ONLINE' }, { label: 'In person', value: 'OFFLINE' }]} />
                </>
              )}
              <Textarea
                id="inquiry-message"
                label={isTeam ? 'Training Goals (optional)' : 'Message'}
                required={!isTeam}
                maxLength={3000}
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us what skills, training mode, headcount, or timeline you are looking for..."
              />
              <Button
                type="submit"
                loading={submitting}
                icon={<Send className="h-4 w-4" />}
              >
                Submit Inquiry
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
