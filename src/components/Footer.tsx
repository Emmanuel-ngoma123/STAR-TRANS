import type { AppView } from '../types';

interface FooterProps {
  onNavigate: (view: AppView, anchor?: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="bg-[#0B1F3A] text-slate-300 mt-16 no-print">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-white/10">
          <div className="md:col-span-1 space-y-3">
            <div className="font-display text-xl font-bold text-white tracking-tight">
              STAR TRANS
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Transport interurbain de passagers, messagerie express et gestion de mobilité sur les grands axes de la RDC.
            </p>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="font-semibold text-white">Plateforme</div>
            <ul className="space-y-2 text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('booking')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Réserver un billet
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('track')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Suivi billet &amp; colis
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('proposal')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Étude Mulykap &amp; Proposition
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Espace Direction
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="font-semibold text-white">Agences principales</div>
            <ul className="space-y-2 text-slate-400">
              <li>Lubumbashi · Terminus Centre &amp; Luano</li>
              <li>Kolwezi · Terminus Baobab &amp; Mwangeji</li>
              <li>Likasi · Avenue du Chantier</li>
              <li>Kinshasa · Gare Victoire 2 &amp; Matadi</li>
            </ul>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="font-semibold text-white">Assistance &amp; Paiements</div>
            <ul className="space-y-2 text-slate-400 tabular-nums">
              <li>Katanga : +243 97 000 44 10</li>
              <li>Kinshasa : +243 81 000 55 20</li>
              <li>contact@startrans-rdc.cd</li>
              <li className="text-slate-300 pt-1">M-Pesa · Airtel Money · Orange Money · Visa</li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-400">
          <span>© 2026 STAR TRANS RDC. Prototype fonctionnel de démonstration commerciale.</span>
          <span>Paiements Mobile Money et cartes simulés à des fins de présentation.</span>
        </div>
      </div>
    </footer>
  );
}
