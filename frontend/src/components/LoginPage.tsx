import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react';
import { apiFetch, setStoredToken } from '../utils/api';
import { UserAccount } from '../types';
import { EnomoLogo } from './EnomoLogo';

interface LoginPageProps {
  initialMode?: 'LOGIN' | 'REGISTER';
  portalType?: 'TRADER' | 'MANAGER' | 'ADMIN';
  onBackToSite?: () => void;
  onSuccess: (user: UserAccount) => void;
}

const COUNTRIES = [
  'India',
  'United Arab Emirates',
  'United Kingdom',
  'United States',
  'Singapore',
  'Malaysia',
  'Indonesia',
  'Australia',
  'Canada',
  'Saudi Arabia',
  'Qatar',
  'Kuwait',
  'Oman',
  'Bahrain',
  'Germany',
  'France',
  'Switzerland',
  'Netherlands',
  'Spain',
  'Italy',
  'Japan',
  'South Korea',
  'Philippines',
  'Thailand',
  'Vietnam',
  'Nigeria',
  'South Africa',
  'Kenya',
  'Brazil',
  'Mexico',
  'Turkey',
  'International',
];

export const LoginPage: React.FC<LoginPageProps> = ({
  initialMode = 'LOGIN',
  portalType = 'TRADER',
  onBackToSite,
  onSuccess,
}) => {
  const [mode, setMode] = useState<'LOGIN' | 'REGISTER' | 'FORGOT'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('India');
  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      if (mode === 'LOGIN') {
        const res = await apiFetch<{ token: string; user: UserAccount }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        if (portalType === 'ADMIN' && res.user.role !== 'ADMIN') {
          throw new Error('Access denied: Super Admin credentials required for /admin.');
        }
        if (portalType === 'MANAGER' && res.user.role !== 'MANAGER' && res.user.role !== 'ADMIN') {
          throw new Error('Access denied: Desk Manager credentials required for /manager.');
        }
        setStoredToken(res.token);
        onSuccess(res.user);
      } else if (mode === 'FORGOT') {
        if (!otpStep) {
          const res = await apiFetch<{ message: string }>('/api/auth/forgot-password', {
            method: 'POST',
            body: JSON.stringify({ email }),
          });
          setOtpStep(true);
          setInfoMsg(res.message);
        } else {
          const res = await apiFetch<{ message: string }>('/api/auth/reset-password', {
            method: 'POST',
            body: JSON.stringify({ email, otp: otpCode, newPassword }),
          });
          setMode('LOGIN');
          setOtpStep(false);
          setOtpCode('');
          setNewPassword('');
          setInfoMsg(res.message);
        }
      } else if (!otpStep) {
        // Step 1: Request 6-digit Email OTP via Brevo
        const res = await apiFetch<{ ok: boolean; message: string }>('/api/auth/request-otp', {
          method: 'POST',
          body: JSON.stringify({ email, password, name, country, phone }),
        });
        setOtpStep(true);
        setInfoMsg(res.message);
      } else {
        // Step 2: Verify 6-digit OTP & create account
        const res = await apiFetch<{ token: string; user: UserAccount }>(
          '/api/auth/verify-register-otp',
          {
            method: 'POST',
            body: JSON.stringify({ email, otp: otpCode }),
          }
        );
        setStoredToken(res.token);
        onSuccess(res.user);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0f17] relative overflow-hidden flex flex-col items-center justify-center p-4">
      {/* Subtle Ambient Glow */}
      <div className="pointer-events-none absolute -top-40 -left-40 w-96 h-96 rounded-full bg-blue-600/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 w-96 h-96 rounded-full bg-[#0ecb81]/10 blur-3xl" />

      {onBackToSite && (
        <div className="max-w-4xl w-full mb-4 relative z-10">
          <button
            onClick={onBackToSite}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#121824] border border-[#1f293a] text-xs font-medium text-slate-300 hover:text-white hover:border-slate-500 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Enomo Forex Website
          </button>
        </div>
      )}

      <div className="relative z-10 max-w-4xl w-full grid md:grid-cols-12 bg-[#121824]/95 backdrop-blur border border-[#1f293a] rounded-3xl overflow-hidden shadow-2xl">
        {/* Left Brand Panel */}
        <div className="md:col-span-5 p-7 sm:p-8 bg-gradient-to-br from-[#162033] via-[#111827] to-[#0d121c] flex flex-col justify-between border-b md:border-b-0 md:border-r border-[#1f293a]">
          <div>
            <div className="mb-7">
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

            <h1 className="text-2xl font-bold text-white leading-snug mb-3">
              {portalType === 'ADMIN'
                ? 'Super Admin Control Center'
                : portalType === 'MANAGER'
                ? 'Brokerage Desk Manager'
                : 'Trade Global Currencies with Clarity.'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed mb-6">
              {portalType === 'TRADER'
                ? 'Access 19+ Spot FX & Gold pairs, live Bid/Ask spreads, pre-trade dollar risk previews, and instant Demo/Live switching.'
                : 'Manage trader KYC, deposit/withdrawal approvals, dealing exposure, and execution risk controls.'}
            </p>

            <div className="space-y-2.5 text-xs text-slate-300">
              {[
                '$10,000 Resettable Demo Account',
                'Up to 1:5000 Flexible Leverage',
                'Stop Loss, Take Profit & Margin Guard',
                '24/7 Desk Support & Fast Cashier',
              ].map((item) => (
                <div key={item} className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0ecb81] shrink-0" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-[#1f293a] flex items-center gap-2 text-[11px] text-slate-400">
            <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0" />
            <span>Encrypted with scrypt &amp; HMAC-SHA256</span>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="md:col-span-7 p-7 sm:p-9 flex flex-col justify-center">
          {portalType === 'TRADER' ? (
            <div className="flex gap-1.5 mb-6 bg-[#0b0f17] p-1 rounded-xl border border-[#1f293a]">
              <button
                type="button"
                onClick={() => {
                  setMode('LOGIN');
                  setError(null);
                }}
                className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition ${
                  mode === 'LOGIN'
                    ? 'bg-blue-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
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
                className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition ${
                  mode === 'REGISTER'
                    ? 'bg-[#0ecb81] text-slate-950 shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Create Free Account
              </button>
            </div>
          ) : (
            <div className="mb-6">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                {portalType} ACCESS
              </span>
              <h2 className="text-xl font-bold text-white mt-2">
                Sign in to {portalType === 'ADMIN' ? 'Super Admin' : 'Desk Manager'}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Enter your authorized desk credentials to continue.
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'FORGOT' ? (
              <div className="space-y-3">
                <div className="text-xs text-slate-300">
                  Reset your password using a 6-digit verification code sent to your email.
                </div>
                {!otpStep ? (
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      Registered Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                      <input
                        type="email"
                        required
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#0b0f17] border border-[#243047] text-sm text-white focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">
                        6-Digit Reset OTP
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={6}
                        placeholder="123456"
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl bg-[#0b0f17] border border-[#243047] text-center text-lg font-mono tracking-[0.4em] text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">
                        New Password (min 6 chars)
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          minLength={6}
                          placeholder="Enter new password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#0b0f17] border border-[#243047] text-sm text-white"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          className="absolute right-3 top-2.5 p-0.5 text-slate-400 hover:text-white"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </>
                )}
                <div className="flex justify-between text-xs pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('LOGIN');
                      setOtpStep(false);
                      setError(null);
                      setInfoMsg(null);
                    }}
                    className="text-slate-400 hover:text-white"
                  >
                    ← Back to Sign In
                  </button>
                </div>
              </div>
            ) : mode === 'REGISTER' && portalType === 'TRADER' && otpStep ? (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/25 text-xs text-blue-200">
                  We sent a 6-digit verification code to <strong>{email}</strong>.
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Enter 6-Digit Email OTP
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    placeholder="123456"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-[#0b0f17] border border-[#243047] text-center text-lg font-mono tracking-[0.4em] text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="flex justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setOtpStep(false);
                      setOtpCode('');
                      setError(null);
                    }}
                    className="text-slate-400 hover:text-white"
                  >
                    ← Change Email
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      setError(null);
                      try {
                        const res = await apiFetch<{ message: string }>('/api/auth/request-otp', {
                          method: 'POST',
                          body: JSON.stringify({ email, password, name, country, phone }),
                        });
                        setInfoMsg(res.message);
                      } catch (err: any) {
                        setError(err.message);
                      }
                    }}
                    className="text-[#0ecb81] font-semibold hover:underline"
                  >
                    Resend OTP
                  </button>
                </div>
              </div>
            ) : (
              <>
                {mode === 'REGISTER' && portalType === 'TRADER' && (
                  <>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1.5">
                          Full Name
                        </label>
                        <div className="relative">
                          <User className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                          <input
                            type="text"
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Alex Morgan"
                            className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#0b0f17] border border-[#243047] text-sm text-white focus:outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1.5">
                          Country
                        </label>
                        <div className="relative">
                          <Globe className="w-4 h-4 text-slate-500 absolute left-3 top-3 pointer-events-none" />
                          <select
                            value={country}
                            onChange={(e) => setCountry(e.target.value)}
                            className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#0b0f17] border border-[#243047] text-sm text-white focus:outline-none focus:border-blue-500"
                          >
                            {COUNTRIES.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1.5">
                        Mobile Number
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+91 98765 43210"
                          className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#0b0f17] border border-[#243047] text-sm text-white focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                    <input
                      type="email"
                      required
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#0b0f17] border border-[#243047] text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-medium text-slate-300">Password</label>
                    {mode === 'LOGIN' && portalType === 'TRADER' && (
                      <button
                        type="button"
                        onClick={() => {
                          setMode('FORGOT');
                          setOtpStep(false);
                          setError(null);
                          setInfoMsg(null);
                        }}
                        className="text-[11px] text-blue-400 hover:underline font-medium"
                      >
                        Forgot Password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#0b0f17] border border-[#243047] text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-2.5 p-0.5 text-slate-400 hover:text-white"
                      title={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </>
            )}

            {infoMsg && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300">
                {infoMsg}
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className={`w-full py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition disabled:opacity-50 ${
                mode === 'REGISTER' && portalType === 'TRADER'
                  ? 'bg-[#0ecb81] hover:bg-[#0bb874] text-slate-950'
                  : 'bg-blue-600 hover:bg-blue-500 text-white'
              }`}
            >
              {loading
                ? 'Please wait...'
                : mode === 'LOGIN'
                ? 'Sign In to Terminal'
                : mode === 'FORGOT'
                ? otpStep
                  ? 'Reset Password'
                  : 'Send Reset OTP'
                : otpStep
                ? 'Verify OTP & Open $10,000 Demo'
                : 'Send Email Verification OTP'}
              <ArrowRight className="w-4 h-4" />
            </button>

            {portalType === 'TRADER' && (
              <div className="text-center text-xs text-slate-400 pt-1">
                {mode === 'LOGIN' ? (
                  <>
                    Don&apos;t have an account?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('REGISTER');
                        setError(null);
                      }}
                      className="text-[#0ecb81] font-semibold hover:underline"
                    >
                      Create Free Demo Account
                    </button>
                  </>
                ) : (
                  <>
                    Already registered?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('LOGIN');
                        setError(null);
                      }}
                      className="text-blue-400 font-semibold hover:underline"
                    >
                      Sign In
                    </button>
                  </>
                )}
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};
