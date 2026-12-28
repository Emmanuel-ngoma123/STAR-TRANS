import { ArrowRight, Check, Printer } from 'lucide-react';
import type { AppView } from '../types';
import {
  ARCHITECTURE_LAYERS,
  COMPARISON_MATRIX,
  MULYKAP_AUDIT_SECTIONS,
  ROADMAP_PHASES,
} from '../data/seed';

interface ProposalViewProps {
  onNavigate: (view: AppView) => void;
}

export function ProposalView({ onNavigate }: ProposalViewProps) {
  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-14 print-only-full">
      {/* Executive Cover Header */}
      <section className="bg-[#0B1F3A] text-white rounded-xl p-8 sm:p-10 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs font-medium text-amber-300 tracking-wide">
            Dossier de Proposition Digitale · Présenté à la Direction Générale de STAR TRANS
          </p>
          <button
            type="button"
            onClick={() => window.print()}
            className="no-print px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold text-white inline-flex items-center gap-2 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Imprimer / Exporter PDF
          </button>
        </div>

        <h1 className="font-display text-3xl sm:text-4xl font-bold leading-tight tracking-tight max-w-3xl">
          Audit de MULYKAP SARL &amp; conception de l’écosystème digital STAR TRANS
        </h1>
        <p className="text-sm sm:text-base text-slate-300 max-w-3xl leading-relaxed">
          Étude approfondie de la plateforme de référence <span className="font-mono text-white">mulykap-sarl.net</span> (billetterie, fret, agences, paiements MaxiCash/Mobile Money) et proposition d’une architecture plus moderne, rentable et évolutive adaptée au transport routier en République Démocratique du Congo.
        </p>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-5 border-t border-white/15">
          <div>
            <div className="font-mono text-xl font-bold text-white">+18 à 25 %</div>
            <div className="text-xs text-slate-300 mt-0.5">Remplissage moyen ciblé via vente 24h/7j</div>
          </div>
          <div>
            <div className="font-mono text-xl font-bold text-white">-35 %</div>
            <div className="text-xs text-slate-300 mt-0.5">Charge call-center grâce au report en ligne</div>
          </div>
          <div>
            <div className="font-mono text-xl font-bold text-white">0 %</div>
            <div className="text-xs text-slate-300 mt-0.5">Risque de double vente entre guichet &amp; web</div>
          </div>
          <div>
            <div className="font-mono text-xl font-bold text-white">6 sem.</div>
            <div className="text-xs text-slate-300 mt-0.5">Mise en service du MVP billetterie &amp; KPIs</div>
          </div>
        </div>
      </section>

      {/* 1. Audit de Mulykap */}
      <section className="space-y-5">
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl font-bold text-[#0B1F3A]">
            01. Analyse approfondie de mulykap-sarl.net
          </h2>
          <p className="text-sm text-slate-600 max-w-3xl">
            Mulykap SARL est un acteur majeur du Grand-Katanga (Lubumbashi, Kolwezi, Likasi, Fungurume, Kasumbalesa) avec une flotte climatisée importante et une billetterie en ligne opérationnelle. L’audit ci-dessous distingue les acquis fonctionnels et les marges de progression exploitables par STAR TRANS.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3.5 px-5 w-[22%]">Rubrique analysée</th>
                <th className="py-3.5 px-4 w-[39%]">Fonctionnalités existantes constatées</th>
                <th className="py-3.5 px-5 w-[39%]">Insuffisances &amp; opportunités pour STAR TRANS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm align-top">
              {MULYKAP_AUDIT_SECTIONS.map((row) => (
                <tr key={row.rubrique}>
                  <td className="py-4 px-5 font-semibold text-[#0B1F3A]">{row.rubrique}</td>
                  <td className="py-4 px-4 text-slate-700 leading-relaxed">{row.constat}</td>
                  <td className="py-4 px-5 text-slate-700 leading-relaxed">{row.limite}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 2. Benchmark Matrix */}
      <section className="space-y-5">
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl font-bold text-[#0B1F3A]">
            02. Positionnement comparatif : MULYKAP vs STAR TRANS
          </h2>
          <p className="text-sm text-slate-600">
            Comment STAR TRANS dépasse l’offre actuelle en confort d’achat, maîtrise des coûts et pilotage de direction.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3.5 px-5 w-[30%]">Critère</th>
                <th className="py-3.5 px-4 w-[32%]">MULYKAP SARL (Référence observée)</th>
                <th className="py-3.5 px-5 w-[38%] text-[#0B1F3A]">Solution STAR TRANS proposée</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {COMPARISON_MATRIX.map((row) => (
                <tr key={row.critere} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-5 font-semibold text-[#0B1F3A]">{row.critere}</td>
                  <td className="py-3.5 px-4 text-slate-600">{row.mulykap}</td>
                  <td className="py-3.5 px-5 font-semibold text-emerald-800">{row.startrans}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. Architecture Technique */}
      <section className="space-y-5">
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl font-bold text-[#0B1F3A]">
            03. Architecture technique cible (adaptée à la RDC)
          </h2>
          <p className="text-sm text-slate-600 max-w-3xl">
            Pensée pour rester fluide sur les réseaux mobiles 3G/4G intermittents, résister aux pannes d’un opérateur de paiement unique et sécuriser la caisse de la compagnie.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ARCHITECTURE_LAYERS.map((item) => (
            <article key={item.layer} className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
              <div className="text-xs font-mono text-[#B45309] font-semibold">{item.tech}</div>
              <h3 className="font-display text-lg font-bold text-[#0B1F3A]">{item.layer}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{item.role}</p>
            </article>
          ))}
        </div>
      </section>

      {/* 4. Feuille de route & Valeur commerciale */}
      <section className="space-y-5">
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl font-bold text-[#0B1F3A]">
            04. Feuille de route de déploiement &amp; modèle de valeur
          </h2>
          <p className="text-sm text-slate-600">
            Un déploiement progressif qui génère des encaissements digitaux dès la 6e semaine sans perturber l’activité des guichets existants.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {ROADMAP_PHASES.map((phase) => (
            <article key={phase.phase} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="pb-3 border-b border-slate-100">
                <div className="text-xs font-mono text-slate-500">{phase.duration}</div>
                <h3 className="font-display text-base font-bold text-[#0B1F3A] mt-0.5">
                  {phase.phase}
                </h3>
              </div>
              <ul className="space-y-2.5 text-sm text-slate-700">
                {phase.deliverables.map((d) => (
                  <li key={d} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>

        <div className="bg-slate-100 border border-slate-200 rounded-xl p-6 space-y-3">
          <h3 className="font-display text-lg font-bold text-[#0B1F3A]">
            Proposition de valeur commerciale pour la direction
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-slate-700">
            <div>
              <div className="font-semibold text-[#0B1F3A] mb-1">Revenus additionnels directs</div>
              <p className="text-slate-600 leading-relaxed">
                Vente continue 24h/7j, vente incitative de classes Confort+/VIP, suppléments bagages transparents (&gt;50 kg) et fidélisation Corporate B2B (entreprises minières et PME).
              </p>
            </div>
            <div>
              <div className="font-semibold text-[#0B1F3A] mb-1">Contrôle financier &amp; anti-fraude</div>
              <p className="text-slate-600 leading-relaxed">
                Chaque billet émis (web ou guichet) porte un QR code unique lié au manifeste et à la caisse. Les dépenses de carburant et maintenance sont suivies par véhicule.
              </p>
            </div>
            <div>
              <div className="font-semibold text-[#0B1F3A] mb-1">Formules d’accompagnement</div>
              <p className="text-slate-600 leading-relaxed">
                Mise en place clé en main (licence dédiée STAR TRANS + formation des guichetiers + maintenance évolutive) ou modèle hybride à faible coût initial indexé sur les billets en ligne.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Interactive Actions */}
      <div className="flex flex-wrap items-center gap-3 pt-2 no-print">
        <button
          type="button"
          onClick={() => onNavigate('booking')}
          className="px-5 py-2.5 bg-[#D97706] hover:bg-[#B45309] text-white text-sm font-semibold rounded-lg inline-flex items-center gap-2 cursor-pointer"
        >
          Tester le tunnel de réservation
          <ArrowRight className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => onNavigate('admin')}
          className="px-5 py-2.5 bg-[#0B1F3A] hover:bg-[#132F55] text-white text-sm font-semibold rounded-lg cursor-pointer"
        >
          Ouvrir le tableau de bord Direction
        </button>
      </div>
    </div>
  );
}
