import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { AppView } from '../types';

interface HeaderProps {
  currentView: AppView;
  onNavigate: (view: AppView, anchor?: string) => void;
}

const NAV_ITEMS: Array<{ label: string; view: AppView; anchor?: string }> = [
  { label: 'Réserver', view: 'booking' },
  { label: 'Itinéraires', view: 'home', anchor: 'itineraires' },
  { label: 'Suivi', view: 'track' },
  { label: 'Proposition', view: 'proposal' },
  { label: 'Direction', view: 'admin' },
];

export function Header({ currentView, onNavigate }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelect = (view: AppView, anchor?: string) => {
    setMobileOpen(false);
    onNavigate(view, anchor);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        <a
          href="#accueil"
          onClick={(e) => {
            e.preventDefault();
            handleSelect('home');
          }}
          className="font-display text-xl font-bold tracking-tight text-[#0B1F3A] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] rounded"
        >
          STAR TRANS
        </a>

        <nav
          aria-label="Navigation principale"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = currentView === item.view && !item.anchor;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleSelect(item.view, item.anchor)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] rounded ${
                  isActive
                    ? 'text-[#0B1F3A] font-semibold'
                    : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute left-0 right-0 -bottom-[21px] h-[2px] bg-[#D97706]" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleSelect('booking')}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#132F55] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] focus-visible:ring-offset-2"
          >
            Acheter un billet
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#0B1F3A] hover:bg-slate-100 transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleSelect(item.view, item.anchor)}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                currentView === item.view && !item.anchor
                  ? 'bg-slate-100 text-[#0B1F3A] font-semibold'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleSelect('booking')}
            className="w-full mt-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0B1F3A] rounded-lg cursor-pointer"
          >
            Acheter un billet
          </button>
        </div>
      )}
    </header>
  );
}
