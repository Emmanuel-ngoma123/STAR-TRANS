import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Bus,
  CalendarClock,
  Download,
  LayoutDashboard,
  Map as MapIcon,
  MessageCircle,
  Plus,
  Receipt,
  RotateCcw,
  Search,
  Ticket,
  Users,
} from 'lucide-react';
import type {
  AdminSection,
  AppState,
  BookingItem,
  BusStatus,
  Currency,
  ExpenseCategory,
  ExpenseItem,
  TripClass,
  TripItem,
} from '../types';
import { MONTHLY_FINANCE_SERIES, ROUTE_PERFORMANCE_SERIES } from '../data/seed';
import {
  PAYMENT_METHOD_LABELS,
  computeExecutiveKpis,
  formatFrenchDate,
  formatMoney,
} from '../utils/finance';
import { WhatsAppNotificationPanel } from './WhatsAppNotificationModal';
import { downloadBookingPdf } from '../utils/pdfExport';

interface AdminDashboardProps {
  state: AppState;
  currency: Currency;
  onCurrencyChange: (c: Currency) => void;
  onAddExpense: (expense: ExpenseItem) => void;
  onAddTrip: (trip: TripItem) => void;
  onUpdateBusStatus: (busId: string, status: BusStatus) => void;
  onUpdateBookingStatus: (bookingId: string, status: 'boarded' | 'cancelled') => void;
  onUpdateRoutePrice: (routeId: string, newPriceCdf: number) => void;
  onResetDemoData: () => void;
  onWhatsAppSent: (
    bookingId: string,
    phone: string,
    mode: 'payment' | 'complete',
    sentAt: string
  ) => void;
}

const SIDEBAR_ITEMS: Array<{ id: AdminSection; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Aperçu financier', icon: LayoutDashboard },
  { id: 'bookings', label: 'Réservations', icon: Ticket },
  { id: 'trips', label: 'Voyages & Horaires', icon: CalendarClock },
  { id: 'routes', label: 'Itinéraires & Tarifs', icon: MapIcon },
  { id: 'fleet', label: 'Flotte de bus', icon: Bus },
  { id: 'expenses', label: 'Dépenses', icon: Receipt },
  { id: 'clients', label: 'Clients', icon: Users },
];

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Carburant',
  'Maintenance',
  'Péages',
  'Salaires',
  'Terminal',
  'Assurance',
];

const BUS_STATUS_LABELS: Record<BusStatus, { label: string; cls: string }> = {
  available: { label: 'Disponible', cls: 'text-emerald-700 font-semibold' },
  en_route: { label: 'En route', cls: 'text-[#0B1F3A] font-semibold' },
  maintenance: { label: 'Maintenance', cls: 'text-amber-700 font-semibold' },
};

const BOOKING_STATUS_TEXT: Record<string, { label: string; cls: string }> = {
  confirmed: { label: 'Confirmé', cls: 'text-emerald-700 font-semibold' },
  boarded: { label: 'Embarqué', cls: 'text-[#0B1F3A] font-semibold' },
  rescheduled: { label: 'Reprogrammé', cls: 'text-amber-700 font-semibold' },
  cancelled: { label: 'Annulé', cls: 'text-red-700 font-semibold' },
};

export function AdminDashboard({
  state,
  currency,
  onCurrencyChange,
  onAddExpense,
  onAddTrip,
  onUpdateBusStatus,
  onUpdateBookingStatus,
  onUpdateRoutePrice,
  onResetDemoData,
  onWhatsAppSent,
}: AdminDashboardProps) {
  const [section, setSection] = useState<AdminSection>('overview');
  const [bookingFilter, setBookingFilter] = useState<string>('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState<string>('all');
  const [clientFilter, setClientFilter] = useState<string>('');
  const [waBooking, setWaBooking] = useState<BookingItem | null>(null);

  // New Expense Form State
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('Carburant');
  const [expDesc, setExpDesc] = useState<string>('');
  const [expAmount, setExpAmount] = useState<string>('');
  const [expAgency, setExpAgency] = useState<string>('Lubumbashi');
  const [expBusCode, setExpBusCode] = useState<string>('ST-01');
  const [expError, setExpError] = useState<string | null>(null);

  // New Trip Form State
  const [tripRouteId, setTripRouteId] = useState<string>(state.routes[0]?.id ?? '');
  const [tripBusId, setTripBusId] = useState<string>(state.buses[0]?.id ?? '');
  const [tripDate, setTripDate] = useState<string>('2026-12-29');
  const [tripDepTime, setTripDepTime] = useState<string>('15:00');
  const [tripArrTime, setTripArrTime] = useState<string>('19:30');
  const [tripClass, setTripClass] = useState<TripClass>('Confort+');
  const [tripDriver, setTripDriver] = useState<string>('');
  const [tripFeedback, setTripFeedback] = useState<string | null>(null);

  // Route price editing
  const [editingRouteId, setEditingRouteId] = useState<string | null>(null);
  const [editingPrice, setEditingPrice] = useState<string>('');

  const kpis = useMemo(
    () => computeExecutiveKpis(state.bookings, state.expenses, state.trips, state.buses),
    [state.bookings, state.expenses, state.trips, state.buses]
  );

  const busMap = useMemo(() => new Map(state.buses.map((b) => [b.id, b])), [state.buses]);
  const routeMap = useMemo(() => new Map(state.routes.map((r) => [r.id, r])), [state.routes]);

  const filteredBookings = useMemo(() => {
    const q = bookingFilter.trim().toLowerCase();
    return state.bookings.filter((b) => {
      if (bookingStatusFilter !== 'all' && b.status !== bookingStatusFilter) return false;
      if (!q) return true;
      return (
        b.reference.toLowerCase().includes(q) ||
        b.contactName.toLowerCase().includes(q) ||
        b.routeLabel.toLowerCase().includes(q)
      );
    });
  }, [state.bookings, bookingFilter, bookingStatusFilter]);

  const filteredClients = useMemo(() => {
    const q = clientFilter.trim().toLowerCase();
    if (!q) return state.clients;
    return state.clients.filter(
      (c) =>
        c.fullName.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.segment.toLowerCase().includes(q)
    );
  }, [state.clients, clientFilter]);

  const paymentBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of state.bookings) {
      if (b.status === 'cancelled') continue;
      const key = PAYMENT_METHOD_LABELS[b.paymentMethod];
      map.set(key, (map.get(key) ?? 0) + b.totalCdf);
    }
    return Array.from(map.entries()).map(([name, totalCdf]) => ({ name, totalCdf }));
  }, [state.bookings]);

  const handleSubmitExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(expAmount);
    if (!expDesc.trim()) {
      setExpError('Veuillez décrire la dépense.');
      return;
    }
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setExpError('Veuillez saisir un montant valide en FC.');
      return;
    }
    setExpError(null);
    onAddExpense({
      id: `exp-${Date.now()}`,
      date: '2026-12-28',
      category: expCategory,
      description: expDesc.trim(),
      amountCdf: Math.round(numeric),
      busCode: expBusCode || undefined,
      agency: expAgency,
      recordedBy: 'Direction',
    });
    setExpDesc('');
    setExpAmount('');
  };

  const handleSubmitTrip = (e: React.FormEvent) => {
    e.preventDefault();
    const route = routeMap.get(tripRouteId);
    if (!route) return;
    const priceMultiplier = tripClass === 'VIP' ? 1.25 : tripClass === 'Confort+' ? 1.1 : 1;
    const newTrip: TripItem = {
      id: `t-${Date.now()}`,
      routeId: tripRouteId,
      busId: tripBusId,
      date: tripDate,
      departureTime: tripDepTime,
      arrivalTime: tripArrTime,
      priceCdf: Math.round(route.priceCdf * priceMultiplier),
      tripClass,
      driverName: tripDriver.trim() || 'Équipage de réserve',
      occupiedSeats: [],
      status: 'scheduled',
      boardingBay: 'Quai 2',
    };
    onAddTrip(newTrip);
    setTripDriver('');
    setTripFeedback(
      `Voyage ${route.origin} → ${route.destination} programmé le ${formatFrenchDate(tripDate)} à ${tripDepTime}.`
    );
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Sidebar Navigation */}
        <aside className="w-full lg:w-[250px] shrink-0 bg-white border border-slate-200 rounded-xl p-3 space-y-1">
          <div className="px-3 py-2 mb-1 border-b border-slate-100">
            <div className="font-display text-sm font-bold text-[#0B1F3A]">
              Console Direction
            </div>
            <div className="text-xs text-slate-500">Exploitation &amp; Finances</div>
          </div>

          <nav aria-label="Sections du tableau de bord" className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-1">
            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#0B1F3A] text-white font-semibold'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B1F3A]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="pt-3 mt-3 border-t border-slate-100 px-2">
            <button
              type="button"
              onClick={onResetDemoData}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-[#0B1F3A] hover:bg-slate-50 rounded-lg border border-slate-200 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Réinitialiser la démo
            </button>
          </div>
        </aside>

        {/* Main Content Canvas */}
        <div className="flex-1 min-w-0 w-full space-y-6">
          {/* Top bar of dashboard */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <p className="text-xs text-slate-500">
                Direction Générale / {SIDEBAR_ITEMS.find((i) => i.id === section)?.label}
              </p>
              <h1 className="font-display text-2xl font-bold text-[#0B1F3A] tracking-tight">
                {SIDEBAR_ITEMS.find((i) => i.id === section)?.label}
              </h1>
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
              {(['CDF', 'USD'] as Currency[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => onCurrencyChange(c)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                    currency === c ? 'bg-[#0B1F3A] text-white' : 'text-slate-600 hover:text-[#0B1F3A]'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* 1. OVERVIEW */}
          {section === 'overview' && (
            <div className="space-y-6">
              {/* KPI Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs font-medium text-slate-500">Recettes billetterie (actives)</div>
                  <div className="font-mono text-2xl font-bold text-[#0B1F3A] tabular-nums mt-1">
                    {formatMoney(kpis.totalRevenueCdf, currency)}
                  </div>
                  <div className="text-xs text-emerald-700 mt-1 tabular-nums">
                    {kpis.confirmedBookingsCount} réservations · {kpis.ticketsSoldCount} sièges vendus
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs font-medium text-slate-500">Dépenses d’exploitation</div>
                  <div className="font-mono text-2xl font-bold text-[#0B1F3A] tabular-nums mt-1">
                    {formatMoney(kpis.totalExpensesCdf, currency)}
                  </div>
                  <div className="text-xs text-slate-500 mt-1 tabular-nums">
                    {state.expenses.length} écritures enregistrées
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs font-medium text-slate-500">Résultat net estimé</div>
                  <div
                    className={`font-mono text-2xl font-bold tabular-nums mt-1 ${
                      kpis.netProfitCdf >= 0 ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {formatMoney(kpis.netProfitCdf, currency)}
                  </div>
                  <div className="text-xs text-slate-600 mt-1 tabular-nums">
                    Marge nette : {kpis.marginPercent.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs font-medium text-slate-500">Taux d’occupation flotte</div>
                  <div className="font-mono text-2xl font-bold text-[#0B1F3A] tabular-nums mt-1">
                    {kpis.occupancyRatePercent.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %
                  </div>
                  <div className="text-xs text-slate-500 mt-1 tabular-nums">
                    Panier siège moyen : {formatMoney(kpis.avgTicketPriceCdf, currency)}
                  </div>
                </div>
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                <div className="xl:col-span-8 bg-white border border-slate-200 rounded-xl p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h2 className="font-display text-base font-bold text-[#0B1F3A]">
                        Évolution Recettes vs Dépenses (en millions FC)
                      </h2>
                      <p className="text-xs text-slate-500">Projection opérationnelle sur 6 mois</p>
                    </div>
                  </div>
                  <div className="h-[280px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={MONTHLY_FINANCE_SERIES} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                        <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
                        <Tooltip
                          formatter={(val) => [`${val ?? 0} M FC`, '']}
                          contentStyle={{
                            borderRadius: '8px',
                            border: '1px solid #CBD5E1',
                            fontSize: '12px',
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Bar dataKey="recettes" name="Recettes" fill="#0B1F3A" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="dépenses" name="Dépenses" fill="#D97706" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="xl:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                  <div>
                    <h2 className="font-display text-base font-bold text-[#0B1F3A]">
                      Performance par axe (M FC)
                    </h2>
                    <p className="text-xs text-slate-500">Revenus cumulés &amp; remplissage</p>
                  </div>
                  <div className="space-y-3.5">
                    {ROUTE_PERFORMANCE_SERIES.map((item) => (
                      <div key={item.axis} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#0B1F3A]">{item.axis}</span>
                          <span className="font-mono tabular-nums text-slate-600">
                            {item.revenu} M FC · {item.occupation} %
                          </span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#0B1F3A] rounded-full"
                            style={{ width: `${item.occupation}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="pt-4 border-t border-slate-100 space-y-2">
                    <div className="text-xs font-semibold text-slate-600">Encaissements par canal (démo)</div>
                    {paymentBreakdown.map((item) => (
                      <div key={item.name} className="flex items-center justify-between text-xs">
                        <span className="text-slate-600">{item.name}</span>
                        <span className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
                          {formatMoney(item.totalCdf, currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. BOOKINGS */}
          {section === 'bookings' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-white border border-slate-200 rounded-xl p-4">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={bookingFilter}
                    onChange={(e) => setBookingFilter(e.target.value)}
                    placeholder="Rechercher référence, client, trajet..."
                    className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#D97706]"
                  />
                </div>
                <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
                  {[
                    { id: 'all', label: 'Tous' },
                    { id: 'confirmed', label: 'Confirmés' },
                    { id: 'boarded', label: 'Embarqués' },
                    { id: 'cancelled', label: 'Annulés' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setBookingStatusFilter(f.id)}
                      className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                        bookingStatusFilter === f.id
                          ? 'bg-white text-[#0B1F3A] shadow-sm font-semibold'
                          : 'text-slate-600'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[820px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-4">Réf.</th>
                      <th className="py-3 px-4">Client</th>
                      <th className="py-3 px-4">Trajet</th>
                      <th className="py-3 px-4">Départ</th>
                      <th className="py-3 px-4">Sièges</th>
                      <th className="py-3 px-4">Paiement</th>
                      <th className="py-3 px-4 text-right">Montant</th>
                      <th className="py-3 px-4">Statut</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {filteredBookings.map((bk) => {
                      const st = BOOKING_STATUS_TEXT[bk.status] ?? { label: bk.status, cls: '' };
                      return (
                        <tr key={bk.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4 font-mono text-xs font-semibold text-[#0B1F3A]">
                            {bk.reference}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-medium text-[#0B1F3A]">{bk.contactName}</div>
                            <div className="text-xs text-slate-500 font-mono">{bk.contactPhone}</div>
                          </td>
                          <td className="py-3 px-4 text-slate-700">{bk.routeLabel}</td>
                          <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums">
                            {formatFrenchDate(bk.date)} · {bk.departureTime}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-700">
                            {bk.seats.join(', ')}
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-600">
                            {PAYMENT_METHOD_LABELS[bk.paymentMethod]}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-semibold text-[#0B1F3A] tabular-nums">
                            {formatMoney(bk.totalCdf, currency)}
                          </td>
                          <td className={`py-3 px-4 text-xs ${st.cls}`}>{st.label}</td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2.5">
                              <button
                                type="button"
                                aria-label={`Télécharger le PDF du billet ${bk.reference}`}
                                onClick={() => downloadBookingPdf(bk, currency)}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B1F3A] hover:underline cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" />
                                PDF
                              </button>
                              {bk.status !== 'cancelled' && (
                                <button
                                  type="button"
                                  onClick={() => setWaBooking(bk)}
                                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] hover:underline cursor-pointer"
                                >
                                  <MessageCircle className="w-3.5 h-3.5" />
                                  {(state.whatsappLogs ?? []).some((l) => l.bookingId === bk.id)
                                    ? 'Envoyé'
                                    : 'WhatsApp'}
                                </button>
                              )}
                              {bk.status === 'confirmed' || bk.status === 'rescheduled' ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => onUpdateBookingStatus(bk.id, 'boarded')}
                                    className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                                  >
                                    Embarquer
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onUpdateBookingStatus(bk.id, 'cancelled')}
                                    className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
                                  >
                                    Annuler
                                  </button>
                                </>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 3. TRIPS */}
          {section === 'trips' && (
            <div className="space-y-6">
              <form onSubmit={handleSubmitTrip} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                <h2 className="font-display text-base font-bold text-[#0B1F3A]">
                  Programmer un nouveau départ
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label htmlFor="new-trip-route" className="block text-xs font-semibold text-slate-600 mb-1">
                      Itinéraire
                    </label>
                    <select
                      id="new-trip-route"
                      value={tripRouteId}
                      onChange={(e) => setTripRouteId(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                      {state.routes.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.origin} → {r.destination}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="new-trip-bus" className="block text-xs font-semibold text-slate-600 mb-1">
                      Autocar
                    </label>
                    <select
                      id="new-trip-bus"
                      value={tripBusId}
                      onChange={(e) => setTripBusId(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                      {state.buses.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.code} · {b.model}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="new-trip-date" className="block text-xs font-semibold text-slate-600 mb-1">
                      Date
                    </label>
                    <input
                      id="new-trip-date"
                      type="date"
                      value={tripDate}
                      onChange={(e) => setTripDate(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="new-trip-class" className="block text-xs font-semibold text-slate-600 mb-1">
                      Classe
                    </label>
                    <select
                      id="new-trip-class"
                      value={tripClass}
                      onChange={(e) => setTripClass(e.target.value as TripClass)}
                      className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                      <option value="Standard">Standard</option>
                      <option value="Confort+">Confort+ (+10 %)</option>
                      <option value="VIP">VIP (+25 %)</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="new-trip-dep" className="block text-xs font-semibold text-slate-600 mb-1">
                      Heure départ
                    </label>
                    <input
                      id="new-trip-dep"
                      type="time"
                      value={tripDepTime}
                      onChange={(e) => setTripDepTime(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="new-trip-arr" className="block text-xs font-semibold text-slate-600 mb-1">
                      Arrivée estimée
                    </label>
                    <input
                      id="new-trip-arr"
                      type="time"
                      value={tripArrTime}
                      onChange={(e) => setTripArrTime(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="new-trip-driver" className="block text-xs font-semibold text-slate-600 mb-1">
                      Chauffeur principal
                    </label>
                    <input
                      id="new-trip-driver"
                      type="text"
                      value={tripDriver}
                      onChange={(e) => setTripDriver(e.target.value)}
                      placeholder="Ex. Patrick Kazadi"
                      className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="submit"
                      className="w-full h-9 px-4 bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-semibold rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      Ajouter le départ
                    </button>
                  </div>
                </div>
                {tripFeedback && (
                  <p className="text-xs font-medium text-emerald-700">{tripFeedback}</p>
                )}
              </form>

              <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[760px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-4">Trajet</th>
                      <th className="py-3 px-4">Date &amp; Horaire</th>
                      <th className="py-3 px-4">Bus</th>
                      <th className="py-3 px-4">Chauffeur</th>
                      <th className="py-3 px-4">Classe</th>
                      <th className="py-3 px-4 text-right">Occupation</th>
                      <th className="py-3 px-4 text-right">Tarif</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {state.trips.map((trip) => {
                      const route = routeMap.get(trip.routeId);
                      const bus = busMap.get(trip.busId);
                      const cap = bus?.capacity ?? 48;
                      return (
                        <tr key={trip.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4 font-semibold text-[#0B1F3A]">
                            {route ? `${route.origin} → ${route.destination}` : trip.routeId}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-600">
                            {formatFrenchDate(trip.date)} · {trip.departureTime} → {trip.arrivalTime}
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-700">
                            {bus?.code ?? trip.busId}
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-700">{trip.driverName}</td>
                          <td className="py-3 px-4 text-xs text-slate-700">{trip.tripClass}</td>
                          <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                            {trip.occupiedSeats.length} / {cap}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-semibold text-[#0B1F3A] tabular-nums">
                            {formatMoney(trip.priceCdf, currency)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 4. ROUTES */}
          {section === 'routes' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[700px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Itinéraire</th>
                    <th className="py-3 px-4">Corridor</th>
                    <th className="py-3 px-4 text-right">Distance</th>
                    <th className="py-3 px-4 text-right">Durée</th>
                    <th className="py-3 px-4 text-right">Tarif Standard</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {state.routes.map((route) => {
                    const isEditing = editingRouteId === route.id;
                    return (
                      <tr key={route.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-semibold text-[#0B1F3A]">
                          {route.origin} → {route.destination}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">{route.corridor}</td>
                        <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                          {route.distanceKm} km
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                          {route.durationLabel}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                          {isEditing ? (
                            <input
                              type="number"
                              value={editingPrice}
                              onChange={(e) => setEditingPrice(e.target.value)}
                              className="w-28 h-8 px-2 text-right rounded border border-[#D97706] text-xs"
                            />
                          ) : (
                            formatMoney(route.priceCdf, currency)
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {isEditing ? (
                            <div className="inline-flex gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  const val = Number(editingPrice);
                                  if (Number.isFinite(val) && val > 0) {
                                    onUpdateRoutePrice(route.id, Math.round(val));
                                  }
                                  setEditingRouteId(null);
                                }}
                                className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                              >
                                Enregistrer
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingRouteId(null)}
                                className="text-xs text-slate-500 cursor-pointer"
                              >
                                Annuler
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingRouteId(route.id);
                                setEditingPrice(String(route.priceCdf));
                              }}
                              className="text-xs font-semibold text-[#B45309] hover:text-[#0B1F3A] cursor-pointer"
                            >
                              Ajuster le tarif (FC)
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* 5. FLEET */}
          {section === 'fleet' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {state.buses.map((bus) => {
                const st = BUS_STATUS_LABELS[bus.status];
                return (
                  <article
                    key={bus.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-xs text-slate-500 font-mono">
                          {bus.code} · {bus.plate} · {bus.year}
                        </div>
                        <h2 className="font-display text-lg font-bold text-[#0B1F3A] mt-0.5">
                          {bus.model}
                        </h2>
                        <div className="text-xs text-slate-600 mt-1">
                          Classe {bus.tripClass} · {bus.capacity} places · {bus.mileageKm.toLocaleString('fr-FR')} km
                        </div>
                      </div>
                      <span className={`text-xs ${st.cls}`}>{st.label}</span>
                    </div>

                    <div className="text-xs text-slate-600 pt-3 border-t border-slate-100 space-y-1">
                      <div>
                        <span className="font-semibold text-slate-700">Localisation :</span> {bus.gpsLabel}
                      </div>
                      <div>
                        <span className="font-semibold text-slate-700">Équipements :</span>{' '}
                        {bus.amenities.join(' · ')}
                      </div>
                      <div>
                        <span className="font-semibold text-slate-700">Dernière révision :</span>{' '}
                        {formatFrenchDate(bus.lastMaintenance)}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2">
                      {(['available', 'en_route', 'maintenance'] as BusStatus[]).map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => onUpdateBusStatus(bus.id, status)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                            bus.status === status
                              ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                              : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                          }`}
                        >
                          {BUS_STATUS_LABELS[status].label}
                        </button>
                      ))}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* 6. EXPENSES */}
          {section === 'expenses' && (
            <div className="space-y-6">
              <form
                onSubmit={handleSubmitExpense}
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
              >
                <div>
                  <h2 className="font-display text-base font-bold text-[#0B1F3A]">
                    Enregistrer une dépense d’exploitation
                  </h2>
                  <p className="text-xs text-slate-500">
                    Impacte immédiatement le résultat net dans l’Aperçu financier.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
                  <div>
                    <label htmlFor="exp-cat" className="block text-xs font-semibold text-slate-600 mb-1">
                      Catégorie
                    </label>
                    <select
                      id="exp-cat"
                      value={expCategory}
                      onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)}
                      className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                      {EXPENSE_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="lg:col-span-2">
                    <label htmlFor="exp-desc" className="block text-xs font-semibold text-slate-600 mb-1">
                      Libellé / Description
                    </label>
                    <input
                      id="exp-desc"
                      type="text"
                      value={expDesc}
                      onChange={(e) => setExpDesc(e.target.value)}
                      placeholder="Ex. Plein carburant 120L Lubumbashi"
                      className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="exp-amount" className="block text-xs font-semibold text-slate-600 mb-1">
                      Montant (FC)
                    </label>
                    <input
                      id="exp-amount"
                      type="number"
                      min={1}
                      value={expAmount}
                      onChange={(e) => setExpAmount(e.target.value)}
                      placeholder="75000"
                      className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <button
                      type="submit"
                      className="w-full h-9 px-4 bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-semibold rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      Enregistrer
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3 text-xs">
                  <div className="flex items-center gap-2">
                    <label htmlFor="exp-agency" className="text-slate-600 font-medium">
                      Agence :
                    </label>
                    <select
                      id="exp-agency"
                      value={expAgency}
                      onChange={(e) => setExpAgency(e.target.value)}
                      className="h-8 px-2 rounded border border-slate-300 bg-white"
                    >
                      <option>Lubumbashi</option>
                      <option>Kolwezi</option>
                      <option>Likasi</option>
                      <option>Kinshasa</option>
                    </select>
                  </div>
                  <div className="flex items-center gap-2">
                    <label htmlFor="exp-bus" className="text-slate-600 font-medium">
                      Bus concerné :
                    </label>
                    <select
                      id="exp-bus"
                      value={expBusCode}
                      onChange={(e) => setExpBusCode(e.target.value)}
                      className="h-8 px-2 rounded border border-slate-300 bg-white"
                    >
                      <option value="">Général / Terminal</option>
                      {state.buses.map((b) => (
                        <option key={b.id} value={b.code}>
                          {b.code}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {expError && (
                  <p role="alert" className="text-xs font-medium text-red-700">
                    {expError}
                  </p>
                )}
              </form>

              <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Catégorie</th>
                      <th className="py-3 px-4">Description</th>
                      <th className="py-3 px-4">Agence / Bus</th>
                      <th className="py-3 px-4 text-right">Montant</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {state.expenses.map((exp) => (
                      <tr key={exp.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-600">
                          {formatFrenchDate(exp.date)}
                        </td>
                        <td className="py-3 px-4 text-xs font-semibold text-[#0B1F3A]">
                          {exp.category}
                        </td>
                        <td className="py-3 px-4 text-slate-700">{exp.description}</td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {exp.agency} {exp.busCode ? `· ${exp.busCode}` : ''}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-red-700 tabular-nums">
                          -{formatMoney(exp.amountCdf, currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 7. CLIENTS */}
          {section === 'clients' && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={clientFilter}
                    onChange={(e) => setClientFilter(e.target.value)}
                    placeholder="Rechercher un client, une ville ou Corporate..."
                    className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[760px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-4">Client / Entreprise</th>
                      <th className="py-3 px-4">Contact</th>
                      <th className="py-3 px-4">Ville</th>
                      <th className="py-3 px-4">Segment</th>
                      <th className="py-3 px-4 text-right">Voyages</th>
                      <th className="py-3 px-4 text-right">Volume cumulé</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {filteredClients.map((client) => (
                      <tr key={client.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-semibold text-[#0B1F3A]">
                          {client.fullName}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          <div>{client.email}</div>
                          <div className="font-mono">{client.phone}</div>
                        </td>
                        <td className="py-3 px-4 text-slate-700">{client.city}</td>
                        <td className="py-3 px-4 text-xs font-semibold text-[#0B1F3A]">
                          {client.segment}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          {client.totalTrips}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-[#0B1F3A] tabular-nums">
                          {formatMoney(client.totalSpentCdf, currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {waBooking && (
        <WhatsAppNotificationPanel
          booking={waBooking}
          currency={currency}
          alreadySentAt={(state.whatsappLogs ?? []).find((l) => l.bookingId === waBooking.id)?.sentAt}
          onSent={onWhatsAppSent}
          onClose={() => setWaBooking(null)}
          isModal
        />
      )}
    </div>
  );
}
