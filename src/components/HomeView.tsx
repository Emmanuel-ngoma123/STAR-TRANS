import { useState } from 'react';
import { ArrowLeftRight, ArrowRight, Check, Clock, Package, ShieldCheck, Smartphone } from 'lucide-react';
import type { AppView, BookingSearchCriteria, Currency, RouteItem } from '../types';
import { ASSETS, BOARDING_DEPARTURE_SCHEDULE, DRC_CITIES } from '../data/seed';
import { formatMoney } from '../utils/finance';

interface HomeViewProps {
  routes: RouteItem[];
  currency: Currency;
  onCurrencyChange: (c: Currency) => void;
  searchCriteria: BookingSearchCriteria;
  onSearch: (criteria: BookingSearchCriteria) => void;
  onNavigate: (view: AppView) => void;
}

export function HomeView({
  routes,
  currency,
  onCurrencyChange,
  searchCriteria,
  onSearch,
  onNavigate,
}: HomeViewProps) {
  const [localCriteria, setLocalCriteria] = useState<BookingSearchCriteria>(searchCriteria);
  const [corridorFilter, setCorridorFilter] = useState<'all' | 'Grand-Katanga' | 'Ouest & National'>('all');
  const [formError, setFormError] = useState<string | null>(null);

  const handleSwap = () => {
    setLocalCriteria((prev) => ({
      ...prev,
      origin: prev.destination,
      destination: prev.origin,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!localCriteria.origin || !localCriteria.destination) {
      setFormError('Veuillez sélectionner une ville de départ et une destination.');
      return;
    }
    if (localCriteria.origin === localCriteria.destination) {
      setFormError('La ville de départ et la destination doivent être différentes.');
      return;
    }
    if (localCriteria.tripType === 'round_trip' && localCriteria.returnDate < localCriteria.date) {
      setFormError('La date de retour doit être identique ou postérieure à la date aller.');
      return;
    }
    setFormError(null);
    onSearch(localCriteria);
  };

  const filteredRoutes = routes.filter(
    (r) => r.active && (corridorFilter === 'all' || r.corridor === corridorFilter)
  );

  const handleQuickRoute = (route: RouteItem) => {
    const next: BookingSearchCriteria = {
      ...localCriteria,
      origin: route.origin,
      destination: route.destination,
    };
    setLocalCriteria(next);
    onSearch(next);
  };

  return (
    <div id="accueil" className="space-y-16 sm:space-y-20">
      {/* Hero Section */}
      <section className="relative bg-[#0B1F3A] text-white overflow-hidden">
        <img
          src={ASSETS.heroCoach}
          alt="Autocar moderne STAR TRANS circulant sur la route au coucher du soleil"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-[center_58%] opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#061326]/92 via-[#0B1F3A]/68 to-[#0B1F3A]/20" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#061326]/85 via-transparent to-transparent" />

        <div className="relative max-w-[1280px] mx-auto px-4 sm:px-6 pt-12 pb-14 lg:pt-16 lg:pb-16">
          <div className="max-w-3xl space-y-4">
            <p className="text-xs sm:text-sm font-medium text-amber-300 tracking-wide">
              Grand-Katanga · Kinshasa · Matadi · Réseau interurbain RDC
            </p>
            <h1 className="font-display text-3xl sm:text-5xl lg:text-[54px] font-bold leading-[1.08] tracking-tight text-white">
              Réservez votre siège en ligne, voyagez à l’heure entre les villes de RDC.
            </h1>
            <p className="text-base sm:text-lg text-slate-200 max-w-2xl leading-relaxed">
              Billets aller simple ou aller-retour avec choix du siège, paiement Mobile Money à frais réduits, e-billet QR hors-ligne et reprogrammation autonome sans appeler le call-center.
            </p>
          </div>

          {/* Search Console */}
          <form
            onSubmit={handleSubmit}
            className="mt-8 sm:mt-10 bg-white text-[#0F172A] rounded-xl p-4 sm:p-6 shadow-xl shadow-black/20 border border-slate-200"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-200">
              <div
                role="group"
                aria-label="Type de trajet"
                className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
              >
                <button
                  type="button"
                  onClick={() => setLocalCriteria((prev) => ({ ...prev, tripType: 'one_way' }))}
                  className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    localCriteria.tripType === 'one_way'
                      ? 'bg-white text-[#0B1F3A] shadow-sm font-semibold'
                      : 'text-slate-600 hover:text-[#0B1F3A]'
                  }`}
                >
                  Aller simple
                </button>
                <button
                  type="button"
                  onClick={() => setLocalCriteria((prev) => ({ ...prev, tripType: 'round_trip' }))}
                  className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    localCriteria.tripType === 'round_trip'
                      ? 'bg-white text-[#0B1F3A] shadow-sm font-semibold'
                      : 'text-slate-600 hover:text-[#0B1F3A]'
                  }`}
                >
                  Aller-retour (-5 %)
                </button>
              </div>

              <div
                role="group"
                aria-label="Devise d'affichage"
                className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
              >
                {(['CDF', 'USD'] as Currency[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => onCurrencyChange(c)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      currency === c
                        ? 'bg-[#0B1F3A] text-white'
                        : 'text-slate-600 hover:text-[#0B1F3A]'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div
              className={`grid grid-cols-1 gap-3 sm:gap-4 items-end ${
                localCriteria.tripType === 'round_trip'
                  ? 'md:grid-cols-[minmax(0,1.15fr)_40px_minmax(0,1.15fr)_minmax(0,1fr)_minmax(0,1fr)_136px]'
                  : 'md:grid-cols-[minmax(0,1.25fr)_40px_minmax(0,1.25fr)_minmax(0,1fr)_76px_136px]'
              }`}
            >
              <div>
                <label htmlFor="search-origin" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Ville de départ
                </label>
                <select
                  id="search-origin"
                  value={localCriteria.origin}
                  onChange={(e) => setLocalCriteria((prev) => ({ ...prev, origin: e.target.value }))}
                  className="w-full h-11 px-3 rounded-lg border border-slate-300 bg-white text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#D97706] focus:border-[#D97706]"
                >
                  {DRC_CITIES.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </div>

              <div className="hidden md:flex justify-center pb-0.5">
                <button
                  type="button"
                  onClick={handleSwap}
                  aria-label="Inverser le départ et la destination"
                  className="w-10 h-10 rounded-lg border border-slate-200 hover:border-slate-400 hover:bg-slate-50 flex items-center justify-center text-[#0B1F3A] transition-colors cursor-pointer shrink-0"
                >
                  <ArrowLeftRight className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label htmlFor="search-destination" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Destination
                </label>
                <select
                  id="search-destination"
                  value={localCriteria.destination}
                  onChange={(e) =>
                    setLocalCriteria((prev) => ({ ...prev, destination: e.target.value }))
                  }
                  className="w-full h-11 px-3 rounded-lg border border-slate-300 bg-white text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#D97706] focus:border-[#D97706]"
                >
                  {DRC_CITIES.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="search-date" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Date aller
                </label>
                <input
                  id="search-date"
                  type="date"
                  value={localCriteria.date}
                  onChange={(e) => setLocalCriteria((prev) => ({ ...prev, date: e.target.value }))}
                  className="w-full h-11 px-3 rounded-lg border border-slate-300 bg-white text-sm tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#D97706]"
                />
              </div>

              {localCriteria.tripType === 'round_trip' ? (
                <div>
                  <label htmlFor="search-return" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Date retour
                  </label>
                  <input
                    id="search-return"
                    type="date"
                    value={localCriteria.returnDate}
                    onChange={(e) =>
                      setLocalCriteria((prev) => ({ ...prev, returnDate: e.target.value }))
                    }
                    className="w-full h-11 px-3 rounded-lg border border-slate-300 bg-white text-sm tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#D97706]"
                  />
                </div>
              ) : (
                <div>
                  <label htmlFor="search-pax" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Places
                  </label>
                  <select
                    id="search-pax"
                    value={localCriteria.passengersCount}
                    onChange={(e) =>
                      setLocalCriteria((prev) => ({
                        ...prev,
                        passengersCount: Number(e.target.value),
                      }))
                    }
                    className="w-full h-11 px-2 rounded-lg border border-slate-300 bg-white text-sm tabular-nums text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#D97706]"
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <button
                  type="submit"
                  className="w-full h-11 px-4 bg-[#D97706] hover:bg-[#B45309] text-white font-semibold text-sm rounded-lg inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1F3A]"
                >
                  <Check className="w-4 h-4 shrink-0" />
                  <span>Confirmer</span>
                </button>
              </div>
            </div>

            {/* Boarding & Departure Schedule Strip */}
            <div className="mt-4 pt-4 border-t border-slate-200 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <Clock className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                  <span>Embarquement &amp; Heure de départ</span>
                </div>
                {localCriteria.preferredDepartureTime ? (
                  <button
                    type="button"
                    onClick={() =>
                      setLocalCriteria((prev) => ({ ...prev, preferredDepartureTime: undefined }))
                    }
                    className="text-xs font-medium text-slate-500 hover:text-[#0B1F3A] cursor-pointer"
                  >
                    Afficher tous les horaires
                  </button>
                ) : (
                  <span className="text-xs text-slate-500">
                    Présentez-vous 30 min avant le départ
                  </span>
                )}
              </div>

              <div
                role="group"
                aria-label="Choisir une heure d'embarquement et de départ"
                className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2"
              >
                {BOARDING_DEPARTURE_SCHEDULE.map((slot) => {
                  const selected = localCriteria.preferredDepartureTime === slot.departure;
                  return (
                    <button
                      key={slot.departure}
                      type="button"
                      onClick={() =>
                        setLocalCriteria((prev) => ({
                          ...prev,
                          preferredDepartureTime: selected ? undefined : slot.departure,
                        }))
                      }
                      aria-pressed={selected}
                      className={`px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#0B1F3A] border-[#0B1F3A] text-white'
                          : 'bg-slate-50 border-slate-200 text-[#0F172A] hover:border-[#D97706] hover:bg-amber-50/40'
                      }`}
                    >
                      <div
                        className={`text-[11px] font-medium tabular-nums ${
                          selected ? 'text-amber-300' : 'text-slate-500'
                        }`}
                      >
                        Emb. {slot.boarding}
                      </div>
                      <div className="font-mono text-sm font-bold tabular-nums">
                        Dép. {slot.departureLabel}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {localCriteria.tripType === 'round_trip' && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <label htmlFor="search-pax-rt" className="font-semibold">
                    Passagers :
                  </label>
                  <select
                    id="search-pax-rt"
                    value={localCriteria.passengersCount}
                    onChange={(e) =>
                      setLocalCriteria((prev) => ({
                        ...prev,
                        passengersCount: Number(e.target.value),
                      }))
                    }
                    className="h-8 px-2 rounded border border-slate-300 bg-white text-xs tabular-nums"
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>
                        {n} {n > 1 ? 'passagers' : 'passager'}
                      </option>
                    ))}
                  </select>
                </div>
                <span className="text-xs text-emerald-700 font-medium">
                  Remise automatique de 5 % appliquée sur le billet aller-retour
                </span>
              </div>
            )}

            {formError && (
              <p role="alert" className="mt-3 text-xs font-medium text-red-700">
                {formError}
              </p>
            )}
          </form>
        </div>
      </section>

      {/* Proof Strip (4-column full-width below hero split) */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 -mt-8 sm:-mt-12">
        <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 bg-white rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200 overflow-hidden">
          <div className="p-5 sm:p-6">
            <div className="font-mono text-2xl sm:text-3xl font-semibold text-[#0B1F3A] tabular-nums">
              50 kg
            </div>
            <div className="mt-1 text-sm font-medium text-slate-800">Bagages inclus</div>
            <div className="mt-0.5 text-xs text-slate-500">Franchise garantie par siège</div>
          </div>
          <div className="p-5 sm:p-6">
            <div className="font-mono text-2xl sm:text-3xl font-semibold text-[#0B1F3A] tabular-nums">
              1,5 %
            </div>
            <div className="mt-1 text-sm font-medium text-slate-800">Frais Mobile Money</div>
            <div className="mt-0.5 text-xs text-slate-500">Contre 2 à 2,5 % ailleurs</div>
          </div>
          <div className="p-5 sm:p-6">
            <div className="font-mono text-2xl sm:text-3xl font-semibold text-[#0B1F3A] tabular-nums">
              7 jours
            </div>
            <div className="mt-1 text-sm font-medium text-slate-800">Report en ligne</div>
            <div className="mt-0.5 text-xs text-slate-500">Autonome via code ST-XXXX</div>
          </div>
          <div className="p-5 sm:p-6">
            <div className="font-mono text-2xl sm:text-3xl font-semibold text-[#0B1F3A] tabular-nums">
              24h/7j
            </div>
            <div className="mt-1 text-sm font-medium text-slate-800">Suivi QR &amp; Fret LTR</div>
            <div className="mt-0.5 text-xs text-slate-500">Billetterie et colis traçables</div>
          </div>
        </div>
      </section>

      {/* Network & Fares */}
      <section id="itineraires" className="max-w-[1280px] mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight">
              Axes desservis &amp; tarifs de référence
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Tarifs Standards affichés en {currency}. Classes Confort+ (+10 %) et VIP (+25 %) disponibles au choix du départ.
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
            {(['all', 'Grand-Katanga', 'Ouest & National'] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setCorridorFilter(filter)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  corridorFilter === filter
                    ? 'bg-white text-[#0B1F3A] shadow-sm font-semibold'
                    : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                {filter === 'all' ? 'Tous les axes' : filter}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3.5 px-5">Trajet</th>
                <th className="py-3.5 px-4">Corridor</th>
                <th className="py-3.5 px-4 text-right">Distance</th>
                <th className="py-3.5 px-4 text-right">Durée</th>
                <th className="py-3.5 px-4 text-right">Départs / jour</th>
                <th className="py-3.5 px-4 text-right">À partir de</th>
                <th className="py-3.5 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filteredRoutes.map((route) => (
                <tr key={route.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-5 font-semibold text-[#0B1F3A]">
                    {route.origin} <span className="text-slate-400 mx-1">→</span> {route.destination}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600">{route.corridor}</td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-600">
                    {route.distanceKm} km
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-600">
                    {route.durationLabel}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-600">
                    {route.dailyDepartures}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums text-[#0B1F3A]">
                    {formatMoney(route.priceCdf, currency)}
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <button
                      type="button"
                      onClick={() => handleQuickRoute(route)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B45309] hover:text-[#0B1F3A] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Choisir ce départ
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Daily Boarding & Departure Timetable */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-[#0B1F3A]">
                Horaires quotidiens : Embarquement &amp; Départ
              </h3>
              <p className="text-xs text-slate-600">
                7 créneaux réguliers de 05h00 à 16h00 — embarquement ouvert 30 minutes avant chaque départ.
              </p>
            </div>
            <span className="text-xs font-medium text-slate-500">
              Axe Lubumbashi ↔ Kolwezi &amp; réseau Katanga
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[440px]">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-5">Embarquement</th>
                  <th className="py-3 px-5">Départ</th>
                  <th className="py-3 px-5">Statut créneau</th>
                  <th className="py-3 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {BOARDING_DEPARTURE_SCHEDULE.map((slot, index) => (
                  <tr key={slot.departure} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-5 font-mono font-medium tabular-nums text-slate-700">
                      {slot.boarding}
                    </td>
                    <td className="py-3 px-5 font-mono font-bold tabular-nums text-[#0B1F3A]">
                      {slot.departureLabel}
                    </td>
                    <td className="py-3 px-5 text-xs text-slate-600">
                      {index === 0 ? 'Premier départ matinal' : index === BOARDING_DEPARTURE_SCHEDULE.length - 1 ? 'Dernier départ du jour' : 'Départ régulier'}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          const next: BookingSearchCriteria = {
                            ...localCriteria,
                            preferredDepartureTime: slot.departure,
                          };
                          setLocalCriteria(next);
                          onSearch(next);
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B45309] hover:text-[#0B1F3A] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Choisir {slot.departureLabel}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Services Asymmetric Editorial Bento */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 space-y-6">
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight">
            Confort de bord, terminaux modernes et fret traçable
          </h2>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl">
            Une expérience conçue pour les réalités routières congolaises : ponctualité, sécurité GPS, connectivité et transparence de bout en bout.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <article className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <div className="aspect-[16/10] bg-slate-100 overflow-hidden">
              <img
                src={ASSETS.interiorComfort}
                alt="Intérieur climatisé d'un autocar STAR TRANS en configuration 2x2"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-500">01 · Cabines Standard, Confort+ et VIP</p>
                <h3 className="font-display text-xl font-bold text-[#0B1F3A]">
                  Des autocars récents avec choix exact de votre siège
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Climatisation double zone, sièges inclinables 2×2 avec espace jambes généreux, prises USB, suivi GPS permanent et Wi-Fi Starlink sur la classe Confort+ et VIP.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-700 pt-2 border-t border-slate-100">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-600" /> Climatisation intégrale
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-600" /> 50 kg de bagages
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-600" /> Embarquement QR rapide
                </span>
              </div>
            </div>
          </article>

          <div className="lg:col-span-5 flex flex-col gap-6">
            <article className="bg-white border border-slate-200 rounded-xl overflow-hidden flex-1 flex flex-col">
              <div className="aspect-[16/9] bg-slate-100 overflow-hidden">
                <img
                  src={ASSETS.terminalModern}
                  alt="Terminal moderne STAR TRANS avec quais couverts et autocars alignés"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5 space-y-2">
                <p className="text-xs font-medium text-slate-500">02 · Terminaux &amp; Guichets unifiés</p>
                <h3 className="font-display text-lg font-bold text-[#0B1F3A]">
                  Même inventaire en gare et en ligne
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Un siège vendu au guichet disparaît instantanément du web, éliminant tout risque de surréservation aux heures de pointe.
                </p>
              </div>
            </article>

            <article className="bg-white border border-slate-200 rounded-xl overflow-hidden flex-1 flex flex-col">
              <div className="aspect-[16/9] bg-slate-100 overflow-hidden">
                <img
                  src={ASSETS.freightLogistics}
                  alt="Service de messagerie et colis express scannés en soute d'autocar"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-slate-500">03 · Fret &amp; Messagerie LTR</p>
                  <h3 className="font-display text-lg font-bold text-[#0B1F3A]">
                    Suivi en direct de chaque colis expédié
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Contrôle du poids, déclaration fragile et suivi étape par étape avec le numéro LTR.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('track')}
                  className="self-start inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B1F3A] hover:text-[#B45309] transition-colors cursor-pointer"
                >
                  <Package className="w-3.5 h-3.5" />
                  Suivre un colis (ex. LTR-8042)
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Executive CTA Band for Direction */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <div className="bg-[#0B1F3A] text-white rounded-xl p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-amber-300">Présentation pour la direction de STAR TRANS</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              Audit complet de mulykap-sarl.net &amp; console de pilotage prête à l’emploi
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Consultez l’analyse comparative des fonctionnalités existantes, les axes d’amélioration prioritaires, l’architecture technique et testez le tableau de bord financier en direct.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('proposal')}
              className="px-5 py-2.5 text-sm font-semibold bg-[#D97706] hover:bg-[#B45309] text-white rounded-lg transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              Lire la proposition
            </button>
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="px-5 py-2.5 text-sm font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-lg transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-2"
            >
              <Smartphone className="w-4 h-4" />
              Ouvrir la Direction
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
