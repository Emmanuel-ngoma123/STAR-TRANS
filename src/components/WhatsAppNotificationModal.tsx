import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCheck,
  ChevronLeft,
  Copy,
  FileText,
  MessageCircle,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { BookingItem, Currency } from '../types';
import { isValidDrcPhone } from '../utils/finance';
import {
  buildWhatsAppMessage,
  buildWhatsAppPaymentRef,
  formatCurrentClockTime,
  formatWhatsAppCompactAmount,
  type WhatsAppTemplateMode,
} from '../utils/whatsapp';

interface WhatsAppNotificationPanelProps {
  booking: BookingItem;
  currency: Currency;
  alreadySentAt?: string;
  onSent: (bookingId: string, phone: string, mode: WhatsAppTemplateMode, sentAt: string) => void;
  onClose?: () => void;
  isModal?: boolean;
}

type SendStage = 'idle' | 'sending' | 'delivered' | 'read';

export function WhatsAppNotificationPanel({
  booking,
  currency,
  alreadySentAt,
  onSent,
  onClose,
  isModal = false,
}: WhatsAppNotificationPanelProps) {
  const [phone, setPhone] = useState<string>(booking.contactPhone);
  const [mode, setMode] = useState<WhatsAppTemplateMode>('payment');
  const [stage, setStage] = useState<SendStage>(alreadySentAt ? 'read' : 'idle');
  const [sentTime, setSentTime] = useState<string>(alreadySentAt || formatCurrentClockTime());
  const [copied, setCopied] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPhone(booking.contactPhone);
    setStage(alreadySentAt ? 'read' : 'idle');
    setSentTime(alreadySentAt || formatCurrentClockTime());
    setError(null);
  }, [booking.id, booking.contactPhone, alreadySentAt]);

  const paymentRef = useMemo(() => buildWhatsAppPaymentRef(booking), [booking]);
  const amountCompact = useMemo(
    () => formatWhatsAppCompactAmount(booking.totalCdf, currency),
    [booking.totalCdf, currency]
  );
  const fullMessageText = useMemo(
    () => buildWhatsAppMessage(booking, mode, currency),
    [booking, mode, currency]
  );

  const handleSimulateSend = () => {
    if (!isValidDrcPhone(phone)) {
      setError('Veuillez saisir un numéro WhatsApp RDC valide (ex. +243 97 123 45 67).');
      return;
    }
    setError(null);
    const nowLabel = formatCurrentClockTime();
    setStage('sending');
    setSentTime(nowLabel);

    window.setTimeout(() => {
      setStage('delivered');
    }, 650);

    window.setTimeout(() => {
      setStage('read');
      onSent(booking.id, phone.trim(), mode, nowLabel);
    }, 1450);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullMessageText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const content = (
    <div
      className={`bg-white border border-slate-200 rounded-xl overflow-hidden ${
        isModal ? 'max-w-[920px] w-full shadow-2xl max-h-[92vh] overflow-y-auto' : ''
      }`}
    >
      {/* Top Bar */}
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4 bg-white">
        <div className="flex items-center gap-2.5">
          <MessageCircle className="w-5 h-5 text-[#16A34A] shrink-0" />
          <div>
            <h2 className="font-display text-base font-bold text-[#0B1F3A]">
              Simulation de confirmation WhatsApp
            </h2>
            <p className="text-xs text-slate-500">
              Modèle officiel STAR TRANS · Billet {booking.reference}
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fenêtre WhatsApp"
            className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Controls Column */}
        <div className="lg:col-span-6 space-y-5">
          <div className="space-y-1.5">
            <label htmlFor={`wa-phone-${booking.id}`} className="block text-xs font-semibold text-slate-700">
              Numéro WhatsApp du passager
            </label>
            <input
              id={`wa-phone-${booking.id}`}
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+243 97 123 45 67"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm font-mono text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
            />
            {error && (
              <p role="alert" className="text-xs text-red-700 font-medium">
                {error}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-700">Modèle de notification</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setMode('payment');
                  if (stage === 'read' && !alreadySentAt) setStage('idle');
                }}
                className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                  mode === 'payment'
                    ? 'border-[#0B1F3A] bg-slate-50'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="text-xs font-semibold text-[#0B1F3A]">Reçu paiement</div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Format court avec montant, STAR TRANS &amp; référence
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode('complete');
                  if (stage === 'read' && !alreadySentAt) setStage('idle');
                }}
                className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                  mode === 'complete'
                    ? 'border-[#0B1F3A] bg-slate-50'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="text-xs font-semibold text-[#0B1F3A]">Confirmation complète</div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Trajet, horaire, sièges, validité 7 jours &amp; reçu
                </div>
              </button>
            </div>
          </div>

          {/* Delivery Status Feedback */}
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">État de la notification</span>
              <span className="font-mono text-slate-600 tabular-nums">
                {stage === 'idle' && 'Prêt à envoyer'}
                {stage === 'sending' && 'Envoi en cours...'}
                {stage === 'delivered' && `Distribué · ${sentTime}`}
                {stage === 'read' && `Lu par le passager · ${sentTime}`}
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Simulation locale d’API WhatsApp Business — aucun message externe réel n’est facturé ni envoyé.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={stage === 'sending'}
              onClick={handleSimulateSend}
              className="px-4 py-2.5 bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-sm font-semibold rounded-lg inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {stage === 'sending'
                ? 'Envoi en cours...'
                : stage === 'read'
                ? 'Renvoyer la simulation'
                : 'Simuler l’envoi WhatsApp'}
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="px-3.5 py-2.5 border border-slate-300 bg-white hover:bg-slate-50 text-[#0B1F3A] text-sm font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Message copié' : 'Copier'}
            </button>
          </div>
        </div>

        {/* Authentic WhatsApp Business Phone Preview Column */}
        <div className="lg:col-span-6 flex justify-center">
          <div className="w-full max-w-[356px] rounded-[28px] border-[6px] border-[#0F172A] bg-[#EFEAE2] overflow-hidden shadow-lg">
            {/* WhatsApp Top Header */}
            <div className="bg-white/95 border-b border-slate-200 px-3 py-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <ChevronLeft className="w-5 h-5 text-[#0F172A] shrink-0" />
                <div className="w-8 h-8 rounded-full bg-[#0B1F3A] text-amber-300 font-display text-xs font-bold flex items-center justify-center shrink-0">
                  ST
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#0F172A] truncate flex items-center gap-1">
                    STAR TRANS
                    <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                  </div>
                  <div className="text-[10px] text-slate-500 truncate">Compte professionnel</div>
                </div>
              </div>
              <span className="text-[10px] font-mono text-slate-500 shrink-0 tabular-nums">
                {sentTime}
              </span>
            </div>

            {/* Chat Canvas */}
            <div className="p-3.5 space-y-3 min-h-[340px] bg-[#EFEAE2] flex flex-col justify-between">
              <div className="space-y-2.5">
                {/* Meta system banner */}
                <div className="mx-auto max-w-[270px] bg-[#D9FDD3] text-[#1E3A2F] text-[10px] leading-snug text-center px-3 py-1.5 rounded-lg">
                  Ce compte professionnel utilise un service sécurisé pour envoyer vos confirmations STAR TRANS.
                </div>

                {/* Business Profile Card (echoing reference layout) */}
                <div className="bg-white rounded-xl p-3 text-center shadow-sm border border-black/5 space-y-1.5">
                  <div className="w-11 h-11 mx-auto rounded-full bg-[#0B1F3A] text-amber-300 font-display text-sm font-bold flex items-center justify-center">
                    ST
                  </div>
                  <div className="text-xs font-bold text-[#0F172A]">STAR TRANS</div>
                  <div className="text-[10px] text-slate-500">
                    Compte professionnel · Billetterie RDC
                  </div>
                  <div className="pt-1 text-[10px] font-mono text-slate-600">
                    Destinataire : {phone || '+243 ...'}
                  </div>
                </div>

                {/* Date Divider */}
                <div className="flex justify-center">
                  <span className="bg-white/90 text-slate-600 text-[10px] font-medium px-2.5 py-0.5 rounded-md shadow-xs">
                    Aujourd’hui
                  </span>
                </div>

                {/* Notification Bubble (matching screenshot structure, STAR TRANS only) */}
                <div className="relative max-w-[92%] bg-white rounded-xl rounded-tl-xs px-3.5 py-2.5 shadow-sm border border-black/5 text-[12.5px] leading-[1.45] text-[#111B21]">
                  <div className="font-semibold flex items-center gap-1.5 text-[#111B21]">
                    <span
                      aria-hidden="true"
                      className="inline-flex items-center justify-center w-4 h-4 rounded-sm bg-[#16A34A] text-white text-[10px] font-bold"
                    >
                      ✓
                    </span>
                    <span>
                      {mode === 'payment'
                        ? 'Paiement réussi'
                        : 'Paiement réussi — Réservation confirmée'}
                    </span>
                  </div>

                  <p className="mt-2">
                    Votre paiement de <strong className="font-semibold">{amountCompact}</strong> à{' '}
                    <strong className="font-semibold">
                      STAR TRANS {currency}
                    </strong>{' '}
                    a été effectué avec succès.
                  </p>

                  {mode === 'complete' && (
                    <div className="mt-2 pt-2 border-t border-slate-100 space-y-0.5 text-[11.5px] text-slate-700">
                      <div>
                        <span className="font-medium text-[#111B21]">Trajet :</span> {booking.routeLabel}
                      </div>
                      <div>
                        <span className="font-medium text-[#111B21]">Départ :</span>{' '}
                        {booking.date} à {booking.departureTime}
                      </div>
                      <div>
                        <span className="font-medium text-[#111B21]">Siège(s) :</span>{' '}
                        {booking.seats.join(', ')} ({booking.tripClass})
                      </div>
                      <div>
                        <span className="font-medium text-[#111B21]">Billet :</span> {booking.reference}
                      </div>
                    </div>
                  )}

                  <div className="mt-2.5 font-normal text-[#111B21] flex items-start gap-1.5">
                    <span>
                      Référence :{' '}
                      <span className="font-mono text-[11.5px]">{paymentRef}</span>
                    </span>
                  </div>

                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[10.5px] text-slate-500">
                      <FileText className="w-3.5 h-3.5 text-slate-400" />
                      Recu_{booking.reference}.pdf
                    </span>

                    <span className="inline-flex items-center gap-1 text-[10px] text-slate-500 tabular-nums shrink-0">
                      {sentTime}
                      {stage === 'idle' && <Check className="w-3 h-3 text-slate-400" />}
                      {stage === 'sending' && <Check className="w-3 h-3 text-slate-400" />}
                      {stage === 'delivered' && <CheckCheck className="w-3.5 h-3.5 text-slate-400" />}
                      {stage === 'read' && <CheckCheck className="w-3.5 h-3.5 text-[#0284C7]" />}
                    </span>
                  </div>
                </div>
              </div>

              {/* Quiet composer footer bar */}
              <div className="bg-white/95 rounded-full px-3 py-1.5 border border-slate-200 flex items-center justify-between text-[11px] text-slate-400 mt-2">
                <span>Notification automatique</span>
                <span className="font-mono text-[10px] text-[#0B1F3A]">STAR TRANS</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  if (!isModal) {
    return content;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Simulation d'envoi WhatsApp STAR TRANS"
      className="fixed inset-0 z-50 bg-[#061326]/65 backdrop-blur-xs p-4 flex items-center justify-center no-print"
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
    >
      {content}
    </div>
  );
}
