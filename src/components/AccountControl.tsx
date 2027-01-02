import { useEffect, useRef, useState } from 'react';
import { Cloud, CloudOff, LogOut, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { arcadeAudio } from '../game/audio';

function GoogleGlyph() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export function AccountControl() {
  const { authReady, user, authBusy, authError, syncStatus, clearAuthError, signInWithGoogle, signOutUser } =
    useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setImgFailed(false);
  }, [user?.photoURL]);

  useEffect(() => {
    if (!menuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', onDocClick);
    return () => window.removeEventListener('mousedown', onDocClick);
  }, [menuOpen]);

  if (!authReady) {
    return (
      <div className="h-10 px-3 flex items-center gap-2 bg-slate-950/85 border border-slate-600/70 font-arcade-mono text-[10px] text-slate-400">
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
        AUTH
      </div>
    );
  }

  if (!user) {
    return (
      <div ref={rootRef} className="relative flex flex-col items-end">
        <button
          type="button"
          tabIndex={-1}
          disabled={authBusy}
          onClick={(e) => {
            e.currentTarget.blur();
            arcadeAudio.unlock();
            arcadeAudio.playMenuClick(false);
            void signInWithGoogle();
          }}
          className="h-10 px-3 flex items-center gap-2 bg-slate-950/90 border border-slate-400/80 hover:border-cyan-400 text-slate-100 font-arcade-mono text-[11px] font-bold tracking-wider cursor-pointer disabled:opacity-60 whitespace-nowrap"
          title="Sign in with Gmail / Google to sync your progress"
        >
          {authBusy ? <Loader2 className="w-4 h-4 animate-spin text-cyan-300" /> : <GoogleGlyph />}
          <span>{authBusy ? 'SIGNING IN...' : 'GMAIL LOGIN'}</span>
        </button>

        {authError && (
          <div
            role="alert"
            className="absolute top-11 right-0 z-40 w-64 p-2.5 bg-slate-950 border border-rose-500/80 text-rose-200 font-arcade-mono text-[10px] shadow-xl flex items-start justify-between gap-2"
          >
            <span>{authError}</span>
            <button
              type="button"
              onClick={clearAuthError}
              className="text-slate-400 hover:text-white cursor-pointer shrink-0"
              aria-label="Dismiss auth error"
            >
              ×
            </button>
          </div>
        )}
      </div>
    );
  }

  const label = (user.displayName || user.email?.split('@')[0] || 'PLAYER').toUpperCase();
  const initial = label.charAt(0) || 'P';

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        tabIndex={-1}
        aria-expanded={menuOpen}
        onClick={(e) => {
          e.currentTarget.blur();
          arcadeAudio.playMenuClick(false);
          setMenuOpen((prev) => !prev);
        }}
        className="h-10 pl-1.5 pr-3 flex items-center gap-2 bg-slate-950/90 border border-emerald-400/70 hover:border-cyan-400 text-slate-100 font-arcade-mono text-[11px] cursor-pointer max-w-[190px]"
      >
        {user.photoURL && !imgFailed ? (
          <img
            src={user.photoURL}
            alt={label}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-7 h-7 object-cover border border-emerald-400/60 shrink-0"
          />
        ) : (
          <div className="w-7 h-7 flex items-center justify-center bg-emerald-500/20 border border-emerald-400/60 text-emerald-300 font-black text-xs shrink-0">
            {initial}
          </div>
        )}
        <span className="truncate font-bold">{label}</span>
        {syncStatus === 'syncing' ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-300 shrink-0" />
        ) : syncStatus === 'error' ? (
          <CloudOff className="w-3.5 h-3.5 text-rose-400 shrink-0" />
        ) : (
          <Cloud className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
        )}
      </button>

      {menuOpen && (
        <div className="absolute top-11 right-0 z-40 w-64 p-3 bg-slate-950/95 border border-slate-500/80 shadow-[0_10px_28px_rgba(0,0,0,0.85)] flex flex-col gap-2.5">
          <div className="flex flex-col gap-0.5 border-b border-slate-700/80 pb-2">
            <span className="font-arcade-mono text-xs font-bold text-white truncate">
              {user.displayName || 'FIGHTER'}
            </span>
            <span className="font-arcade-mono text-[10px] text-slate-400 truncate">
              {user.email}
            </span>
            <span className="font-arcade-mono text-[10px] text-emerald-400 mt-1 flex items-center gap-1.5">
              {syncStatus === 'syncing' ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin text-amber-300" />
                  <span className="text-amber-300">Syncing cloud save...</span>
                </>
              ) : syncStatus === 'error' ? (
                <>
                  <CloudOff className="w-3 h-3 text-rose-400" />
                  <span className="text-rose-400">Local save active</span>
                </>
              ) : (
                <>
                  <Cloud className="w-3 h-3" />
                  <span>Cloud save synced</span>
                </>
              )}
            </span>
          </div>

          {authError && (
            <div className="font-arcade-mono text-[10px] text-rose-300 bg-rose-950/50 border border-rose-500/60 p-2">
              {authError}
            </div>
          )}

          <button
            type="button"
            disabled={authBusy}
            onClick={() => {
              arcadeAudio.playMenuClick(false);
              setMenuOpen(false);
              void signOutUser();
            }}
            className="w-full py-2 px-3 flex items-center justify-center gap-2 bg-slate-900 hover:bg-rose-600/90 border border-slate-600 hover:border-rose-400 text-slate-200 hover:text-white font-arcade-mono text-[11px] font-bold cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            SIGN OUT
          </button>
        </div>
      )}
    </div>
  );
}
