import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWhatsAppMessage,
  buildWhatsAppPaymentRef,
  formatWhatsAppCompactAmount,
} from './whatsapp';
import type { BookingItem } from '../types';

const sampleBooking: BookingItem = {
  id: 'bk-test',
  reference: 'ST-4288',
  tripId: 't-103',
  routeLabel: 'Lubumbashi → Kolwezi',
  date: '2026-12-28',
  departureTime: '11:00',
  tripType: 'one_way',
  tripClass: 'Standard',
  seats: [25, 26],
  passengers: [
    { fullName: 'Marcel Kabila', phone: '+243971110099', seatNumber: 25, baggageKg: 25 },
    { fullName: 'Chantal Mbuyi', phone: '+243998880011', seatNumber: 26, baggageKg: 25 },
  ],
  contactName: 'Marcel Kabila',
  contactPhone: '+243971110099',
  subtotalCdf: 100000,
  baggageFeeCdf: 0,
  discountCdf: 0,
  gatewayFeeCdf: 1500,
  totalCdf: 101500,
  currencyPaid: 'CDF',
  paymentMethod: 'mpesa',
  status: 'confirmed',
  createdAt: '2026-12-28',
  validUntil: '2027-01-04',
};

test('builds deterministic STAR TRANS WhatsApp payment reference', () => {
  assert.equal(buildWhatsAppPaymentRef(sampleBooking), 'SLUB2600-4288/12/2026');
});

test('formats compact CDF and USD amounts without spaces', () => {
  assert.equal(formatWhatsAppCompactAmount(51250, 'CDF'), '51250CDF');
  assert.equal(formatWhatsAppCompactAmount(28500, 'USD'), '10.00USD');
});

test('payment notification uses STAR TRANS exclusively and never mentions Mulykap', () => {
  const msg = buildWhatsAppMessage(sampleBooking, 'payment', 'CDF');
  assert.match(msg, /Paiement réussi/);
  assert.match(msg, /101500CDF à STAR TRANS CDF/);
  assert.match(msg, /Référence : SLUB2600-4288\/12\/2026/);
  assert.equal(/mulykap/i.test(msg), false);
});

test('complete notification includes trip details, seats, and STAR TRANS only', () => {
  const msg = buildWhatsAppMessage(sampleBooking, 'complete', 'CDF');
  assert.match(msg, /Lubumbashi → Kolwezi/);
  assert.match(msg, /25, 26/);
  assert.match(msg, /ST-4288/);
  assert.match(msg, /STAR TRANS/);
  assert.equal(/mulykap/i.test(msg), false);
});
