import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { Session } from '@supabase/supabase-js';
import type { ReactNode } from 'react';

import { useSessionStore } from '@/stores/session';

import { FeedScreen } from './FeedScreen';

const ME = '11111111-1111-4111-8111-111111111111';
const PARTNER = '22222222-2222-4222-8222-222222222222';
const COUPLE = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

// --- Supabase mock ---------------------------------------------------------------------------
type Row = Record<string, unknown>;
const mockTables: Record<string, Row[]> = {};
type MockHandler = (payload: unknown) => void;
const mockRealtimeHandlers: MockHandler[] = [];
const mockRpc = jest.fn();
const mockOn = jest.fn();
const mockRemoveChannel = jest.fn();

jest.mock('@/lib/supabase', () => {
  // Minimal thenable query builder: records filters and resolves with the table's rows.
  const builder = (table: string) => {
    const query = {
      select: () => query,
      eq: () => query,
      neq: () => query,
      order: () => query,
      limit: () => query,
      single: () => Promise.resolve({ data: mockTables[table]?.[0] ?? null, error: null }),
      then: (resolve: (v: unknown) => unknown) =>
        Promise.resolve({ data: mockTables[table] ?? [], error: null }).then(resolve),
    };
    return query;
  };
  const channel = {
    on: (...args: unknown[]) => {
      mockOn(...args);
      mockRealtimeHandlers.push(args[2] as MockHandler);
      return channel;
    },
    subscribe: () => channel,
  };
  return {
    supabase: {
      from: (table: string) => builder(table),
      rpc: (...args: unknown[]) => mockRpc(...args),
      channel: () => channel,
      removeChannel: (...args: unknown[]) => mockRemoveChannel(...args),
    },
  };
});

function achievement(overrides: Partial<Row>): Row {
  return {
    id: 'a1',
    couple_id: COUPLE,
    author_id: PARTNER,
    title: 'Cooked dinner',
    note: null,
    category: 'chores',
    photo_path: null,
    proposed_points: 15,
    status: 'pending',
    reviewed_by: null,
    reviewed_at: null,
    created_at: '2026-12-01T00:00:00Z',
    author: { display_name: 'Bailey' },
    ...overrides,
  };
}

function renderFeed() {
  // gcTime: Infinity avoids React Query's GC timers keeping the Jest worker alive.
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { gcTime: Infinity },
    },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return render(<FeedScreen />, { wrapper });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockRealtimeHandlers.length = 0;
  mockTables.profiles = [{ id: ME, couple_id: COUPLE, display_name: 'Alex', push_token: null }];
  mockTables.achievements = [
    achievement({ id: 'a1', title: 'Cooked dinner', status: 'pending' }),
    achievement({ id: 'a2', title: 'Booked the hike', status: 'approved' }),
  ];
  mockTables.balances = [];
  useSessionStore.setState({
    session: { user: { id: ME } } as Session,
    initialized: true,
  });
});

it("renders the partner's achievements from the live query", async () => {
  await renderFeed();
  expect(await screen.findByText('Cooked dinner')).toBeOnTheScreen();
  expect(screen.getByText('Booked the hike')).toBeOnTheScreen();
  expect(screen.getByText('approved')).toBeOnTheScreen();
  // Only the pending one offers review actions.
  expect(screen.getAllByRole('button', { name: 'Approve' })).toHaveLength(1);
});

it('approves through the approve_achievement RPC', async () => {
  mockRpc.mockResolvedValue({ data: achievement({ status: 'approved' }), error: null });
  await renderFeed();
  await fireEvent.press(await screen.findByRole('button', { name: 'Approve' }));
  await waitFor(() =>
    expect(mockRpc).toHaveBeenCalledWith('approve_achievement', { p_achievement_id: 'a1' }),
  );
});

it('subscribes to couple-scoped Realtime changes and refetches on events', async () => {
  const { unmount } = await renderFeed();
  await screen.findByText('Cooked dinner');

  await waitFor(() =>
    expect(mockOn).toHaveBeenCalledWith(
      'postgres_changes',
      expect.objectContaining({ table: 'achievements', filter: `couple_id=eq.${COUPLE}` }),
      expect.any(Function),
    ),
  );

  // Partner logs something new; a Realtime event should trigger a refetch.
  mockTables.achievements = [
    achievement({ id: 'a3', title: 'Folded the laundry' }),
    ...(mockTables.achievements ?? []),
  ];
  await act(async () =>
    mockRealtimeHandlers.forEach((handler) => handler({ eventType: 'INSERT' })),
  );
  expect(await screen.findByText('Folded the laundry')).toBeOnTheScreen();

  await unmount();
  expect(mockRemoveChannel).toHaveBeenCalled();
});
