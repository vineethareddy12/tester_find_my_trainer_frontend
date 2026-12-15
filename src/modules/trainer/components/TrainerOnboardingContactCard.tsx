import React, { useId, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button, Input } from '../../../shared/components';
import { apiClient, getApiErrorMessage } from '../../../shared/services/apiClient';
import { useAuthStore } from '../../../shared/stores/authStore';
import { ApiSuccessResponse } from '../../../shared/types/api.types';
import { trainerContactDetailsSchema } from '../../../shared/validations/authSchemas';

export interface TrainerContactDetails {
  fullName: string;
  phone: string | null;
  email: string;
}

export const TrainerOnboardingContactCard: React.FC<{ details: TrainerContactDetails }> = ({ details }) => {
  const uid = useId();
  const queryClient = useQueryClient();
  const updateUser = useAuthStore((state) => state.updateUser);
  const canEdit = useAuthStore((state) => state.user?.permissions.includes('trainer.profile.update'));
  const [draft, setDraft] = useState<{ fullName: string; phone: string } | null>(null);
  const [errors, setErrors] = useState<Partial<Record<'fullName' | 'phone', string>>>({});
  const [notice, setNotice] = useState('');
  const save = useMutation({
    mutationFn: async (changes: { fullName: string; phone: string }) => {
      const res = await apiClient.patch<ApiSuccessResponse<TrainerContactDetails>>('/trainer/profile', changes);
      return res.data.data;
    },
    onSuccess: ({ fullName, phone }) => {
      queryClient.setQueryData<TrainerContactDetails>(['trainer', 'profile'], (current) =>
        current ? { ...current, fullName, phone } : current,
      );
      updateUser({ fullName, phone });
      setDraft(null);
      setNotice('Contact details saved.');
      void queryClient.invalidateQueries({ queryKey: ['trainer', 'dashboard'] });
    },
  });

  return (
    <section aria-labelledby={`${uid}-heading`} className="space-y-3 rounded-control border border-brand-border bg-brand-light/30 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <h3 id={`${uid}-heading`} className="text-sm font-semibold text-brand-primary">Confirm your details</h3>
        {!draft && canEdit && (
          <button type="button" className="text-xs font-semibold text-brand-primary underline" onClick={() => {
            save.reset();
            setErrors({});
            setNotice('');
            setDraft({ fullName: details.fullName, phone: details.phone ?? '' });
          }}>Edit details</button>
        )}
      </div>
      {draft ? (
        <form noValidate className="space-y-3" onSubmit={(event) => {
          event.preventDefault();
          if (save.isPending) return;
          save.reset();
          const parsed = trainerContactDetailsSchema.safeParse(draft);
          if (!parsed.success) {
            const fields = parsed.error.flatten().fieldErrors;
            setErrors({ fullName: fields.fullName?.[0], phone: fields.phone?.[0] });
            return;
          }
          setErrors({});
          save.mutate(parsed.data);
        }}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input id={`${uid}-name`} label="Full name" autoComplete="name" autoFocus required error={errors.fullName}
              value={draft.fullName} onChange={(e) => setDraft({ ...draft, fullName: e.target.value })} />
            <div className="min-w-0 text-xs">
              <p className="text-brand-muted">Email (read-only)</p>
              <p className="mt-1 break-words font-medium text-brand-text">{details.email}</p>
            </div>
            <Input id={`${uid}-phone`} label="Phone number" type="tel" inputMode="numeric" maxLength={10} autoComplete="tel" required error={errors.phone}
              value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })} />
          </div>
          {save.error && <p role="alert" className="text-xs text-red-800">{getApiErrorMessage(save.error, 'Could not save contact details.')}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <Button size="sm" variant="outline" type="button" disabled={save.isPending} onClick={() => { setDraft(null); setErrors({}); save.reset(); }}>
              Cancel
            </Button>
            <Button size="sm" type="submit" loading={save.isPending}>Save details</Button>
          </div>
        </form>
      ) : (
        <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
          {[
            { label: 'Name', value: details.fullName },
            { label: 'Email', value: details.email },
            { label: 'Phone', value: details.phone || 'Not provided' },
          ].map(({ label, value }) => (
            <div key={label} className="min-w-0">
              <dt className="text-brand-muted">{label}</dt>
              <dd className="mt-1 break-words font-medium text-brand-text">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {notice && <p role="status" className="text-xs font-medium text-green-800">{notice}</p>}
    </section>
  );
};
