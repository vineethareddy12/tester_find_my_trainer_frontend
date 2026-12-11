// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { FindTrainersPage } from './FindTrainersPage';
import { TrainerPublicDetailPage } from './TrainerPublicDetailPage';
import { CompareTrainersPage } from './CompareTrainersPage';
const mocks = vi.hoisted(() => ({
  listTrainers: vi.fn(), listSkills: vi.fn(), detail: vi.fn(), create: vi.fn(),
}));
vi.mock('../services/publicApi', () => ({
  publicApi: { listTrainers: mocks.listTrainers, listSkills: mocks.listSkills, getTrainerDetail: mocks.detail },
}));
vi.mock('../../bookings/services/bookingsApi', () => ({ bookingsApi: { createRequest: mocks.create } }));
vi.mock('../../../shared/stores/authStore', () => ({
  useAuthStore: (select: (state: { user: { roles: string[] } }) => unknown) =>
    select({ user: { roles: ['APPLICANT'] } }),
}));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

const skillId = '11111111-1111-4111-8111-111111111111';
const first = { id: 'first', fullName: 'First trainer' };
const second = { id: 'second', fullName: 'Second trainer' };
function trainer({ id, fullName } = first) {
  return {
    id, fullName, headline: 'Instructor', experienceYears: 6, skills: [{ id: 'trainer-skill', skillId, name: 'SQL' }],
    modes: ['ONLINE'], offlineCities: [], preferredLocations: [], languages: [], rating: null, reviewCount: 0,
    startingPrice: null, currency: 'INR', hasApprovedDemo: false, primaryTimeZone: 'Asia/Kolkata',
    primaryTimeZoneShort: 'IST', onlinePlatforms: [], bio: '', offerings: [], approvedDemos: [],
    experiences: [], certifications: [], reviews: [],
  };
}
function CurrentRoute() {
  const location = useLocation();
  return <output data-testid="url">{location.pathname}{location.search}</output>;
}
function setup(url: string) {
  mocks.listTrainers.mockResolvedValue({
    items: [trainer(first), trainer(second)], meta: { page: 1, limit: 12, total: 2, totalPages: 1 },
  });
  mocks.listSkills.mockResolvedValue([{ id: 'category', name: 'Data', skills: [{ id: skillId, name: 'SQL', trainerCount: 2 }] }]);
  mocks.detail.mockImplementation(async (id: string) => trainer(id === second.id ? second : first));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[url]}>
        <CurrentRoute />
        <Routes>
          <Route path="/applicant/find-trainers" element={<FindTrainersPage inPortal />} />
          <Route path="/applicant/trainers/compare" element={<CompareTrainersPage inPortal />} />
          <Route path="/applicant/trainers/:id" element={<TrainerPublicDetailPage inPortal />} />
          <Route path="/applicant/bookings" element={<div>Booking requests</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

it('preserves applicant filters through a profile and portal comparison without searching for slots', async () => {
  setup(`/applicant/find-trainers?q=SQL&skillId=${skillId}&trainingMode=ONLINE&availableFrom=2099-01-01`);
  await screen.findByText('First trainer');
  expect(screen.queryByText('Available From')).toBeNull();
  expect(mocks.listTrainers.mock.calls[0][0]).toMatchObject({ q: 'SQL', skillId, trainingMode: 'ONLINE' });
  expect(mocks.listTrainers.mock.calls[0][0]).not.toHaveProperty('availableFrom');

  fireEvent.click(screen.getAllByRole('button', { name: 'View Profile' })[0]);
  await screen.findByRole('heading', { name: 'First trainer' });
  expect(screen.queryByText(/Weekly Schedule/)).toBeNull();
  const link = screen.getByRole('link', { name: 'Find Trainers' });
  expect(link.getAttribute('href')).toContain('trainingMode=ONLINE');
  expect(link.getAttribute('href')).not.toContain('availableFrom');
  fireEvent.click(link);
  await screen.findByText('First trainer');

  fireEvent.click(screen.getAllByRole('button', { name: 'Compare' })[0]);
  fireEvent.click(screen.getByRole('button', { name: 'Compare' }));
  fireEvent.click(screen.getByRole('button', { name: 'Compare (2)' }));
  await screen.findByRole('heading', { name: 'Compare Verified Trainers' });
  expect(screen.getByTestId('url').textContent).toContain('/applicant/trainers/compare');
  fireEvent.click(screen.getByRole('link', { name: 'Back to Find Trainers' }));
  await screen.findByText('First trainer');
  expect(screen.getByTestId('url').textContent).toContain('q=SQL');
  expect(screen.getAllByRole('button', { name: 'Added to Compare' })).toHaveLength(2);
});

it('submits an applicant booking request without slot, date, start time, or end time', async () => {
  mocks.create.mockResolvedValue({ bookingNumber: 'MT-2099-00001' });
  setup('/applicant/trainers/first?book=1');
  await screen.findByText(/No time selection needed/);
  expect(screen.queryByText('Preferred Date *')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Submit Booking Request' }));
  await waitFor(() => expect(mocks.create).toHaveBeenCalledOnce());
  expect(mocks.create.mock.calls[0][0]).toMatchObject({
    trainerId: 'first', trainerSkillId: 'trainer-skill',
    trainingMode: 'ONLINE', trainingType: 'ONE_TO_ONE', learnersCount: 1,
  });
  for (const key of ['availabilitySlotId', 'preferredDate', 'preferredStartTime', 'preferredEndTime']) {
    expect(mocks.create.mock.calls[0][0]).not.toHaveProperty(key);
  }
  await screen.findByText('Booking requests');
});

it('uses the selected trainer category without an Applicant Type filter', async () => {
  setup('/applicant/find-trainers?applicantType=INDIVIDUAL');
  await screen.findByText('First trainer');
  expect(screen.queryByText('Applicant Type')).toBeNull();
  expect(mocks.listTrainers.mock.calls[0][0]).not.toHaveProperty('applicantType');
  fireEvent.change(screen.getByRole('combobox', { name: 'Skill Category' }), { target: { value: 'category' } });
  await waitFor(() => expect(mocks.listTrainers.mock.lastCall?.[0]).toMatchObject({ categoryId: 'category' }));
  expect(screen.queryByRole('combobox', { name: 'Training Format' })).toBeNull();
});

it('ignores obsolete package filters so a new trainer without offerings can still appear', async () => {
  setup('/applicant/find-trainers?applicantType=CORPORATE&trainingType=CORPORATE&maxPrice=2000&minBatchCapacity=8&sort=price_asc');
  await screen.findByText('First trainer');
  const query = mocks.listTrainers.mock.calls[0][0];
  for (const key of ['applicantType', 'trainingType', 'maxPrice', 'minBatchCapacity']) expect(query).not.toHaveProperty(key);
  expect(query.sort).toBe('relevance');
});

it('submits a team request without selecting a training offering', async () => {
  mocks.create.mockResolvedValue({ bookingNumber: 'MT-2099-00002' });
  setup('/applicant/trainers/first?book=1');
  await screen.findByLabelText('Who is this for?');
  expect(screen.queryByText(/Training Offerings|Request Course/)).toBeNull();
  fireEvent.change(screen.getByLabelText('Who is this for?'), { target: { value: 'GROUP' } });
  fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '6' } });
  fireEvent.click(screen.getByRole('button', { name: 'Submit Booking Request' }));
  await waitFor(() => expect(mocks.create).toHaveBeenCalledOnce());
  expect(mocks.create.mock.calls[0][0]).toMatchObject({ trainingType: 'GROUP', learnersCount: 6 });
  expect(mocks.create.mock.calls[0][0]).not.toHaveProperty('trainingOfferingId');
});
