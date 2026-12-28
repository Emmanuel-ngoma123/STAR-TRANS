import { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Download, MessageCircle, Package, Printer, Search, Share2, Ticket, XCircle } from 'lucide-react';
import type { BookingItem, Currency, ParcelItem, WhatsAppLogItem } from '../types';
import {
  PAYMENT_METHOD_LABELS,
  addDaysIso,
  computeBoardingTime,
  formatDepartureFrench,
  formatFrenchDate,
  formatMoney,
} from '../utils/finance';
import { QrCodeSvg } from './QrCodeSvg';
import { WhatsAppNotificationPanel } from './WhatsAppNotificationModal';
import { downloadBookingPdf, shareBookingPdf } from '../utils/pdfExport';

interface TrackViewProps {
  bookings: BookingItem[];
  parcels: ParcelItem[];
  currency: Currency;
  onCurrencyChange: (c: Currency) => void;
  initialQuery?: string;
  onRescheduleBooking: (bookingId: string, newDate: string) => void;
  onCancelBooking: (bookingId: string) => void;
  whatsappLogs: WhatsAppLogItem[];
  onWhatsAppSent: (
    bookingId: string,
    phone: string,
    mode: 'payment' | 'complete',
    sentAt: string
  ) => void;
}

const STATUS_LABELS: Record<BookingItem['status'], { label: string; color: string }> = {
  confirmed: { label: 'Confirmé', color: 'text-emerald-700 font-semibold' },
  boarded: { label: 'Embarqué', color: 'text-[#0B1F3A] font-semibold' },
  rescheduled: { label: 'Reprogrammé', color: 'text-amber-700 font-semibold' },
  cancelled: { label: 'Annulé', color: 'text-red-700 font-semibold' },
};

const PARCEL_STATUS_LABELS: Record<ParcelItem['status'], string> = {
  registered: 'Enregistré',
  in_transit: 'En transit',
  arrived: 'Arrivé en gare',
  delivered: 'Livré',
};

export function TrackView({
  bookings,
  parcels,
  currency,
  onCurrencyChange,
  initialQuery = '',
  onRescheduleBooking,
  onCancelBooking,
  whatsappLogs,
  onWhatsAppSent,
}: TrackViewProps) {
  const [tab, setTab] = useState<'ticket' | 'parcel'>('ticket');
  const [query, setQuery] = useState<string>(initialQuery || 'ST-4201');
  const [parcelQuery, setParcelQuery] = useState<string>('LTR-8042');
  const [rescheduleTarget, setRescheduleTarget] = useState<string | null>(null);
  const [newDate, setNewDate] = useState<string>('2026-12-30');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [waBooking, setWaBooking] = useState<BookingItem | null>(null);

  useEffect(() => {
    if (initialQuery) {
      setTab('ticket');
      setQuery(initialQuery);
    }
  }, [initialQuery]);

  const normalizedQuery = query.trim().toLowerCase();
  const matchedBookings = normalizedQuery
    ? bookings.filter(
        (b) =>
          b.reference.toLowerCase().includes(normalizedQuery) ||
          b.contactPhone.replace(/\s+/g, '').includes(normalizedQuery.replace(/\s+/g, '')) ||
          b.contactName.toLowerCase().includes(normalizedQuery)
      )
    : bookings.slice(0, 3);

  const matchedParcel = parcels.find(
    (p) =>
      p.ltrNumber.toLowerCase() === parcelQuery.trim().toLowerCase() ||
      p.receiverPhone.replace(/\s+/g, '').includes(parcelQuery.trim().replace(/\s+/g, ''))
  );

  const handleConfirmReschedule = (booking: BookingItem) => {
    if (!newDate) return;
    if (newDate > booking.validUntil) {
      setFeedback(
        `La date choisie dépasse la validité du billet (${formatFrenchDate(booking.validUntil)}).`
      );
      return;
    }
    onRescheduleBooking(booking.id, newDate);
    setRescheduleTarget(null);
    setFeedback(`Billet ${booking.reference} reprogrammé au ${formatFrenchDate(newDate)}.`);
  };

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight">
            Suivi billet &amp; colis express
          </h1>
          <p className="text-sm text-slate-600">
            Modifiez la date de votre billet en autonomie (validité 7 jours) ou vérifiez l’acheminement d’un colis LTR.
          </p>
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

      {/* Segmented Switch */}
      <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
        <button
          type="button"
          onClick={() => {
            setTab('ticket');
            setFeedback(null);
          }}
          className={`px-4 py-2 text-sm font-medium rounded-md inline-flex items-center gap-2 transition-colors cursor-pointer ${
            tab === 'ticket'
              ? 'bg-white text-[#0B1F3A] shadow-sm font-semibold'
              : 'text-slate-600 hover:text-[#0B1F3A]'
          }`}
        >
          <Ticket className="w-4 h-4" />
          Mon billet
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('parcel');
            setFeedback(null);
          }}
          className={`px-4 py-2 text-sm font-medium rounded-md inline-flex items-center gap-2 transition-colors cursor-pointer ${
            tab === 'parcel'
              ? 'bg-white text-[#0B1F3A] shadow-sm font-semibold'
              : 'text-slate-600 hover:text-[#0B1F3A]'
          }`}
        >
          <Package className="w-4 h-4" />
          Suivi colis (LTR)
        </button>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {feedback}
        </div>
      )}

      {tab === 'ticket' ? (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
            <div className="flex-1">
              <label htmlFor="track-ticket-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Référence billet (ex. ST-4201), nom ou téléphone
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  id="track-ticket-input"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="ST-4201 ou +243971234567"
                  className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#D97706]"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {bookings.slice(0, 3).map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setQuery(b.reference)}
                  className="px-3 py-2 text-xs font-mono border border-slate-200 hover:border-[#0B1F3A] rounded-lg bg-slate-50 text-slate-700 cursor-pointer"
                >
                  {b.reference}
                </button>
              ))}
            </div>
          </div>

          {matchedBookings.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-600">
              Aucun billet trouvé pour « {query} ». Vérifiez la référence (ex. ST-4201).
            </div>
          ) : (
            <div className="space-y-4">
              {matchedBookings.map((booking) => {
                const st = STATUS_LABELS[booking.status];
                const isRescheduling = rescheduleTarget === booking.id;
                return (
                  <article
                    key={booking.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                      <div className="space-y-2 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
                          <span className="font-mono font-semibold text-[#0B1F3A]">
                            {booking.reference}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className={st.color}>{st.label}</span>
                          <span aria-hidden="true">·</span>
                          <span>Valide jusqu’au {formatFrenchDate(booking.validUntil)}</span>
                        </div>
                        <h2 className="font-display text-xl font-bold text-[#0B1F3A]">
                          {booking.routeLabel}
                        </h2>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs">
                          <div>
                            <div className="text-slate-500">Embarquement / Départ</div>
                            <div className="font-semibold text-[#0B1F3A] tabular-nums">
                              {formatFrenchDate(booking.date)}
                            </div>
                            <div className="font-mono text-[11px] text-slate-600 tabular-nums">
                              Emb. {computeBoardingTime(booking.departureTime)} · Dép. {formatDepartureFrench(booking.departureTime)}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-500">Siège(s)</div>
                            <div className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
                              {booking.seats.join(', ')} ({booking.tripClass})
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-500">Titulaire</div>
                            <div className="font-semibold text-[#0B1F3A]">{booking.contactName}</div>
                          </div>
                          <div>
                            <div className="text-slate-500">Montant</div>
                            <div className="font-mono font-semibold text-[#0B1F3A] tabular-nums">
                              {formatMoney(booking.totalCdf, currency)}
                            </div>
                          </div>
                        </div>
                        <div className="text-xs text-slate-500">
                          Payé via {PAYMENT_METHOD_LABELS[booking.paymentMethod]} · {booking.contactPhone}
                        </div>
                      </div>

                      <div className="shrink-0 flex items-center gap-4">
                        <QrCodeSvg value={booking.reference} size={96} />
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2.5 no-print">
                      <button
                        type="button"
                        onClick={() => {
                          const filename = downloadBookingPdf(booking, currency);
                          setFeedback(`PDF téléchargé : ${filename}`);
                        }}
                        className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#D97706] hover:bg-[#B45309] text-white inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Exporter PDF
                      </button>

                      <button
                        type="button"
                        onClick={async () => {
                          const res = await shareBookingPdf(booking, currency);
                          if (res === 'shared') {
                            setFeedback(`Billet ${booking.reference} partagé.`);
                          } else if (res === 'copied') {
                            setFeedback(
                              `PDF téléchargé et résumé du billet ${booking.reference} copié.`
                            );
                          } else {
                            setFeedback(`PDF du billet ${booking.reference} téléchargé.`);
                          }
                        }}
                        className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[#0B1F3A] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        Partager
                      </button>

                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[#0B1F3A] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        Imprimer
                      </button>

                      {booking.status !== 'cancelled' && (
                        <button
                          type="button"
                          onClick={() => setWaBooking(booking)}
                          className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#15803D] hover:bg-[#166534] text-white inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          {whatsappLogs.find((l) => l.bookingId === booking.id)
                            ? 'Renvoyer WhatsApp'
                            : 'Envoyer via WhatsApp'}
                        </button>
                      )}

                      {booking.status !== 'cancelled' && booking.status !== 'boarded' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setRescheduleTarget(isRescheduling ? null : booking.id);
                              setNewDate(addDaysIso(booking.date, 1));
                            }}
                            className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#0B1F3A] hover:bg-[#132F55] text-white inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Calendar className="w-3.5 h-3.5" />
                            Reprogrammer la date
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              onCancelBooking(booking.id);
                              setFeedback(
                                `Billet ${booking.reference} annulé. Le(s) siège(s) ${booking.seats.join(', ')} ont été libérés.`
                              );
                            }}
                            className="px-3.5 py-2 text-xs font-semibold rounded-lg text-red-700 hover:bg-red-50 inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Annuler ce billet
                          </button>
                        </>
                      )}
                    </div>

                    {isRescheduling && (
                      <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap items-end gap-3">
                        <div>
                          <label
                            htmlFor={`resched-${booking.id}`}
                            className="block text-xs font-semibold text-slate-700 mb-1"
                          >
                            Nouvelle date (max. {formatFrenchDate(booking.validUntil)})
                          </label>
                          <input
                            id={`resched-${booking.id}`}
                            type="date"
                            value={newDate}
                            max={booking.validUntil}
                            onChange={(e) => setNewDate(e.target.value)}
                            className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-sm tabular-nums"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => handleConfirmReschedule(booking)}
                          className="h-9 px-4 bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-semibold rounded-lg cursor-pointer"
                        >
                          Valider le report
                        </button>
                        <button
                          type="button"
                          onClick={() => setRescheduleTarget(null)}
                          className="h-9 px-3 text-xs font-medium text-slate-600 hover:text-[#0B1F3A] cursor-pointer"
                        >
                          Fermer
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
            <div className="flex-1">
              <label htmlFor="track-parcel-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Numéro de lettre de transport (LTR) ou téléphone destinataire
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  id="track-parcel-input"
                  type="text"
                  value={parcelQuery}
                  onChange={(e) => setParcelQuery(e.target.value)}
                  placeholder="LTR-8042"
                  className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#D97706]"
                />
              </div>
            </div>
            <div className="flex gap-2">
              {parcels.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setParcelQuery(p.ltrNumber)}
                  className="px-3 py-2 text-xs font-mono border border-slate-200 hover:border-[#0B1F3A] rounded-lg bg-slate-50 text-slate-700 cursor-pointer"
                >
                  {p.ltrNumber}
                </button>
              ))}
            </div>
          </div>

          {!matchedParcel ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-600">
              Aucun colis trouvé pour « {parcelQuery} ». Essayez LTR-8042 ou LTR-8059.
            </div>
          ) : (
            <article className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-[#0B1F3A]">
                      {matchedParcel.ltrNumber}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#D97706]">
                      {PARCEL_STATUS_LABELS[matchedParcel.status]}
                    </span>
                    {matchedParcel.declaredFragile && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-red-700 font-medium">Fragile déclaré</span>
                      </>
                    )}
                  </div>
                  <h2 className="font-display text-xl font-bold text-[#0B1F3A]">
                    {matchedParcel.origin} → {matchedParcel.destination}
                  </h2>
                  <p className="text-sm text-slate-600">
                    {matchedParcel.description} · {matchedParcel.weightKg} kg
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-500">Frais de transport</div>
                  <div className="font-mono text-lg font-bold text-[#0B1F3A] tabular-nums">
                    {formatMoney(matchedParcel.feeCdf, currency)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="text-xs text-slate-500">Expéditeur</div>
                  <div className="font-semibold text-[#0B1F3A]">{matchedParcel.senderName}</div>
                  <div className="text-xs text-slate-600 font-mono">{matchedParcel.senderPhone}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Destinataire</div>
                  <div className="font-semibold text-[#0B1F3A]">{matchedParcel.receiverName}</div>
                  <div className="text-xs text-slate-600 font-mono">{matchedParcel.receiverPhone}</div>
                </div>
              </div>

              <div className="pt-2 space-y-4">
                <h3 className="text-xs font-semibold text-slate-600">Historique d’acheminement</h3>
                <ol className="space-y-3">
                  {matchedParcel.events.map((ev, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <span
                        className={`mt-1 w-3 h-3 rounded-full shrink-0 border-2 ${
                          ev.completed
                            ? 'bg-[#0B1F3A] border-[#0B1F3A]'
                            : 'bg-white border-slate-300'
                        }`}
                      />
                      <div className="text-sm">
                        <div className={ev.completed ? 'font-semibold text-[#0B1F3A]' : 'text-slate-500'}>
                          {ev.label}
                        </div>
                        <div className="text-xs text-slate-500 tabular-nums">
                          {ev.date} · {ev.location}
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </article>
          )}
        </div>
      )}

      {waBooking && (
        <WhatsAppNotificationPanel
          booking={waBooking}
          currency={currency}
          alreadySentAt={whatsappLogs.find((l) => l.bookingId === waBooking.id)?.sentAt}
          onSent={(bookingId, phone, mode, sentAt) => {
            onWhatsAppSent(bookingId, phone, mode, sentAt);
            setFeedback(`Confirmation WhatsApp simulée envoyée au ${phone} (billet ${waBooking.reference}).`);
          }}
          onClose={() => setWaBooking(null)}
          isModal
        />
      )}
    </div>
  );
}
