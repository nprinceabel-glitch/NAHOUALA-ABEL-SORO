import React from 'react';
import { RefreshCw, ShieldAlert, Wrench } from 'lucide-react';

interface AppErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  AppErrorBoundaryState
> {
  public declare props: Readonly<{ children: React.ReactNode }>;
  public state: AppErrorBoundaryState = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: unknown): AppErrorBoundaryState {
    const msg = error instanceof Error ? error.message : String(error || 'Erreur inattendue');
    return { hasError: true, errorMessage: msg };
  }

  componentDidCatch(error: unknown) {
    console.error('[GES-E-PRO] Erreur capturée au démarrage / rendu :', error);
  }

  private handleReload = () => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('_u', String(Date.now()));
      window.location.replace(url.toString());
    } catch {
      window.location.reload();
    }
  };

  private handleRepairCacheAndReload = async () => {
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister().catch(() => false)));
      }
      if ('caches' in window) {
        const names = await caches.keys();
        await Promise.all(names.map((n) => caches.delete(n).catch(() => false)));
      }
    } catch {
      // ignore cleanup failures
    }
    this.handleReload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-900 border border-amber-500/40 rounded-3xl p-6 text-center space-y-4 shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/20 text-amber-400 mx-auto flex items-center justify-center">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h1 className="text-lg font-black text-white">
            Récupération de l&apos;application GES-E-PRO
          </h1>
          <p className="text-xs text-slate-300 leading-relaxed">
            Un problème d&apos;affichage momentané s&apos;est produit. Vos données (membres, finances,
            paramètres) restent 100 % sauvegardées sur cet appareil.
          </p>
          {this.state.errorMessage && (
            <p className="text-[11px] font-mono text-amber-300/90 bg-slate-950/80 border border-slate-800 rounded-xl p-2.5 break-words">
              {this.state.errorMessage}
            </p>
          )}
          <div className="flex flex-col gap-2 pt-1">
            <button
              type="button"
              onClick={this.handleReload}
              className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Rouvrir l&apos;application</span>
            </button>
            <button
              type="button"
              onClick={this.handleRepairCacheAndReload}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <Wrench className="w-4 h-4 text-amber-400" />
              <span>Réparer le cache et recharger</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
