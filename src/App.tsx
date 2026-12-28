/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import type {
  AppState,
  AppView,
  BookingItem,
  BookingSearchCriteria,
  BusStatus,
  Currency,
  ExpenseItem,
  TripItem,
} from './types';
import { TODAY_ISO } from './data/seed';
import { loadAppState, resetAppState, saveAppState } from './data/storage';
import { addDaysIso } from './utils/finance';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { HomeView } from './components/HomeView';
import { BookingFlow } from './components/BookingFlow';
import { TrackView } from './components/TrackView';
import { ProposalView } from './components/ProposalView';
import { AdminDashboard } from './components/AdminDashboard';

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [currentView, setCurrentView] = useState<AppView>('home');
  const [currency, setCurrency] = useState<Currency>('CDF');
  const [trackQuery, setTrackQuery] = useState<string>('');
  const [searchCriteria, setSearchCriteria] = useState<BookingSearchCriteria>({
    origin: 'Lubumbashi',
    destination: 'Kolwezi',
    date: TODAY_ISO,
    returnDate: addDaysIso(TODAY_ISO, 1),
    tripType: 'one_way',
    passengersCount: 2,
  });

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  const handleNavigate = (view: AppView, anchor?: string) => {
    setCurrentView(view);
    if (anchor) {
      window.setTimeout(() => {
        const el = document.getElementById(anchor);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 40);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSearch = (criteria: BookingSearchCriteria) => {
    setSearchCriteria(criteria);
    setCurrentView('booking');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCompleteBooking = (booking: BookingItem) => {
    setState((prev) => {
      const nextTrips = prev.trips.map((trip) => {
        if (trip.id === booking.tripId) {
          const merged = Array.from(new Set([...trip.occupiedSeats, ...booking.seats])).sort(
            (a, b) => a - b
          );
          return { ...trip, occupiedSeats: merged };
        }
        if (booking.returnTripId && booking.returnSeats && trip.id === booking.returnTripId) {
          const merged = Array.from(new Set([...trip.occupiedSeats, ...booking.returnSeats])).sort(
            (a, b) => a - b
          );
          return { ...trip, occupiedSeats: merged };
        }
        return trip;
      });

      const existingClient = prev.clients.find(
        (c) => c.phone.replace(/\s+/g, '') === booking.contactPhone.replace(/\s+/g, '')
      );
      const nextClients = existingClient
        ? prev.clients.map((c) =>
            c.id === existingClient.id
              ? {
                  ...c,
                  totalTrips: c.totalTrips + 1,
                  totalSpentCdf: c.totalSpentCdf + booking.totalCdf,
                  lastTripDate: booking.date,
                }
              : c
          )
        : [
            {
              id: `c-${Date.now()}`,
              fullName: booking.contactName,
              phone: booking.contactPhone,
              email: 'non-renseigne@client.cd',
              city: booking.routeLabel.split('→')[0]?.trim() || 'Lubumbashi',
              segment: 'Particulier' as const,
              totalTrips: 1,
              totalSpentCdf: booking.totalCdf,
              lastTripDate: booking.date,
            },
            ...prev.clients,
          ];

      return {
        ...prev,
        trips: nextTrips,
        bookings: [booking, ...prev.bookings],
        clients: nextClients,
      };
    });
  };

  const handleRescheduleBooking = (bookingId: string, newDate: string) => {
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              date: newDate,
              status: 'rescheduled',
            }
          : b
      ),
    }));
  };

  const handleCancelBooking = (bookingId: string) => {
    setState((prev) => {
      const target = prev.bookings.find((b) => b.id === bookingId);
      if (!target || target.status === 'cancelled') return prev;
      const freedSet = new Set(target.seats);
      const freedReturnSet = new Set(target.returnSeats ?? []);
      return {
        ...prev,
        bookings: prev.bookings.map((b) =>
          b.id === bookingId ? { ...b, status: 'cancelled' } : b
        ),
        trips: prev.trips.map((t) => {
          if (t.id === target.tripId) {
            return { ...t, occupiedSeats: t.occupiedSeats.filter((s) => !freedSet.has(s)) };
          }
          if (target.returnTripId && t.id === target.returnTripId) {
            return { ...t, occupiedSeats: t.occupiedSeats.filter((s) => !freedReturnSet.has(s)) };
          }
          return t;
        }),
      };
    });
  };

  const handleUpdateBookingStatus = (bookingId: string, status: 'boarded' | 'cancelled') => {
    if (status === 'cancelled') {
      handleCancelBooking(bookingId);
      return;
    }
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) => (b.id === bookingId ? { ...b, status } : b)),
    }));
  };

  const handleAddExpense = (expense: ExpenseItem) => {
    setState((prev) => ({
      ...prev,
      expenses: [expense, ...prev.expenses],
    }));
  };

  const handleAddTrip = (trip: TripItem) => {
    setState((prev) => ({
      ...prev,
      trips: [trip, ...prev.trips],
    }));
  };

  const handleUpdateBusStatus = (busId: string, status: BusStatus) => {
    setState((prev) => ({
      ...prev,
      buses: prev.buses.map((b) => (b.id === busId ? { ...b, status } : b)),
    }));
  };

  const handleUpdateRoutePrice = (routeId: string, newPriceCdf: number) => {
    setState((prev) => ({
      ...prev,
      routes: prev.routes.map((r) => (r.id === routeId ? { ...r, priceCdf: newPriceCdf } : r)),
    }));
  };

  const handleResetDemoData = () => {
    const fresh = resetAppState();
    setState(fresh);
  };

  const handleGoToTrack = (reference: string) => {
    setTrackQuery(reference);
    setCurrentView('track');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleWhatsAppSent = (
    bookingId: string,
    phone: string,
    mode: 'payment' | 'complete',
    sentAt: string
  ) => {
    setState((prev) => {
      const existing = prev.whatsappLogs ?? [];
      const filtered = existing.filter((l) => l.bookingId !== bookingId);
      return {
        ...prev,
        whatsappLogs: [{ bookingId, phone, mode, sentAt }, ...filtered],
      };
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <Header currentView={currentView} onNavigate={handleNavigate} />

      <main className="flex-1">
        {currentView === 'home' && (
          <HomeView
            routes={state.routes}
            currency={currency}
            onCurrencyChange={setCurrency}
            searchCriteria={searchCriteria}
            onSearch={handleSearch}
            onNavigate={handleNavigate}
          />
        )}

        {currentView === 'booking' && (
          <BookingFlow
            routes={state.routes}
            buses={state.buses}
            trips={state.trips}
            existingBookingsCount={state.bookings.length}
            currency={currency}
            onCurrencyChange={setCurrency}
            criteria={searchCriteria}
            onCriteriaChange={setSearchCriteria}
            onCompleteBooking={handleCompleteBooking}
            onGoToTrack={handleGoToTrack}
            whatsappLogs={state.whatsappLogs ?? []}
            onWhatsAppSent={handleWhatsAppSent}
          />
        )}

        {currentView === 'track' && (
          <TrackView
            bookings={state.bookings}
            parcels={state.parcels}
            currency={currency}
            onCurrencyChange={setCurrency}
            initialQuery={trackQuery}
            onRescheduleBooking={handleRescheduleBooking}
            onCancelBooking={handleCancelBooking}
            whatsappLogs={state.whatsappLogs ?? []}
            onWhatsAppSent={handleWhatsAppSent}
          />
        )}

        {currentView === 'proposal' && <ProposalView onNavigate={handleNavigate} />}

        {currentView === 'admin' && (
          <AdminDashboard
            state={state}
            currency={currency}
            onCurrencyChange={setCurrency}
            onAddExpense={handleAddExpense}
            onAddTrip={handleAddTrip}
            onUpdateBusStatus={handleUpdateBusStatus}
            onUpdateBookingStatus={handleUpdateBookingStatus}
            onUpdateRoutePrice={handleUpdateRoutePrice}
            onResetDemoData={handleResetDemoData}
            onWhatsAppSent={handleWhatsAppSent}
          />
        )}
      </main>

      <Footer onNavigate={handleNavigate} />
    </div>
  );
}
