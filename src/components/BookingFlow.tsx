import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Luggage,
  Printer,
  Share2,
  Smartphone,
} from 'lucide-react';
import type {
  BookingItem,
  BookingSearchCriteria,
  BusItem,
  Currency,
  PassengerDetail,
  PaymentMethod,
  RouteItem,
  TripItem,
  WhatsAppLogItem,
} from '../types';
import { DRC_CITIES } from '../data/seed';
import {
  FREE_BAGGAGE_KG,
  PAYMENT_METHOD_LABELS,
  addDaysIso,
  calculateFareBreakdown,
  computeBoardingTime,
  formatDepartureFrench,
  formatFrenchDate,
  formatMoney,
  generateBookingReference,
  isValidDrcPhone,
} from '../utils/finance';
import { SeatMap } from './SeatMap';
import { QrCodeSvg } from './QrCodeSvg';
import { WhatsAppNotificationPanel } from './WhatsAppNotificationModal';
import { downloadBookingPdf, shareBookingPdf } from '../utils/pdfExport';

interface BookingFlowProps {
  routes: RouteItem[];
  buses: BusItem[];
  trips: TripItem[];
  existingBookingsCount: number;
  currency: Currency;
  onCurrencyChange: (c: Currency) => void;
  criteria: BookingSearchCriteria;
  onCriteriaChange: (c: BookingSearchCriteria) => void;
  onCompleteBooking: (booking: BookingItem) => void;
  onGoToTrack: (reference: string) => void;
  whatsappLogs: WhatsAppLogItem[];
  onWhatsAppSent: (
    bookingId: string,
    phone: string,
    mode: 'payment' | 'complete',
    sentAt: string
  ) => void;
}

const STEPS = [
  '1. Départ',
  '2. Sièges',
  '3. Passagers',
  '4. Paiement',
];

const PAYMENT_OPTIONS: Array<{
  id: PaymentMethod;
  label: string;
  desc: string;
  feeNote: string;
}> = [
  { id: 'mpesa', label: 'M-Pesa', desc: 'Vodacom RDC · Confirmation instantanée', feeNote: '1,5 %' },
  { id: 'airtel_money', label: 'Airtel Money', desc: 'Paiement mobile sécurisé par code PIN', feeNote: '1,5 %' },
  { id: 'orange_money', label: 'Orange Money', desc: 'Portefeuille Orange RDC en CDF ou USD', feeNote: '1,5 %' },
  { id: 'card', label: 'Carte Visa / Mastercard', desc: 'Cartes locales et internationales (3D Secure)', feeNote: '2,2 %' },
  { id: 'cash_agency', label: 'Réserver et payer en agence', desc: 'Option maintenue 2h avant le départ', feeNote: '0 %' },
];

export function BookingFlow({
  routes,
  buses,
  trips,
  existingBookingsCount,
  currency,
  onCurrencyChange,
  criteria,
  onCriteriaChange,
  onCompleteBooking,
  onGoToTrack,
  whatsappLogs,
  onWhatsAppSent,
}: BookingFlowProps) {
  const [step, setStep] = useState<number>(0);
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  const [selectedReturnTripId, setSelectedReturnTripId] = useState<string | null>(null);
  const [selectedSeats, setSelectedSeats] = useState<number[]>([]);
  const [selectedReturnSeats, setSelectedReturnSeats] = useState<number[]>([]);
  const [passengers, setPassengers] = useState<PassengerDetail[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('mpesa');
  const [paymentPhone, setPaymentPhone] = useState<string>('+24397');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingItem | null>(null);
  const [pdfFeedback, setPdfFeedback] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [step, confirmedBooking]);

  const busMap = useMemo(() => new Map(buses.map((b) => [b.id, b])), [buses]);
  const routeMap = useMemo(() => new Map(routes.map((r) => [r.id, r])), [routes]);

  const outboundTrips = useMemo(() => {
    const matchingRouteIds = new Set(
      routes
        .filter((r) => r.origin === criteria.origin && r.destination === criteria.destination)
        .map((r) => r.id)
    );
    const exact = trips.filter(
      (t) =>
        matchingRouteIds.has(t.routeId) &&
        t.status !== 'cancelled' &&
        t.date === criteria.date
    );
    const list =
      exact.length > 0
        ? exact
        : trips.filter((t) => matchingRouteIds.has(t.routeId) && t.status !== 'cancelled');
    return [...list].sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return a.departureTime.localeCompare(b.departureTime);
    });
  }, [trips, routes, criteria.origin, criteria.destination, criteria.date]);

  const returnTrips = useMemo(() => {
    if (criteria.tripType !== 'round_trip') return [];
    const matchingRouteIds = new Set(
      routes
        .filter((r) => r.origin === criteria.destination && r.destination === criteria.origin)
        .map((r) => r.id)
    );
    return trips.filter((t) => matchingRouteIds.has(t.routeId) && t.status !== 'cancelled');
  }, [trips, routes, criteria.origin, criteria.destination, criteria.tripType]);

  const selectedTrip = outboundTrips.find((t) => t.id === selectedTripId) ?? null;
  const selectedReturnTrip = returnTrips.find((t) => t.id === selectedReturnTripId) ?? null;
  const selectedBus = selectedTrip ? busMap.get(selectedTrip.busId) ?? null : null;
  const selectedReturnBus = selectedReturnTrip ? busMap.get(selectedReturnTrip.busId) ?? null : null;

  const fare = useMemo(() => {
    if (!selectedTrip) {
      return { subtotalCdf: 0, baggageFeeCdf: 0, discountCdf: 0, gatewayFeeCdf: 0, totalCdf: 0 };
    }
    const weights =
      passengers.length > 0
        ? passengers.map((p) => p.baggageKg)
        : Array(criteria.passengersCount).fill(25);
    return calculateFareBreakdown({
      outboundUnitPriceCdf: selectedTrip.priceCdf,
      returnUnitPriceCdf: selectedReturnTrip?.priceCdf,
      passengerCount: criteria.passengersCount,
      baggageWeightsKg: weights,
      paymentMethod,
      tripType: criteria.tripType,
    });
  }, [selectedTrip, selectedReturnTrip, criteria.passengersCount, criteria.tripType, passengers, paymentMethod]);

  const handleToggleSeat = (seat: number, isReturn = false) => {
    if (isReturn) {
      setSelectedReturnSeats((prev) =>
        prev.includes(seat)
          ? prev.filter((s) => s !== seat)
          : prev.length < criteria.passengersCount
          ? [...prev, seat].sort((a, b) => a - b)
          : prev
      );
    } else {
      setSelectedSeats((prev) =>
        prev.includes(seat)
          ? prev.filter((s) => s !== seat)
          : prev.length < criteria.passengersCount
          ? [...prev, seat].sort((a, b) => a - b)
          : prev
      );
    }
  };

  const handleChooseOutbound = (trip: TripItem) => {
    setSelectedTripId(trip.id);
    setSelectedSeats([]);
    setValidationError(null);
    if (criteria.tripType === 'one_way') {
      setStep(1);
    }
  };

  const handleContinueToPassengers = () => {
    if (selectedSeats.length !== criteria.passengersCount) {
      setValidationError(
        `Veuillez sélectionner exactement ${criteria.passengersCount} siège${criteria.passengersCount > 1 ? 's' : ''} pour le trajet aller.`
      );
      return;
    }
    if (criteria.tripType === 'round_trip' && selectedReturnTrip && selectedReturnSeats.length !== criteria.passengersCount) {
      setValidationError(
        `Veuillez sélectionner exactement ${criteria.passengersCount} siège${criteria.passengersCount > 1 ? 's' : ''} pour le trajet retour.`
      );
      return;
    }
    setValidationError(null);
    setPassengers((prev) =>
      selectedSeats.map((seatNum, idx) => ({
        fullName: prev[idx]?.fullName ?? '',
        phone: prev[idx]?.phone ?? '',
        seatNumber: seatNum,
        baggageKg: prev[idx]?.baggageKg ?? 25,
        idNumber: prev[idx]?.idNumber ?? '',
      }))
    );
    setStep(2);
  };

  const handleContinueToPayment = () => {
    for (let i = 0; i < passengers.length; i++) {
      const p = passengers[i];
      if (!p.fullName.trim()) {
        setValidationError(`Veuillez saisir le nom complet du passager ${i + 1}.`);
        return;
      }
      if (!isValidDrcPhone(p.phone)) {
        setValidationError(
          `Numéro de téléphone invalide pour le passager ${i + 1} (ex. +243 97 123 45 67).`
        );
        return;
      }
    }
    setValidationError(null);
    if (!paymentPhone || paymentPhone === '+24397') {
      setPaymentPhone(passengers[0]?.phone ?? '+24397');
    }
    setStep(3);
  };

  const handleConfirmPayment = () => {
    if (!selectedTrip) return;
    if (paymentMethod !== 'cash_agency' && paymentMethod !== 'card' && !isValidDrcPhone(paymentPhone)) {
      setValidationError('Veuillez saisir un numéro Mobile Money RDC valide.');
      return;
    }
    setValidationError(null);

    const route = routeMap.get(selectedTrip.routeId);
    const reference = generateBookingReference(existingBookingsCount);
    const createdAt = '2026-12-28';
    const booking: BookingItem = {
      id: `bk-${Date.now()}`,
      reference,
      tripId: selectedTrip.id,
      returnTripId: selectedReturnTrip?.id,
      routeLabel: route ? `${route.origin} → ${route.destination}` : `${criteria.origin} → ${criteria.destination}`,
      date: selectedTrip.date,
      departureTime: selectedTrip.departureTime,
      returnDate: selectedReturnTrip?.date,
      returnTime: selectedReturnTrip?.departureTime,
      tripType: criteria.tripType,
      tripClass: selectedTrip.tripClass,
      seats: [...selectedSeats],
      returnSeats: selectedReturnSeats.length > 0 ? [...selectedReturnSeats] : undefined,
      passengers: passengers.map((p) => ({ ...p })),
      contactName: passengers[0].fullName.trim(),
      contactPhone: passengers[0].phone.trim(),
      subtotalCdf: fare.subtotalCdf,
      baggageFeeCdf: fare.baggageFeeCdf,
      discountCdf: fare.discountCdf,
      gatewayFeeCdf: fare.gatewayFeeCdf,
      totalCdf: fare.totalCdf,
      currencyPaid: currency,
      paymentMethod,
      status: 'confirmed',
      createdAt,
      validUntil: addDaysIso(selectedTrip.date, 7),
    };

    onCompleteBooking(booking);
    setConfirmedBooking(booking);
  };

  if (confirmedBooking) {
    return (
      <div className="max-w-[820px] mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 flex items-start gap-3 no-print">
          <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
          <div>
            <h1 className="font-display text-xl font-bold text-emerald-950">
              Réservation confirmée — E-billet émis
            </h1>
            <p className="text-sm text-emerald-800 mt-0.5">
              Votre place est verrouillée dans l’inventaire STAR TRANS et enregistrée dans le tableau de bord Direction. Présentez ce code QR à l’embarquement.
            </p>
          </div>
        </div>

        <article className="bg-white border border-slate-200 rounded-xl overflow-hidden print-only-full">
          <div className="bg-[#0B1F3A] text-white px-6 py-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="font-display text-lg font-bold tracking-tight">STAR TRANS</div>
              <p className="text-xs text-slate-300 mt-0.5">
                E-Billet Officiel · Valable jusqu’au {formatFrenchDate(confirmedBooking.validUntil)}
              </p>
            </div>
            <div className="text-right">
              <div className="text-xs text-amber-300">Référence</div>
              <div className="font-mono text-2xl font-semibold tabular-nums">
                {confirmedBooking.reference}
              </div>
            </div>
          </div>

          <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-8 space-y-4">
              <div>
                <div className="text-xs text-slate-500">Itinéraire</div>
                <div className="font-display text-2xl font-bold text-[#0B1F3A]">
                  {confirmedBooking.routeLabel}
                </div>
                <div className="text-sm text-slate-600 mt-0.5">
                  {confirmedBooking.tripType === 'round_trip' ? 'Aller-retour' : 'Aller simple'} · Classe {confirmedBooking.tripClass}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-3 border-t border-slate-200 text-sm">
                <div>
                  <div className="text-xs text-slate-500">Embarquement / Départ</div>
                  <div className="font-semibold text-[#0B1F3A] tabular-nums">
                    {formatFrenchDate(confirmedBooking.date)}
                  </div>
                  <div className="text-xs text-slate-600 font-mono tabular-nums mt-0.5">
                    Emb. {computeBoardingTime(confirmedBooking.departureTime)} · Dép. {formatDepartureFrench(confirmedBooking.departureTime)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Siège(s)</div>
                  <div className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
                    {confirmedBooking.seats.join(', ')}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Total réglé</div>
                  <div className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
                    {formatMoney(confirmedBooking.totalCdf, confirmedBooking.currencyPaid)}
                  </div>
                </div>
              </div>

              {confirmedBooking.returnDate && (
                <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3">
                  Retour : {formatFrenchDate(confirmedBooking.returnDate)} à {confirmedBooking.returnTime} · Siège(s) {confirmedBooking.returnSeats?.join(', ')}
                </div>
              )}

              <div className="pt-3 border-t border-slate-200">
                <div className="text-xs font-semibold text-slate-500 mb-2">Passagers enregistrés</div>
                <div className="space-y-1.5 text-sm">
                  {confirmedBooking.passengers.map((p) => (
                    <div key={p.seatNumber} className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-[#0B1F3A]">{p.fullName}</span>
                      <span className="text-xs text-slate-600 font-mono tabular-nums">
                        Siège {p.seatNumber} · {p.baggageKg} kg · {p.phone}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="md:col-span-4 flex flex-col items-center justify-center text-center gap-2 md:border-l border-slate-200 md:pl-6">
              <QrCodeSvg value={confirmedBooking.reference} size={140} />
              <div className="text-xs text-slate-600">
                {PAYMENT_METHOD_LABELS[confirmedBooking.paymentMethod]}
              </div>
              <div className="text-[11px] text-slate-500">
                Scannable hors-ligne au quai
              </div>
            </div>
          </div>
        </article>

        <div className="flex flex-wrap items-center gap-3 no-print">
          <button
            type="button"
            onClick={() => {
              const filename = downloadBookingPdf(confirmedBooking, confirmedBooking.currencyPaid);
              setPdfFeedback(`PDF téléchargé : ${filename}`);
            }}
            className="px-4 py-2.5 bg-[#D97706] hover:bg-[#B45309] text-white text-sm font-semibold rounded-lg inline-flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Exporter PDF
          </button>
          <button
            type="button"
            onClick={async () => {
              const res = await shareBookingPdf(confirmedBooking, confirmedBooking.currencyPaid);
              if (res === 'shared') setPdfFeedback('Récapitulatif PDF partagé.');
              else if (res === 'copied')
                setPdfFeedback('PDF téléchargé et récapitulatif copié dans le presse-papiers.');
              else setPdfFeedback('PDF téléchargé et prêt à partager.');
            }}
            className="px-4 py-2.5 bg-[#0B1F3A] hover:bg-[#132F55] text-white text-sm font-semibold rounded-lg inline-flex items-center gap-2 cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            Partager
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2.5 bg-white hover:bg-slate-50 text-[#0B1F3A] border border-slate-300 text-sm font-semibold rounded-lg inline-flex items-center gap-2 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Imprimer
          </button>
          <button
            type="button"
            onClick={() => onGoToTrack(confirmedBooking.reference)}
            className="px-4 py-2.5 bg-white hover:bg-slate-50 text-[#0B1F3A] border border-slate-300 text-sm font-semibold rounded-lg cursor-pointer"
          >
            Gérer / Reprogrammer
          </button>
          <button
            type="button"
            onClick={() => {
              setConfirmedBooking(null);
              setPdfFeedback(null);
              setStep(0);
              setSelectedTripId(null);
              setSelectedReturnTripId(null);
              setSelectedSeats([]);
              setSelectedReturnSeats([]);
            }}
            className="px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-[#0B1F3A] cursor-pointer"
          >
            Nouvelle réservation
          </button>
        </div>

        {pdfFeedback && (
          <p role="status" className="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5 no-print">
            {pdfFeedback}
          </p>
        )}

        <div className="no-print pt-2">
          <WhatsAppNotificationPanel
            booking={confirmedBooking}
            currency={confirmedBooking.currencyPaid}
            alreadySentAt={whatsappLogs.find((l) => l.bookingId === confirmedBooking.id)?.sentAt}
            onSent={onWhatsAppSent}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* Header + Currency Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight">
            Réservation en ligne
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            {criteria.origin} → {criteria.destination} · {criteria.tripType === 'round_trip' ? 'Aller-retour' : 'Aller simple'} · {criteria.passengersCount} passager{criteria.passengersCount > 1 ? 's' : ''}
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          {(['CDF', 'USD'] as Currency[]).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => onCurrencyChange(c)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                currency === c ? 'bg-[#0B1F3A] text-white' : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Stepper */}
      <nav aria-label="Étapes de réservation" className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        {STEPS.map((label, idx) => {
          const isCurrent = idx === step;
          const isDone = idx < step;
          return (
            <button
              key={label}
              type="button"
              disabled={idx > step}
              onClick={() => idx < step && setStep(idx)}
              className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                isCurrent
                  ? 'bg-[#0B1F3A] text-white font-semibold'
                  : isDone
                  ? 'text-emerald-800 hover:bg-emerald-50 cursor-pointer'
                  : 'text-slate-400 cursor-not-allowed'
              }`}
            >
              {label}
            </button>
          );
        })}
      </nav>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* Quick Inline Filter on Step 0 */}
          {step === 0 && (
            <>
              <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                <div>
                  <label htmlFor="bk-origin" className="block text-xs font-semibold text-slate-600 mb-1">
                    Départ
                  </label>
                  <select
                    id="bk-origin"
                    value={criteria.origin}
                    onChange={(e) => {
                      onCriteriaChange({ ...criteria, origin: e.target.value, preferredDepartureTime: undefined });
                      setSelectedTripId(null);
                    }}
                    className="w-full h-10 px-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    {DRC_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="bk-dest" className="block text-xs font-semibold text-slate-600 mb-1">
                    Destination
                  </label>
                  <select
                    id="bk-dest"
                    value={criteria.destination}
                    onChange={(e) => {
                      onCriteriaChange({ ...criteria, destination: e.target.value, preferredDepartureTime: undefined });
                      setSelectedTripId(null);
                    }}
                    className="w-full h-10 px-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    {DRC_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="bk-type" className="block text-xs font-semibold text-slate-600 mb-1">
                    Trajet
                  </label>
                  <select
                    id="bk-type"
                    value={criteria.tripType}
                    onChange={(e) =>
                      onCriteriaChange({
                        ...criteria,
                        tripType: e.target.value as 'one_way' | 'round_trip',
                      })
                    }
                    className="w-full h-10 px-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    <option value="one_way">Aller simple</option>
                    <option value="round_trip">Aller-retour (-5 %)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="bk-pax" className="block text-xs font-semibold text-slate-600 mb-1">
                    Passagers
                  </label>
                  <select
                    id="bk-pax"
                    value={criteria.passengersCount}
                    onChange={(e) =>
                      onCriteriaChange({ ...criteria, passengersCount: Number(e.target.value) })
                    }
                    className="w-full h-10 px-2.5 rounded-lg border border-slate-300 text-sm bg-white tabular-nums"
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>
                        {n} {n > 1 ? 'places' : 'place'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Outbound Trips */}
              <div className="space-y-3">
                <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                  Départs disponibles ({criteria.origin} → {criteria.destination})
                </h2>

                {outboundTrips.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-2">
                    <p className="font-semibold text-[#0B1F3A]">
                      Aucun départ programmé sur cet axe pour le moment.
                    </p>
                    <p className="text-sm text-slate-600">
                      Essayez l’axe Lubumbashi → Kolwezi, Lubumbashi → Likasi ou Kinshasa → Matadi.
                    </p>
                  </div>
                ) : (
                  outboundTrips.map((trip) => {
                    const bus = busMap.get(trip.busId);
                    const seatsLeft = (bus?.capacity ?? 48) - trip.occupiedSeats.length;
                    const isSelected = trip.id === selectedTripId;
                    const isPreferred = Boolean(criteria.preferredDepartureTime && trip.departureTime === criteria.preferredDepartureTime);
                    const isFull = seatsLeft < criteria.passengersCount;
                    return (
                      <div
                        key={trip.id}
                        className={`bg-white border rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                          isSelected || isPreferred ? 'border-[#D97706] bg-amber-50/35' : 'border-slate-200'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span className="font-mono text-xl font-bold text-[#0B1F3A] tabular-nums">
                              {formatDepartureFrench(trip.departureTime)}
                            </span>
                            <ArrowRight className="w-4 h-4 text-slate-400" />
                            <span className="font-mono text-xl font-bold text-[#0B1F3A] tabular-nums">
                              {formatDepartureFrench(trip.arrivalTime)}
                            </span>
                            <span className="text-xs font-medium text-slate-500">
                              {formatFrenchDate(trip.date)}
                            </span>
                            {isPreferred && (
                              <span className="text-xs font-semibold text-[#B45309]">
                                · Horaire choisi
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-medium text-slate-700 font-mono tabular-nums">
                            Embarquement {computeBoardingTime(trip.departureTime)} · Départ {formatDepartureFrench(trip.departureTime)}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
                            <span className="font-semibold text-[#0B1F3A]">Classe {trip.tripClass}</span>
                            <span aria-hidden="true">·</span>
                            <span>{bus?.model ?? 'Autocar climatisé'}</span>
                            <span aria-hidden="true">·</span>
                            <span>{trip.boardingBay}</span>
                            <span aria-hidden="true">·</span>
                            <span className={seatsLeft <= 6 ? 'text-amber-700 font-semibold' : 'text-emerald-700 font-medium'}>
                              {seatsLeft} place{seatsLeft > 1 ? 's' : ''} libre{seatsLeft > 1 ? 's' : ''}
                            </span>
                          </div>
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                          <div className="font-mono text-lg font-bold text-[#0B1F3A] tabular-nums">
                            {formatMoney(trip.priceCdf, currency)}
                          </div>
                          <button
                            type="button"
                            disabled={isFull}
                            onClick={() => handleChooseOutbound(trip)}
                            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                              isFull
                                ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                : isSelected
                                ? 'bg-[#D97706] text-white cursor-pointer'
                                : 'bg-[#0B1F3A] hover:bg-[#132F55] text-white cursor-pointer'
                            }`}
                          >
                            {isFull ? 'Complet' : isSelected ? 'Aller sélectionné' : 'Choisir ce départ'}
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Optional Return Trips */}
              {criteria.tripType === 'round_trip' && (
                <div className="space-y-3 pt-4 border-t border-slate-200">
                  <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                    Choix du retour ({criteria.destination} → {criteria.origin})
                  </h2>
                  {returnTrips.length === 0 ? (
                    <p className="text-sm text-slate-600 bg-white border border-slate-200 rounded-xl p-4">
                      Aucun retour programmé pour cette paire de villes. Vous pouvez réserver en aller simple.
                    </p>
                  ) : (
                    returnTrips.map((trip) => {
                      const isSelected = trip.id === selectedReturnTripId;
                      return (
                        <div
                          key={trip.id}
                          className={`bg-white border rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                            isSelected ? 'border-[#D97706] bg-amber-50/30' : 'border-slate-200'
                          }`}
                        >
                          <div>
                            <div className="font-mono text-base font-bold text-[#0B1F3A] tabular-nums">
                              {formatDepartureFrench(trip.departureTime)} → {formatDepartureFrench(trip.arrivalTime)} · {formatFrenchDate(trip.date)}
                            </div>
                            <div className="text-xs text-slate-600">
                              Emb. {computeBoardingTime(trip.departureTime)} · Classe {trip.tripClass} · {trip.boardingBay}
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
                              {formatMoney(trip.priceCdf, currency)}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedReturnTripId(trip.id);
                                setSelectedReturnSeats([]);
                              }}
                              className={`px-3.5 py-2 text-xs font-semibold rounded-lg cursor-pointer ${
                                isSelected
                                  ? 'bg-[#D97706] text-white'
                                  : 'bg-slate-900 text-white hover:bg-slate-800'
                              }`}
                            >
                              {isSelected ? 'Retour sélectionné' : 'Sélectionner'}
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}

                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={!selectedTrip || (returnTrips.length > 0 && !selectedReturnTrip)}
                      onClick={() => setStep(1)}
                      className="px-5 py-2.5 bg-[#D97706] hover:bg-[#B45309] disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-lg cursor-pointer inline-flex items-center gap-2"
                    >
                      Continuer vers le choix des sièges
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Step 1: Seat Map */}
          {step === 1 && selectedTrip && selectedBus && (
            <div className="space-y-6">
              <SeatMap
                title={`Sièges Aller · ${criteria.origin} → ${criteria.destination} (${selectedTrip.departureTime})`}
                capacity={selectedBus.capacity}
                occupiedSeats={selectedTrip.occupiedSeats}
                selectedSeats={selectedSeats}
                maxSelectable={criteria.passengersCount}
                onToggleSeat={(seat) => handleToggleSeat(seat, false)}
              />

              {criteria.tripType === 'round_trip' && selectedReturnTrip && selectedReturnBus && (
                <SeatMap
                  title={`Sièges Retour · ${criteria.destination} → ${criteria.origin} (${selectedReturnTrip.departureTime})`}
                  capacity={selectedReturnBus.capacity}
                  occupiedSeats={selectedReturnTrip.occupiedSeats}
                  selectedSeats={selectedReturnSeats}
                  maxSelectable={criteria.passengersCount}
                  onToggleSeat={(seat) => handleToggleSeat(seat, true)}
                />
              )}

              <div className="flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setStep(0)}
                  className="px-4 py-2.5 border border-slate-300 bg-white hover:bg-slate-50 rounded-lg text-sm font-semibold text-[#0B1F3A] inline-flex items-center gap-2 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Changer d’horaire
                </button>
                <button
                  type="button"
                  onClick={handleContinueToPassengers}
                  className="px-5 py-2.5 bg-[#D97706] hover:bg-[#B45309] text-white rounded-lg text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  Continuer vers les passagers
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Step 2: Passengers & Baggage */}
          {step === 2 && (
            <div className="space-y-5">
              {passengers.map((passenger, idx) => (
                <div key={passenger.seatNumber} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h2 className="font-display text-base font-bold text-[#0B1F3A]">
                      Passager {idx + 1} · Siège n° {passenger.seatNumber}
                    </h2>
                    <span className="text-xs text-slate-500">
                      Franchise bagage : {FREE_BAGGAGE_KG} kg inclus
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor={`pax-name-${idx}`}
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Nom complet (comme sur la pièce)
                      </label>
                      <input
                        id={`pax-name-${idx}`}
                        type="text"
                        placeholder="Ex. Jean-Baptiste Mutombo"
                        value={passenger.fullName}
                        onChange={(e) => {
                          const next = [...passengers];
                          next[idx] = { ...next[idx], fullName: e.target.value };
                          setPassengers(next);
                        }}
                        className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#D97706]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`pax-phone-${idx}`}
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Téléphone RDC (SMS billet QR)
                      </label>
                      <input
                        id={`pax-phone-${idx}`}
                        type="tel"
                        placeholder="+243 97 123 45 67"
                        value={passenger.phone}
                        onChange={(e) => {
                          const next = [...passengers];
                          next[idx] = { ...next[idx], phone: e.target.value };
                          setPassengers(next);
                        }}
                        className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#D97706]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`pax-bag-${idx}`}
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Poids estimé des bagages (kg)
                      </label>
                      <div className="relative">
                        <Luggage className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                        <input
                          id={`pax-bag-${idx}`}
                          type="number"
                          min={0}
                          max={120}
                          value={passenger.baggageKg}
                          onChange={(e) => {
                            const next = [...passengers];
                            next[idx] = { ...next[idx], baggageKg: Math.max(0, Number(e.target.value)) };
                            setPassengers(next);
                          }}
                          className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#D97706]"
                        />
                      </div>
                      {passenger.baggageKg > FREE_BAGGAGE_KG && (
                        <p className="text-[11px] text-amber-700 mt-1">
                          +{passenger.baggageKg - FREE_BAGGAGE_KG} kg hors franchise (1 500 FC / kg)
                        </p>
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor={`pax-id-${idx}`}
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        N° Carte d’électeur / Passeport (optionnel)
                      </label>
                      <input
                        id={`pax-id-${idx}`}
                        type="text"
                        placeholder="Optionnel"
                        value={passenger.idNumber ?? ''}
                        onChange={(e) => {
                          const next = [...passengers];
                          next[idx] = { ...next[idx], idNumber: e.target.value };
                          setPassengers(next);
                        }}
                        className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#D97706]"
                      />
                    </div>
                  </div>
                </div>
              ))}

              <div className="flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-2.5 border border-slate-300 bg-white hover:bg-slate-50 rounded-lg text-sm font-semibold text-[#0B1F3A] inline-flex items-center gap-2 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Retour aux sièges
                </button>
                <button
                  type="button"
                  onClick={handleContinueToPayment}
                  className="px-5 py-2.5 bg-[#D97706] hover:bg-[#B45309] text-white rounded-lg text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  Passer au paiement
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Electronic Payment */}
          {step === 3 && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                  Moyen de paiement électronique
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Simulation sécurisée multi-opérateurs RDC — aucun débit réel n’est effectué dans ce prototype.
                </p>
              </div>

              <div className="space-y-2.5">
                {PAYMENT_OPTIONS.map((opt) => {
                  const active = paymentMethod === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPaymentMethod(opt.id)}
                      className={`w-full text-left p-4 rounded-lg border transition-colors flex items-center justify-between gap-4 cursor-pointer ${
                        active
                          ? 'border-[#D97706] bg-amber-50/40'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        {opt.id === 'card' ? (
                          <CreditCard className="w-5 h-5 text-[#0B1F3A] mt-0.5 shrink-0" />
                        ) : (
                          <Smartphone className="w-5 h-5 text-[#0B1F3A] mt-0.5 shrink-0" />
                        )}
                        <div>
                          <div className="text-sm font-semibold text-[#0B1F3A]">{opt.label}</div>
                          <div className="text-xs text-slate-600">{opt.desc}</div>
                        </div>
                      </div>
                      <span className="font-mono text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0">
                        Frais : {opt.feeNote}
                      </span>
                    </button>
                  );
                })}
              </div>

              {(paymentMethod === 'mpesa' ||
                paymentMethod === 'airtel_money' ||
                paymentMethod === 'orange_money') && (
                <div>
                  <label htmlFor="pay-phone" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Numéro Mobile Money {PAYMENT_METHOD_LABELS[paymentMethod]}
                  </label>
                  <input
                    id="pay-phone"
                    type="tel"
                    value={paymentPhone}
                    onChange={(e) => setPaymentPhone(e.target.value)}
                    placeholder="+243 97 123 45 67"
                    className="w-full max-w-xs h-10 px-3 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#D97706]"
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-4 py-2.5 border border-slate-300 bg-white hover:bg-slate-50 rounded-lg text-sm font-semibold text-[#0B1F3A] inline-flex items-center gap-2 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Modifier les passagers
                </button>
                <button
                  type="button"
                  onClick={handleConfirmPayment}
                  className="px-6 py-2.5 bg-[#D97706] hover:bg-[#B45309] text-white rounded-lg text-sm font-semibold cursor-pointer inline-flex items-center gap-2"
                >
                  Confirmer &amp; émettre le billet ({formatMoney(fare.totalCdf, currency)})
                </button>
              </div>
            </div>
          )}

          {validationError && (
            <div role="alert" className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-800">
              {validationError}
            </div>
          )}
        </div>

        {/* Sticky Order Summary */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="border-b border-slate-200 pb-3">
            <h2 className="font-display text-base font-bold text-[#0B1F3A]">
              Récapitulatif
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {criteria.origin} → {criteria.destination} · {criteria.passengersCount} place{criteria.passengersCount > 1 ? 's' : ''}
            </p>
          </div>

          {!selectedTrip ? (
            <p className="text-sm text-slate-500 py-4">
              Sélectionnez un horaire de départ pour afficher le détail du tarif.
            </p>
          ) : (
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-2.5 text-slate-700">
                <Clock className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <div className="font-semibold text-[#0B1F3A] tabular-nums">
                    {formatFrenchDate(selectedTrip.date)} · Départ {formatDepartureFrench(selectedTrip.departureTime)}
                  </div>
                  <div className="text-xs text-slate-600 font-mono tabular-nums mt-0.5">
                    Embarquement {computeBoardingTime(selectedTrip.departureTime)}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Classe {selectedTrip.tripClass} · {selectedTrip.boardingBay}
                  </div>
                </div>
              </div>

              {selectedSeats.length > 0 && (
                <div className="text-xs text-slate-600 flex items-center justify-between pt-2 border-t border-slate-100">
                  <span>Sièges aller</span>
                  <span className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
                    {selectedSeats.join(', ')}
                  </span>
                </div>
              )}

              {selectedReturnSeats.length > 0 && (
                <div className="text-xs text-slate-600 flex items-center justify-between">
                  <span>Sièges retour</span>
                  <span className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
                    {selectedReturnSeats.join(', ')}
                  </span>
                </div>
              )}

              <div className="space-y-2 pt-3 border-t border-slate-200 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Billet(s)</span>
                  <span className="font-mono tabular-nums">{formatMoney(fare.subtotalCdf, currency)}</span>
                </div>
                {fare.discountCdf > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Remise aller-retour (5 %)</span>
                    <span className="font-mono tabular-nums">-{formatMoney(fare.discountCdf, currency)}</span>
                  </div>
                )}
                {fare.baggageFeeCdf > 0 && (
                  <div className="flex justify-between text-amber-700">
                    <span>Excédent bagages (&gt;50 kg)</span>
                    <span className="font-mono tabular-nums">{formatMoney(fare.baggageFeeCdf, currency)}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>Frais {PAYMENT_METHOD_LABELS[paymentMethod]}</span>
                  <span className="font-mono tabular-nums">{formatMoney(fare.gatewayFeeCdf, currency)}</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-200">
                <span className="font-semibold text-[#0B1F3A]">Total à payer</span>
                <span className="font-mono text-lg font-bold text-[#0B1F3A] tabular-nums">
                  {formatMoney(fare.totalCdf, currency)}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Validité de 7 jours avec report autonome en ligne depuis la rubrique « Suivi ».
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
