import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBookingPdfFilename, buildShareableSummaryText } from './pdfExport';
import { generateQrCells } from './qrMatrix';
import type { BookingItem } from '../types';

const sampleBooking: BookingItem = {
  id: 'bk-pdf',
  reference: 'ST-4288',
  tripId: 't-103',
  routeLabel: 'Lubumbashi → Kolwezi',
  date: '2026-12-28',
  departureTime: '11:00',
  tripType: 'round_trip',
  returnDate: '2026-12-30',
  returnTime: '09:00',
  tripClass: 'Confort+',
  seats: [12, 13],
  returnSeats: [15, 16],
  passengers: [
    { fullName: 'Grâce Mwamba', phone: '+243971234567', seatNumber: 12, baggageKg: 40 },
    { fullName: 'David Mwamba', phone: '+243971234568', seatNumber: 13, baggageKg: 35 },
  ],
  contactName: 'Grâce Mwamba',
  contactPhone: '+243971234567',
  subtotalCdf: 220000,
  baggageFeeCdf: 0,
  discountCdf: 11000,
  gatewayFeeCdf: 3135,
  totalCdf: 212135,
  currencyPaid: 'CDF',
  paymentMethod: 'mpesa',
  status: 'confirmed',
  createdAt: '2026-12-28',
  validUntil: '2027-01-04',
};

test('generates sanitized deterministic PDF filename', () => {
  assert.equal(buildBookingPdfFilename(sampleBooking), 'STAR-TRANS-Billet-ST-4288.pdf');
});

test('generates deterministic QR matrix cells for identical booking references', () => {
  const first = generateQrCells('ST-4288');
  const second = generateQrCells('ST-4288');
  assert.ok(first.length > 80);
  assert.deepEqual(first, second);
});

test('builds complete shareable booking summary text without Mulykap', () => {
  const text = buildShareableSummaryText(sampleBooking, 'CDF');
  assert.match(text, /STAR TRANS/);
  assert.match(text, /ST-4288/);
  assert.match(text, /Lubumbashi → Kolwezi/);
  assert.match(text, /Aller-retour/);
  assert.match(text, /212 135 FC/);
  assert.equal(/mulykap/i.test(text), false);
});
