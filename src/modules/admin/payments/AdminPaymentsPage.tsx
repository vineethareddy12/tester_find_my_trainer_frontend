import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge, Button, DataTable, DataTableColumn, Input, Modal, PageHeader, SearchBar, Textarea } from '../../../shared/components';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { useDebounce } from '../../../shared/hooks/useDebounce';
import { apiClient, getApiErrorMessage } from '../../../shared/services/apiClient';
import { ApiSuccessResponse, PaginationMeta } from '../../../shared/types/api.types';
import { formatPaymentAmount } from './formatPaymentAmount';

interface Receipt {
  id: string;
  amount: string;
  currency: string;
  reference: string;
  recordedAt: string;
  voidedAt: string | null;
  voidReason: string | null;
}
interface PaymentRow {
  id: string;
  bookingNumber: string;
  clientName: string;
  currency: string;
  booked: string;
  received: string;
  outstanding: string;
  status: 'PAID' | 'UNPAID' | 'PARTIAL' | 'NO_FEE' | 'CANCELLED';
  canRecord: boolean;
  receipts: Receipt[];
}
interface LegacyRow {
  id: string;
  applicantName?: string;
  amount?: number | null;
  currency?: string;
  status?: string;
}

const statusLabels: Record<PaymentRow['status'], string> = {
  PAID: 'Paid', UNPAID: 'Unpaid', PARTIAL: 'Partial', NO_FEE: 'No fee', CANCELLED: 'Cancelled',
};
const statusVariants = { PAID: 'success', UNPAID: 'warning', PARTIAL: 'warning', NO_FEE: 'neutral', CANCELLED: 'neutral' } as const;

export const AdminPaymentsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const showToast = useToastStore(state => state.showToast);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const searchTerm = useDebounce(search, 250);
  const [selected, setSelected] = useState<PaymentRow | null>(null);
  const [amount, setAmount] = useState('');
  const [reference, setReference] = useState('');
  const [receiptId, setReceiptId] = useState('');
  const [voiding, setVoiding] = useState<Receipt | null>(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const payments = useQuery({
    queryKey: ['admin', 'payments', searchTerm, page],
    queryFn: async () => {
      const { data } = await apiClient.get<ApiSuccessResponse<{ items: PaymentRow[]; legacy: LegacyRow[] }>>(
        '/admin/payments', { params: { search: searchTerm || undefined, page } },
      );
      return { ...data.data, meta: data.meta as PaginationMeta };
    },
  });

  const open = (row: PaymentRow) => {
    setSelected(row);
    setReceiptId(crypto.randomUUID());
    setAmount('');
    setReference('');
    setVoiding(null);
    setReason('');
    setError(null);
  };
  const onSuccess = (updated: PaymentRow) => {
    open(updated);
    void queryClient.invalidateQueries({ queryKey: ['admin', 'payments'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'reports', 'summary'] });
  };
  const record = useMutation({
    mutationFn: async () => (await apiClient.post<ApiSuccessResponse<PaymentRow>>(
      '/admin/payments/' + selected!.id + '/receipts',
      { receiptId, amount: amount.trim(), currency: selected!.currency, reference: reference.trim() },
    )).data.data,
    onSuccess: (row) => { onSuccess(row); showToast('Receipt recorded. No payment was processed.', 'success'); },
    onError: err => setError(getApiErrorMessage(err)),
  });
  const voidMutation = useMutation({
    mutationFn: async () => (await apiClient.patch<ApiSuccessResponse<PaymentRow>>(
      '/admin/payments/' + selected!.id + '/receipts/' + voiding!.id + '/void', { reason: reason.trim() },
    )).data.data,
    onSuccess: (row) => { onSuccess(row); showToast('Receipt voided. No refund was issued.', 'success'); },
    onError: err => setError(getApiErrorMessage(err)),
  });

  const columns: DataTableColumn<PaymentRow>[] = [
    { key: 'booking', header: 'Booking / Client', render: row => (
      <div><p className="font-semibold">{row.bookingNumber}</p><p className="text-xs text-brand-muted">{row.clientName}</p></div>
    ) },
    { key: 'booked', header: 'Booked fee', render: row => formatPaymentAmount(row.currency, row.booked) },
    { key: 'received', header: 'Received', render: row => formatPaymentAmount(row.currency, row.received) },
    { key: 'outstanding', header: 'Outstanding', render: row => row.status === 'CANCELLED' ? '—' : formatPaymentAmount(row.currency, row.outstanding) },
    { key: 'status', header: 'Status', render: row => <Badge variant={statusVariants[row.status]}>{statusLabels[row.status]}</Badge> },
  ];
  const busy = record.isPending || voidMutation.isPending;
  const validAmount = /^(?:0|[1-9]\d{0,7})(?:\.\d{1,2})?$/.test(amount.trim()) &&
    Number(amount) > 0 && Number(amount) <= Number(selected?.outstanding);
  const meta = payments.data?.meta;

  return (
    <div className="space-y-5">
      <PageHeader title="Booking Payments" description="Record money already received outside the app. This page does not charge clients, send reminders, or issue refunds." />
      <div className="max-w-lg">
        <SearchBar value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Search booking reference or client name..." />
      </div>
      <DataTable
        columns={columns} rows={payments.data?.items ?? []} rowKey={row => row.id}
        loading={payments.isLoading} error={payments.isError ? getApiErrorMessage(payments.error) : null}
        onRetry={() => payments.refetch()} emptyTitle="No matching booking payments"
        emptyDescription="Confirmed bookings appear automatically with their agreed fee."
        pagination={meta ? { page: meta.page, totalPages: meta.totalPages, totalItems: meta.total, onPageChange: setPage } : undefined}
        rowActions={row => <Button size="sm" variant="outline" onClick={() => open(row)}>{row.canRecord ? 'Record Payment' : 'View Receipts'}</Button>}
      />
      {!!payments.data?.legacy.length && (
        <section className="rounded-card border border-brand-border bg-white p-4 space-y-2">
          <h2 className="font-semibold">Original payment records</h2>
          <p className="text-sm text-brand-muted">Saved before booking linking. These records are preserved for reference, are read-only, and are excluded from report totals.</p>
          <ul className="text-sm space-y-1">{payments.data.legacy.map((row, i) => (
            <li key={row.id ?? i}>{row.applicantName || 'Unnamed client'} · {row.amount == null ? 'Amount unavailable' : formatPaymentAmount(row.currency || 'INR', row.amount)} · {row.status || 'Unknown status'}</li>
          ))}</ul>
        </section>
      )}
      <Modal open={Boolean(selected)} onClose={() => { if (!busy) setSelected(null); }}
        title={selected ? 'Payments for ' + selected.bookingNumber : 'Booking payments'}>
        {selected && (
          <div className="space-y-4">
            <dl className="grid grid-cols-3 gap-2 text-sm">
              <div><dt className="text-brand-muted">Booked fee</dt><dd className="font-semibold">{formatPaymentAmount(selected.currency, selected.booked)}</dd></div>
              <div><dt className="text-brand-muted">Received</dt><dd className="font-semibold">{formatPaymentAmount(selected.currency, selected.received)}</dd></div>
              <div><dt className="text-brand-muted">Outstanding</dt><dd className="font-semibold">{selected.status === 'CANCELLED' ? '—' : formatPaymentAmount(selected.currency, selected.outstanding)}</dd></div>
            </dl>
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            {voiding ? (
              <form className="space-y-3" onSubmit={event => { event.preventDefault(); setError(null); voidMutation.mutate(); }}>
                <p className="text-sm">Void receipt <strong>{voiding.reference}</strong> only if it was recorded in error. This does not issue a refund.</p>
                <Textarea id="void-reason" label="Reason for voiding" value={reason} onChange={event => setReason(event.target.value)} maxLength={300} required />
                <div className="flex gap-2">
                  <Button type="submit" variant="danger" loading={voidMutation.isPending} disabled={reason.trim().length < 5}>Void Receipt</Button>
                  <Button type="button" variant="outline" disabled={busy} onClick={() => { setVoiding(null); setError(null); }}>Cancel</Button>
                </div>
              </form>
            ) : selected.canRecord && (
              <form className="space-y-3" onSubmit={event => { event.preventDefault(); setError(null); record.mutate(); }}>
                <Input id="receipt-amount" label={'Amount received (' + selected.currency + ')'} inputMode="decimal" value={amount} onChange={event => setAmount(event.target.value)} placeholder="e.g. 4000" required />
                <Input id="receipt-reference" label="Payment reference" value={reference} onChange={event => setReference(event.target.value)} placeholder="Bank reference or cash receipt number" maxLength={200} required />
                <Button type="submit" loading={record.isPending} disabled={!validAmount || reference.trim().length < 2}>Save Receipt</Button>
              </form>
            )}
            <section className="space-y-2">
              <h3 className="font-semibold">Receipt history</h3>
              {selected.receipts.length === 0 ? <p className="text-sm text-brand-muted">No receipts recorded.</p> : (
                <ul className="space-y-2">{selected.receipts.map(receipt => (
                  <li key={receipt.id} className="flex flex-wrap justify-between gap-2 border-t border-brand-border pt-2 text-sm">
                    <div>
                      <p>{formatPaymentAmount(receipt.currency, receipt.amount)} · {receipt.reference}</p>
                      <p className="text-xs text-brand-muted">{new Date(receipt.recordedAt).toLocaleString()}{receipt.voidedAt ? ' · Voided: ' + (receipt.voidReason ?? '') : ''}</p>
                    </div>
                    {!receipt.voidedAt && !voiding && <Button variant="outline" size="sm" disabled={busy} onClick={() => { setVoiding(receipt); setReason(''); setError(null); }}>Void</Button>}
                  </li>
                ))}</ul>
              )}
            </section>
          </div>
        )}
      </Modal>
    </div>
  );
};
