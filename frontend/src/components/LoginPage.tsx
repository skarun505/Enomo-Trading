import React, { useState } from 'react';
import { ShieldCheck, BookOpen, ArrowRight, ArrowLeft, Lock } from 'lucide-react';
import { apiFetch, setStoredToken } from '../utils/api';
import { UserAccount } from '../types';
import { EnomoLogo } from './EnomoLogo';

interface LoginPageProps {
  initialMode?: 'LOGIN' | 'REGISTER';
  portalType?: 'TRADER' | 'MANAGER' | 'ADMIN';
  onBackToSite?: () => void;
  onSuccess: (user: UserAccount) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  initialMode = 'LOGIN',
  portalType = 'TRADER',
  onBackToSite,
  onSuccess,
}) => {
  const [mode, setMode] = useState<'LOGIN' | 'REGISTER'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [country, setCountry] = useState('International');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint = mode === 'LOGIN' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        mode === 'LOGIN' ? { email, password } : { email, password, name, country };
      const res = await apiFetch<{ token: string; user: UserAccount }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (portalType === 'ADMIN' && res.user.role !== 'ADMIN') {
        throw new Error('Access denied: Super Admin credentials required for /admin.');
      }
      if (portalType === 'MANAGER' && res.user.role !== 'MANAGER' && res.user.role !== 'ADMIN') {
        throw new Error('Access denied: Desk Manager credentials required for /manager.');
      }
      setStoredToken(res.token);
      onSuccess(res.user);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0f17] flex flex-col items-center justify-center p-4">
      {onBackToSite && (
        <div className="max-w-4xl w-full mb-4">
          <button
            onClick={onBackToSite}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Enomo Forex Website
          </button>
        </div>
      )}

      <div className="max-w-4xl w-full grid md:grid-cols-2 bg-[#121824] border border-[#1f293a] rounded-2xl overflow-hidden shadow-2xl">
        {/* Left: Brand & Value */}
        <div className="p-8 bg-gradient-to-br from-[#141c2c] to-[#0d121c] flex flex-col justify-between border-b md:border-b-0 md:border-r border-[#1f293a]">
          <div>
            <div className="mb-6">
              <EnomoLogo
                size={40}
                subtitle={
                  portalType === 'ADMIN'
                    ? 'Super Admin Portal'
                    : portalType === 'MANAGER'
                    ? 'Desk Manager Portal'
                    : 'Spot FX & CFD Client Portal'
                }
              />
            </div>

            <h2 className="text-2xl font-semibold text-white leading-snug mb-3">
              {portalType === 'ADMIN'
                ? 'Super Admin Control Center'
                : portalType === 'MANAGER'
                ? 'Brokerage Desk Manager Portal'
                : 'Institutional Spot Forex, Simplified for Every Trader.'}
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed mb-6">
              Access tight Bid/Ask spreads, transparent margin &amp; pip previews, Stop-Loss /
              Take-Profit protection, and full P&amp;L analytics across desktop and mobile.
            </p>

            <div className="space-y-3 text-xs text-slate-300">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#0ecb81] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-white">Pre-Trade Risk Preview:</strong> Know your exact
                  pip value, required margin, and dollar risk before opening a position.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <BookOpen className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-white">$10,000 Demo &amp; Live Accounts:</strong> Practice
                  risk-free or switch seamlessly to Live trading.
                </span>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-[#1f293a] flex items-center gap-2 text-[11px] text-slate-500">
            <Lock className="w-3.5 h-3.5 text-slate-400" />
            Protected with salted scrypt encryption &amp; HMAC session tokens.
          </div>
        </div>

        {/* Right: Auth Form */}
        <div className="p-8 flex flex-col justify-center">
          {portalType === 'TRADER' ? (
            <div className="flex gap-2 mb-6 bg-[#0b0f17] p-1 rounded-xl border border-[#1f293a]">
              <button
                type="button"
                onClick={() => {
                  setMode('LOGIN');
                  setError(null);
                }}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition ${
                  mode === 'LOGIN' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('REGISTER');
                  setError(null);
                }}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition ${
                  mode === 'REGISTER' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Create Account
              </button>
            </div>
          ) : (
            <div className="mb-6">
              <div className="text-xs font-bold uppercase tracking-wider text-amber-400">
                {portalType} AUTHENTICATION
              </div>
              <h3 className="text-lg font-bold text-white mt-0.5">
                Sign in to {portalType === 'ADMIN' ? 'Super Admin' : 'Desk Manager'} Dashboard
              </h3>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'REGISTER' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Morgan"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#0b0f17] border border-[#243047] text-sm text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Country</label>
                  <input
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#0b0f17] border border-[#243047] text-sm text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Email Address</label>
              <input
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0b0f17] border border-[#243047] text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Password</label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#0b0f17] border border-[#243047] text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-400">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2 transition"
            >
              {loading
                ? 'Authenticating...'
                : mode === 'LOGIN'
                ? 'Sign In to Enomo Forex'
                : 'Open $10,000 Demo Account'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
