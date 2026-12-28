import type { BookingItem, Currency } from '../types';
import { convertFromCdf, formatFrenchDate } from './finance';

export type WhatsAppTemplateMode = 'payment' | 'complete';

export function buildWhatsAppPaymentRef(booking: BookingItem): string {
  const originPart = booking.routeLabel.split('→')[0]?.trim() || 'RDC';
  const cityCode = originPart
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z]/g, '')
    .slice(0, 3)
    .toUpperCase()
    .padEnd(3, 'X');

  const ticketDigits = booking.reference.replace(/[^\d]/g, '') || '0001';
  const dateParts = booking.date.split('-');
  const year = dateParts[0] || '2026';
  const month = dateParts[1] || '12';

  return `S${cityCode}2600-${ticketDigits}/${month}/${year}`;
}

export function formatWhatsAppCompactAmount(amountCdf: number, currency: Currency): string {
  const value = convertFromCdf(amountCdf, currency);
  if (currency === 'CDF') {
    return `${Math.round(value)}CDF`;
  }
  return `${value.toFixed(2)}USD`;
}

export function buildWhatsAppMessage(
  booking: BookingItem,
  mode: WhatsAppTemplateMode,
  currency: Currency
): string {
  const amountCompact = formatWhatsAppCompactAmount(booking.totalCdf, currency);
  const paymentRef = buildWhatsAppPaymentRef(booking);

  if (mode === 'payment') {
    return [
      'Paiement réussi',
      '',
      `Votre paiement de ${amountCompact} à STAR TRANS ${currency} a été effectué avec succès.`,
      '',
      `Référence : ${paymentRef}`,
    ].join('\n');
  }

  const returnLine =
    booking.returnDate && booking.returnTime
      ? `Retour : ${formatFrenchDate(booking.returnDate)} à ${booking.returnTime} (siège ${booking.returnSeats?.join(', ') ?? '-'})`
      : null;

  const lines = [
    'Paiement réussi — Réservation confirmée',
    '',
    `Votre paiement de ${amountCompact} à STAR TRANS ${currency} a été effectué avec succès.`,
    '',
    `Trajet : ${booking.routeLabel}`,
    `Départ : ${formatFrenchDate(booking.date)} à ${booking.departureTime}`,
    ...(returnLine ? [returnLine] : []),
    `Classe : ${booking.tripClass} · Siège(s) : ${booking.seats.join(', ')}`,
    `Passager : ${booking.contactName} (${booking.seats.length} place${booking.seats.length > 1 ? 's' : ''})`,
    `Billet : ${booking.reference} · Valable jusqu'au ${formatFrenchDate(booking.validUntil)}`,
    `Référence : ${paymentRef}`,
    '',
    'Présentez ce message et votre code QR au quai d’embarquement.',
  ];

  return lines.join('\n');
}

export function formatCurrentClockTime(date = new Date()): string {
  return date.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}
