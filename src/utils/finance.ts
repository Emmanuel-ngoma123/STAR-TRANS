import type {
  BookingItem,
  BusItem,
  Currency,
  ExpenseItem,
  PaymentMethod,
  TripClass,
  TripItem,
} from '../types';

export const CDF_PER_USD = 2850;
export const FREE_BAGGAGE_KG = 50;
export const EXCESS_BAGGAGE_FEE_PER_KG_CDF = 1500;
export const ROUND_TRIP_DISCOUNT_RATE = 0.05;
export const VIP_SURCHARGE_RATE = 0.25;
export const COMFORT_PLUS_SURCHARGE_RATE = 0.1;

export const PAYMENT_FEE_RATES: Record<PaymentMethod, number> = {
  mpesa: 0.015,
  airtel_money: 0.015,
  orange_money: 0.015,
  card: 0.022,
  cash_agency: 0,
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  mpesa: 'M-Pesa',
  airtel_money: 'Airtel Money',
  orange_money: 'Orange Money',
  card: 'Carte Visa / Mastercard',
  cash_agency: 'Paiement en agence',
};

export function convertFromCdf(amountCdf: number, currency: Currency, rate = CDF_PER_USD): number {
  if (currency === 'CDF') return Math.round(amountCdf);
  return Math.round((amountCdf / rate) * 100) / 100;
}

export function formatMoney(amountCdf: number, currency: Currency, rate = CDF_PER_USD): string {
  const value = convertFromCdf(amountCdf, currency, rate);
  if (currency === 'CDF') {
    const formatted = Math.round(value)
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return `${formatted} FC`;
  }
  return `${value.toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} USD`;
}

export function calculateClassPrice(basePriceCdf: number, tripClass: TripClass): number {
  if (tripClass === 'VIP') return Math.round(basePriceCdf * (1 + VIP_SURCHARGE_RATE));
  if (tripClass === 'Confort+') return Math.round(basePriceCdf * (1 + COMFORT_PLUS_SURCHARGE_RATE));
  return Math.round(basePriceCdf);
}

export function calculateExcessBaggageFee(weightsKg: number[]): number {
  return weightsKg.reduce((total, weight) => {
    const safeWeight = Number.isFinite(weight) && weight > 0 ? weight : 0;
    const excess = Math.max(0, Math.ceil(safeWeight - FREE_BAGGAGE_KG));
    return total + excess * EXCESS_BAGGAGE_FEE_PER_KG_CDF;
  }, 0);
}

export interface FareBreakdown {
  subtotalCdf: number;
  baggageFeeCdf: number;
  discountCdf: number;
  gatewayFeeCdf: number;
  totalCdf: number;
}

export function calculateFareBreakdown(params: {
  outboundUnitPriceCdf: number;
  returnUnitPriceCdf?: number;
  passengerCount: number;
  baggageWeightsKg: number[];
  paymentMethod: PaymentMethod;
  tripType: 'one_way' | 'round_trip';
}): FareBreakdown {
  const count = Math.max(1, Math.floor(params.passengerCount));
  const outboundTotal = Math.round(params.outboundUnitPriceCdf) * count;
  const returnTotal =
    params.tripType === 'round_trip' && params.returnUnitPriceCdf
      ? Math.round(params.returnUnitPriceCdf) * count
      : 0;

  const subtotalCdf = outboundTotal + returnTotal;
  const discountCdf =
    params.tripType === 'round_trip' && returnTotal > 0
      ? Math.round(subtotalCdf * ROUND_TRIP_DISCOUNT_RATE)
      : 0;
  const baggageFeeCdf = calculateExcessBaggageFee(params.baggageWeightsKg);
  const taxableBase = subtotalCdf - discountCdf + baggageFeeCdf;
  const gatewayFeeCdf = Math.round(taxableBase * PAYMENT_FEE_RATES[params.paymentMethod]);
  const totalCdf = taxableBase + gatewayFeeCdf;

  return {
    subtotalCdf,
    baggageFeeCdf,
    discountCdf,
    gatewayFeeCdf,
    totalCdf,
  };
}

export function calculateOccupancyRate(trips: TripItem[], buses: BusItem[]): number {
  const busCapacityMap = new Map<string, number>(buses.map((b) => [b.id, b.capacity]));
  let totalSeats = 0;
  let totalOccupied = 0;

  for (const trip of trips) {
    if (trip.status === 'cancelled') continue;
    const capacity = busCapacityMap.get(trip.busId) ?? 48;
    totalSeats += capacity;
    totalOccupied += trip.occupiedSeats.length;
  }

  if (totalSeats === 0) return 0;
  return Math.round((totalOccupied / totalSeats) * 1000) / 10;
}

export interface ExecutiveKpis {
  totalRevenueCdf: number;
  totalExpensesCdf: number;
  netProfitCdf: number;
  marginPercent: number;
  confirmedBookingsCount: number;
  ticketsSoldCount: number;
  occupancyRatePercent: number;
  avgTicketPriceCdf: number;
}

export function computeExecutiveKpis(
  bookings: BookingItem[],
  expenses: ExpenseItem[],
  trips: TripItem[],
  buses: BusItem[]
): ExecutiveKpis {
  const activeBookings = bookings.filter((b) => b.status !== 'cancelled');
  const totalRevenueCdf = activeBookings.reduce((sum, b) => sum + b.totalCdf, 0);
  const totalExpensesCdf = expenses.reduce((sum, e) => sum + e.amountCdf, 0);
  const netProfitCdf = totalRevenueCdf - totalExpensesCdf;
  const marginPercent =
    totalRevenueCdf > 0 ? Math.round((netProfitCdf / totalRevenueCdf) * 1000) / 10 : 0;
  const ticketsSoldCount = activeBookings.reduce(
    (sum, b) => sum + b.seats.length + (b.returnSeats?.length ?? 0),
    0
  );
  const occupancyRatePercent = calculateOccupancyRate(trips, buses);
  const avgTicketPriceCdf =
    ticketsSoldCount > 0 ? Math.round(totalRevenueCdf / ticketsSoldCount) : 0;

  return {
    totalRevenueCdf,
    totalExpensesCdf,
    netProfitCdf,
    marginPercent,
    confirmedBookingsCount: activeBookings.length,
    ticketsSoldCount,
    occupancyRatePercent,
    avgTicketPriceCdf,
  };
}

export function addDaysIso(isoDate: string, days: number): string {
  const parts = isoDate.split('-').map(Number);
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function formatFrenchDate(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return d.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function generateBookingReference(existingCount: number): string {
  const serial = 4200 + existingCount * 7 + (Date.now() % 97);
  return `ST-${serial}`;
}

export function isValidDrcPhone(phone: string): boolean {
  const digits = phone.replace(/[^\d]/g, '');
  // Accept +243 followed by 9 digits, or 0 followed by 9 digits, or 9 digits
  return (
    (digits.startsWith('243') && digits.length === 12) ||
    (digits.startsWith('0') && digits.length === 10) ||
    digits.length === 9
  );
}

export function computeBoardingTime(departureTime: string, minutesBefore = 30): string {
  const match = /^(\d{1,2}):(\d{2})$/.exec(departureTime.trim());
  if (!match) return departureTime;
  const hours = Number(match[1]);
  const mins = Number(match[2]);
  if (Number.isNaN(hours) || Number.isNaN(mins)) return departureTime;
  const total = ((hours * 60 + mins - minutesBefore) % 1440 + 1440) % 1440;
  const bh = String(Math.floor(total / 60)).padStart(2, '0');
  const bm = String(total % 60).padStart(2, '0');
  return `${bh}h${bm}'`;
}

export function formatDepartureFrench(departureTime: string): string {
  const match = /^(\d{1,2}):(\d{2})$/.exec(departureTime.trim());
  if (!match) return departureTime;
  return `${String(Number(match[1])).padStart(2, '0')}h${match[2]}`;
}

