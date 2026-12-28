import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateClassPrice,
  calculateExcessBaggageFee,
  calculateFareBreakdown,
  calculateOccupancyRate,
  computeBoardingTime,
  computeExecutiveKpis,
  convertFromCdf,
  formatDepartureFrench,
  formatMoney,
  isValidDrcPhone,
} from './finance';
import type { BookingItem, BusItem, ExpenseItem, TripItem } from '../types';

test('calculates CDF to USD conversion and formatting correctly', () => {
  assert.equal(convertFromCdf(28500, 'USD', 2850), 10);
  assert.equal(convertFromCdf(50000, 'CDF', 2850), 50000);
  assert.equal(formatMoney(50000, 'CDF'), '50 000 FC');
});

test('applies baggage excess fee strictly above 50 kg per passenger', () => {
  assert.equal(calculateExcessBaggageFee([35, 50]), 0);
  assert.equal(calculateExcessBaggageFee([52]), 3000);
  assert.equal(calculateExcessBaggageFee([50, 60]), 15000);
});

test('computes one-way and round-trip fare breakdowns with 5% discount and gateway fees', () => {
  const oneWay = calculateFareBreakdown({
    outboundUnitPriceCdf: 50000,
    passengerCount: 2,
    baggageWeightsKg: [40, 50],
    paymentMethod: 'mpesa',
    tripType: 'one_way',
  });
  assert.equal(oneWay.subtotalCdf, 100000);
  assert.equal(oneWay.discountCdf, 0);
  assert.equal(oneWay.baggageFeeCdf, 0);
  assert.equal(oneWay.gatewayFeeCdf, 1500);
  assert.equal(oneWay.totalCdf, 101500);

  const roundTrip = calculateFareBreakdown({
    outboundUnitPriceCdf: 50000,
    returnUnitPriceCdf: 50000,
    passengerCount: 1,
    baggageWeightsKg: [54],
    paymentMethod: 'cash_agency',
    tripType: 'round_trip',
  });
  assert.equal(roundTrip.subtotalCdf, 100000);
  assert.equal(roundTrip.discountCdf, 5000);
  assert.equal(roundTrip.baggageFeeCdf, 6000);
  assert.equal(roundTrip.gatewayFeeCdf, 0);
  assert.equal(roundTrip.totalCdf, 101000);
});

test('calculates trip class surcharges', () => {
  assert.equal(calculateClassPrice(50000, 'Standard'), 50000);
  assert.equal(calculateClassPrice(50000, 'Confort+'), 55000);
  assert.equal(calculateClassPrice(50000, 'VIP'), 62500);
});

test('computes executive KPIs excluding cancelled bookings and trips', () => {
  const buses: BusItem[] = [
    {
      id: 'b1',
      plate: 'KN-101',
      code: 'ST-01',
      model: 'Scania Touring',
      capacity: 40,
      year: 2024,
      tripClass: 'Confort+',
      amenities: [],
      mileageKm: 12000,
      lastMaintenance: '2026-12-01',
      status: 'available',
      gpsLabel: 'Lubumbashi',
    },
  ];
  const trips: TripItem[] = [
    {
      id: 't1',
      routeId: 'r1',
      busId: 'b1',
      date: '2026-12-28',
      departureTime: '06:00',
      arrivalTime: '10:30',
      priceCdf: 50000,
      tripClass: 'Confort+',
      driverName: 'Kabila',
      occupiedSeats: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      status: 'scheduled',
      boardingBay: 'Quai 1',
    },
    {
      id: 't2',
      routeId: 'r1',
      busId: 'b1',
      date: '2026-12-28',
      departureTime: '12:00',
      arrivalTime: '16:30',
      priceCdf: 50000,
      tripClass: 'Confort+',
      driverName: 'Kasongo',
      occupiedSeats: [1, 2],
      status: 'cancelled',
      boardingBay: 'Quai 2',
    },
  ];
  const bookings: BookingItem[] = [
    {
      id: 'bk1',
      reference: 'ST-4201',
      tripId: 't1',
      routeLabel: 'Lubumbashi → Kolwezi',
      date: '2026-12-28',
      departureTime: '06:00',
      tripType: 'one_way',
      tripClass: 'Confort+',
      seats: [1, 2],
      passengers: [],
      contactName: 'Patrick',
      contactPhone: '+243970001122',
      subtotalCdf: 100000,
      baggageFeeCdf: 0,
      discountCdf: 0,
      gatewayFeeCdf: 1500,
      totalCdf: 101500,
      currencyPaid: 'CDF',
      paymentMethod: 'mpesa',
      status: 'confirmed',
      createdAt: '2026-12-27',
      validUntil: '2027-01-03',
    },
    {
      id: 'bk2',
      reference: 'ST-4202',
      tripId: 't1',
      routeLabel: 'Lubumbashi → Kolwezi',
      date: '2026-12-28',
      departureTime: '06:00',
      tripType: 'one_way',
      tripClass: 'Confort+',
      seats: [3],
      passengers: [],
      contactName: 'Sarah',
      contactPhone: '+243990001133',
      subtotalCdf: 50000,
      baggageFeeCdf: 0,
      discountCdf: 0,
      gatewayFeeCdf: 0,
      totalCdf: 50000,
      currencyPaid: 'CDF',
      paymentMethod: 'cash_agency',
      status: 'cancelled',
      createdAt: '2026-12-27',
      validUntil: '2027-01-03',
    },
  ];
  const expenses: ExpenseItem[] = [
    {
      id: 'e1',
      date: '2026-12-27',
      category: 'Carburant',
      description: 'Plein gasoil',
      amountCdf: 40000,
      agency: 'Lubumbashi',
      recordedBy: 'Admin',
    },
  ];

  assert.equal(calculateOccupancyRate(trips, buses), 25);
  const kpis = computeExecutiveKpis(bookings, expenses, trips, buses);
  assert.equal(kpis.totalRevenueCdf, 101500);
  assert.equal(kpis.totalExpensesCdf, 40000);
  assert.equal(kpis.netProfitCdf, 61500);
  assert.equal(kpis.confirmedBookingsCount, 1);
  assert.equal(kpis.ticketsSoldCount, 2);
});

test('validates DRC phone formats accurately', () => {
  assert.equal(isValidDrcPhone('+243 97 345 11 77'), true);
  assert.equal(isValidDrcPhone('0991234567'), true);
  assert.equal(isValidDrcPhone('812345678'), true);
  assert.equal(isValidDrcPhone('12345'), false);
});

test('computes exact boarding times (30 min before departure) including 05h00 slot', () => {
  assert.equal(computeBoardingTime('05:00'), "04h30'");
  assert.equal(computeBoardingTime('07:00'), "06h30'");
  assert.equal(computeBoardingTime('08:00'), "07h30'");
  assert.equal(computeBoardingTime('10:00'), "09h30'");
  assert.equal(computeBoardingTime('12:00'), "11h30'");
  assert.equal(computeBoardingTime('14:00'), "13h30'");
  assert.equal(computeBoardingTime('16:00'), "15h30'");
  assert.equal(formatDepartureFrench('05:00'), '05h00');
  assert.equal(formatDepartureFrench('16:00'), '16h00');
});
