export type Currency = 'CDF' | 'USD';

export type AppView = 'home' | 'booking' | 'track' | 'proposal' | 'admin';

export type AdminSection =
  | 'overview'
  | 'bookings'
  | 'trips'
  | 'routes'
  | 'fleet'
  | 'expenses'
  | 'clients';

export type TripClass = 'Standard' | 'Confort+' | 'VIP';

export type PaymentMethod =
  | 'mpesa'
  | 'airtel_money'
  | 'orange_money'
  | 'card'
  | 'cash_agency';

export type BookingStatus = 'confirmed' | 'boarded' | 'rescheduled' | 'cancelled';

export type BusStatus = 'available' | 'en_route' | 'maintenance';

export type TripStatus = 'scheduled' | 'boarding' | 'en_route' | 'completed' | 'cancelled';

export type ExpenseCategory = 'Carburant' | 'Maintenance' | 'Péages' | 'Salaires' | 'Terminal' | 'Assurance';

export interface RouteItem {
  id: string;
  origin: string;
  destination: string;
  distanceKm: number;
  durationLabel: string;
  priceCdf: number;
  corridor: 'Grand-Katanga' | 'Ouest & National';
  dailyDepartures: number;
  active: boolean;
}

export interface BusItem {
  id: string;
  plate: string;
  code: string;
  model: string;
  capacity: number;
  year: number;
  tripClass: TripClass;
  amenities: string[];
  mileageKm: number;
  lastMaintenance: string;
  status: BusStatus;
  gpsLabel: string;
}

export interface TripItem {
  id: string;
  routeId: string;
  busId: string;
  date: string; // YYYY-MM-DD
  departureTime: string; // HH:mm
  arrivalTime: string; // HH:mm
  priceCdf: number;
  tripClass: TripClass;
  driverName: string;
  occupiedSeats: number[];
  status: TripStatus;
  boardingBay: string;
}

export interface PassengerDetail {
  fullName: string;
  phone: string;
  seatNumber: number;
  baggageKg: number;
  idNumber?: string;
}

export interface BookingItem {
  id: string;
  reference: string; // ST-XXXX
  tripId: string;
  returnTripId?: string;
  routeLabel: string;
  date: string;
  departureTime: string;
  returnDate?: string;
  returnTime?: string;
  tripType: 'one_way' | 'round_trip';
  tripClass: TripClass;
  seats: number[];
  returnSeats?: number[];
  passengers: PassengerDetail[];
  contactName: string;
  contactPhone: string;
  subtotalCdf: number;
  baggageFeeCdf: number;
  discountCdf: number;
  gatewayFeeCdf: number;
  totalCdf: number;
  currencyPaid: Currency;
  paymentMethod: PaymentMethod;
  status: BookingStatus;
  createdAt: string;
  validUntil: string;
}

export interface ExpenseItem {
  id: string;
  date: string;
  category: ExpenseCategory;
  description: string;
  amountCdf: number;
  busCode?: string;
  agency: string;
  recordedBy: string;
}

export interface ParcelEvent {
  date: string;
  location: string;
  label: string;
  completed: boolean;
}

export interface ParcelItem {
  id: string;
  ltrNumber: string; // LTR-XXXX
  senderName: string;
  senderPhone: string;
  receiverName: string;
  receiverPhone: string;
  origin: string;
  destination: string;
  weightKg: number;
  description: string;
  declaredFragile: boolean;
  feeCdf: number;
  status: 'registered' | 'in_transit' | 'arrived' | 'delivered';
  createdAt: string;
  events: ParcelEvent[];
}

export interface ClientItem {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  city: string;
  segment: 'Particulier' | 'Régulier' | 'Corporate';
  totalTrips: number;
  totalSpentCdf: number;
  lastTripDate: string;
}

export interface BookingSearchCriteria {
  origin: string;
  destination: string;
  date: string;
  returnDate: string;
  tripType: 'one_way' | 'round_trip';
  passengersCount: number;
  preferredDepartureTime?: string;
}

export interface WhatsAppLogItem {
  bookingId: string;
  phone: string;
  mode: 'payment' | 'complete';
  sentAt: string;
}

export interface AppState {
  routes: RouteItem[];
  buses: BusItem[];
  trips: TripItem[];
  bookings: BookingItem[];
  expenses: ExpenseItem[];
  parcels: ParcelItem[];
  clients: ClientItem[];
  whatsappLogs?: WhatsAppLogItem[];
}
