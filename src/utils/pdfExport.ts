import { jsPDF } from 'jspdf';
import type { BookingItem, Currency } from '../types';
import {
  PAYMENT_METHOD_LABELS,
  computeBoardingTime,
  formatDepartureFrench,
  formatFrenchDate,
  formatMoney,
} from './finance';
import { QR_GRID_SIZE, generateQrCells } from './qrMatrix';
import { buildWhatsAppPaymentRef } from './whatsapp';

const BOOKING_STATUS_FR: Record<BookingItem['status'], string> = {
  confirmed: 'Confirmé',
  boarded: 'Embarqué',
  rescheduled: 'Reprogrammé',
  cancelled: 'Annulé',
};

function sanitizePdfText(value: string): string {
  // Replace typographic characters that standard Helvetica PDF fonts may render oddly
  return value
    .replace(/\u202f/g, ' ')
    .replace(/\u00a0/g, ' ')
    .replace(/→/g, ' -> ')
    .replace(/’/g, "'")
    .replace(/–/g, '-');
}

export function buildBookingPdfFilename(booking: BookingItem): string {
  const safeRef = booking.reference.replace(/[^A-Za-z0-9-_]/g, '') || 'BILLET';
  return `STAR-TRANS-Billet-${safeRef}.pdf`;
}

export function buildShareableSummaryText(booking: BookingItem, currency: Currency): string {
  const paymentRef = buildWhatsAppPaymentRef(booking);
  const lines = [
    `STAR TRANS — Récapitulatif de réservation ${booking.reference}`,
    `Trajet : ${booking.routeLabel} (${booking.tripType === 'round_trip' ? 'Aller-retour' : 'Aller simple'})`,
    `Départ : ${formatFrenchDate(booking.date)} à ${booking.departureTime}`,
    ...(booking.returnDate && booking.returnTime
      ? [`Retour : ${formatFrenchDate(booking.returnDate)} à ${booking.returnTime} (Sièges : ${booking.returnSeats?.join(', ') ?? '-'})`]
      : []),
    `Classe : ${booking.tripClass} · Siège(s) : ${booking.seats.join(', ')}`,
    `Passager principal : ${booking.contactName} (${booking.contactPhone})`,
    `Total réglé : ${formatMoney(booking.totalCdf, currency)} (${PAYMENT_METHOD_LABELS[booking.paymentMethod]})`,
    `Référence paiement : ${paymentRef}`,
    `Validité : jusqu'au ${formatFrenchDate(booking.validUntil)}`,
  ];
  return lines.join('\n');
}

export function createBookingPdfDocument(booking: BookingItem, currency: Currency): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  const paymentRef = buildWhatsAppPaymentRef(booking);

  // Header Banner (Navy #0B1F3A)
  doc.setFillColor(11, 31, 58);
  doc.rect(0, 0, pageWidth, 38, 'F');

  // Subtle amber bottom stripe
  doc.setFillColor(217, 119, 6);
  doc.rect(0, 38, pageWidth, 1.8, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('STAR TRANS', margin, 17);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    sanitizePdfText('E-Billet Officiel & Récapitulatif de Réservation - RDC'),
    margin,
    24
  );
  doc.text(
    sanitizePdfText(`Valable jusqu'au ${formatFrenchDate(booking.validUntil)} · Statut : ${BOOKING_STATUS_FR[booking.status]}`),
    margin,
    30
  );

  // Reference block on right of header
  doc.setTextColor(252, 211, 77);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(sanitizePdfText('RÉFÉRENCE BILLET'), pageWidth - margin, 14, { align: 'right' });

  doc.setTextColor(255, 255, 255);
  doc.setFont('courier', 'bold');
  doc.setFontSize(18);
  doc.text(booking.reference, pageWidth - margin, 23, { align: 'right' });

  doc.setFont('courier', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(203, 213, 225);
  doc.text(sanitizePdfText(`Paiement : ${paymentRef}`), pageWidth - margin, 30, { align: 'right' });

  // Main Ticket Card (Route + Details + Vector QR)
  let y = 50;
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, y, contentWidth, 56, 3, 3, 'FD');

  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text(sanitizePdfText('ITINÉRAIRE'), margin + 7, y + 9);

  doc.setTextColor(11, 31, 58);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19);
  doc.text(sanitizePdfText(booking.routeLabel), margin + 7, y + 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  const typeLabel = booking.tripType === 'round_trip' ? 'Aller-retour (-5 % appliqué)' : 'Aller simple';
  doc.text(sanitizePdfText(`${typeLabel}  |  Classe ${booking.tripClass}`), margin + 7, y + 25);

  // Horizontal divider inside ticket card
  doc.setDrawColor(226, 232, 240);
  doc.line(margin + 7, y + 30, pageWidth - margin - 52, y + 30);

  // Info columns
  const drawField = (label: string, value: string, x: number, fy: number) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(sanitizePdfText(label), x, fy);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(11, 31, 58);
    doc.text(sanitizePdfText(value), x, fy + 5.5);
  };

  drawField(
    'DATE & DÉPART',
    `${formatFrenchDate(booking.date)} · ${formatDepartureFrench(booking.departureTime)}`,
    margin + 7,
    y + 37
  );
  drawField('EMBARQUEMENT', computeBoardingTime(booking.departureTime), margin + 62, y + 37);
  drawField('SIÈGE(S) ALLER', booking.seats.join(', '), margin + 96, y + 37);

  if (booking.returnDate && booking.returnTime) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);
    doc.text(
      sanitizePdfText(
        `Retour : ${formatFrenchDate(booking.returnDate)} à ${booking.returnTime}  ·  Siège(s) retour : ${booking.returnSeats?.join(', ') ?? '-'}`
      ),
      margin + 7,
      y + 50
    );
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      sanitizePdfText('Franchise bagage incluse : 50 kg par siège passager.'),
      margin + 7,
      y + 50
    );
  }

  // Vector QR Code on right side of card
  const qrSize = 36;
  const qrX = pageWidth - margin - qrSize - 6;
  const qrY = y + 7;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(qrX - 2, qrY - 2, qrSize + 4, qrSize + 4, 1.5, 1.5, 'FD');

  const cellSize = qrSize / QR_GRID_SIZE;
  const cells = generateQrCells(booking.reference);
  doc.setFillColor(11, 31, 58);
  for (const cell of cells) {
    doc.rect(qrX + cell.x * cellSize, qrY + cell.y * cellSize, cellSize + 0.04, cellSize + 0.04, 'F');
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(71, 85, 105);
  doc.text(sanitizePdfText('Contrôle QR quai'), qrX + qrSize / 2, qrY + qrSize + 5.5, {
    align: 'center',
  });

  // Passengers Table Section
  y += 68;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(11, 31, 58);
  doc.text(sanitizePdfText('Passagers enregistrés'), margin, y);

  y += 4;
  // Table header
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, y, contentWidth, 8.5, 'F');
  doc.setDrawColor(203, 213, 225);
  doc.line(margin, y, pageWidth - margin, y);
  doc.line(margin, y + 8.5, pageWidth - margin, y + 8.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('Nom complet', margin + 3, y + 5.7);
  doc.text(sanitizePdfText('Téléphone'), margin + 72, y + 5.7);
  doc.text(sanitizePdfText('Pièce ID'), margin + 114, y + 5.7);
  doc.text(sanitizePdfText('Siège'), margin + 148, y + 5.7, { align: 'right' });
  doc.text('Bagages', pageWidth - margin - 3, y + 5.7, { align: 'right' });

  y += 8.5;
  const passengersList =
    booking.passengers.length > 0
      ? booking.passengers
      : booking.seats.map((s) => ({
          fullName: booking.contactName,
          phone: booking.contactPhone,
          seatNumber: s,
          baggageKg: 25,
          idNumber: '',
        }));

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  for (const p of passengersList) {
    doc.setTextColor(15, 23, 42);
    doc.text(sanitizePdfText(p.fullName), margin + 3, y + 6.5);
    doc.setFont('courier', 'normal');
    doc.setFontSize(8.2);
    doc.text(sanitizePdfText(p.phone), margin + 72, y + 6.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.text(sanitizePdfText(p.idNumber?.trim() || '-'), margin + 114, y + 6.5);
    doc.setFont('courier', 'bold');
    doc.text(String(p.seatNumber), margin + 148, y + 6.5, { align: 'right' });
    doc.text(`${p.baggageKg} kg`, pageWidth - margin - 3, y + 6.5, { align: 'right' });

    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y + 9.5, pageWidth - margin, y + 9.5);
    y += 9.5;
  }

  // Fare Breakdown Card
  y += 10;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(11, 31, 58);
  doc.text(sanitizePdfText('Détail du paiement'), margin, y);

  y += 5;
  const boxX = margin;
  const boxW = contentWidth;
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(boxX, y, boxW, booking.discountCdf > 0 || booking.baggageFeeCdf > 0 ? 48 : 36, 2.5, 2.5, 'S');

  let fy = y + 8;
  const drawMoneyRow = (label: string, amountText: string, bold = false, rgb: [number, number, number] = [51, 65, 85]) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(bold ? 10.5 : 9);
    doc.setTextColor(...rgb);
    doc.text(sanitizePdfText(label), boxX + 5, fy);
    doc.setFont('courier', bold ? 'bold' : 'normal');
    doc.text(sanitizePdfText(amountText), boxX + boxW - 5, fy, { align: 'right' });
    fy += bold ? 8 : 6.5;
  };

  drawMoneyRow(
    `Sous-total billet(s) (${booking.seats.length} place${booking.seats.length > 1 ? 's' : ''})`,
    formatMoney(booking.subtotalCdf, currency)
  );
  if (booking.discountCdf > 0) {
    drawMoneyRow('Remise aller-retour (5 %)', `-${formatMoney(booking.discountCdf, currency)}`, false, [4, 120, 87]);
  }
  if (booking.baggageFeeCdf > 0) {
    drawMoneyRow('Excédent bagages (> 50 kg)', formatMoney(booking.baggageFeeCdf, currency), false, [180, 83, 9]);
  }
  drawMoneyRow(
    `Frais ${PAYMENT_METHOD_LABELS[booking.paymentMethod]}`,
    formatMoney(booking.gatewayFeeCdf, currency)
  );

  doc.setDrawColor(203, 213, 225);
  doc.line(boxX + 5, fy - 3, boxX + boxW - 5, fy - 3);
  fy += 2.5;
  drawMoneyRow(`TOTAL RÉGLÉ (${currency})`, formatMoney(booking.totalCdf, currency), true, [11, 31, 58]);

  // Useful travel conditions
  const condY = Math.max(fy + 14, 198);
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, condY, contentWidth, 34, 2.5, 2.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(11, 31, 58);
  doc.text(sanitizePdfText('Conditions importantes de voyage'), margin + 5, condY + 8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  const notes = [
    '1. Présentez ce PDF (imprimé ou sur smartphone) et une pièce d\'identité valide 45 minutes avant le départ.',
    '2. Chaque siège donne droit à 50 kg de bagages en soute. Tout excédent est facturé 1 500 FC / kg.',
    `3. Billet modifiable en autonomie jusqu'au ${formatFrenchDate(booking.validUntil)} depuis la rubrique « Suivi » avec le code ${booking.reference}.`,
    '4. Service client STAR TRANS : Katanga +243 97 000 44 10  |  Kinshasa +243 81 000 55 20  |  contact@startrans-rdc.cd',
  ];
  notes.forEach((line, idx) => {
    doc.text(sanitizePdfText(line), margin + 5, condY + 14.5 + idx * 5);
  });

  // Footer
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, 276, pageWidth - margin, 276);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    sanitizePdfText('STAR TRANS RDC - Lubumbashi · Kolwezi · Likasi · Fungurume · Kasumbalesa · Kinshasa · Matadi'),
    margin,
    282
  );
  doc.text(
    sanitizePdfText(`Document généré le ${new Date().toLocaleDateString('fr-FR')} - Démonstration commerciale`),
    pageWidth - margin,
    282,
    { align: 'right' }
  );

  return doc;
}

export function downloadBookingPdf(booking: BookingItem, currency: Currency): string {
  const filename = buildBookingPdfFilename(booking);
  const doc = createBookingPdfDocument(booking, currency);
  doc.save(filename);
  return filename;
}

export async function shareBookingPdf(
  booking: BookingItem,
  currency: Currency
): Promise<'shared' | 'downloaded' | 'copied'> {
  const filename = buildBookingPdfFilename(booking);
  const summary = buildShareableSummaryText(booking, currency);
  const doc = createBookingPdfDocument(booking, currency);
  const blob = doc.output('blob');

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      const file = new File([blob], filename, { type: 'application/pdf' });
      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `STAR TRANS — Billet ${booking.reference}`,
          text: summary,
          files: [file],
        });
        return 'shared';
      }
      await navigator.share({
        title: `STAR TRANS — Billet ${booking.reference}`,
        text: summary,
      });
      doc.save(filename);
      return 'shared';
    } catch (err) {
      // If user cancels share sheet, don't force download
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'copied';
      }
    }
  }

  // Fallback for desktop browsers without Web Share file support: download PDF & copy text
  doc.save(filename);
  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(summary);
      return 'copied';
    } catch {
      return 'downloaded';
    }
  }
  return 'downloaded';
}
