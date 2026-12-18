import React, { useState } from 'react';
import { ArrowLeft, Mail, ShieldCheck, UserPlus, X } from 'lucide-react';
import { apiFetch } from '../utils/api';

interface CreateUserOtpModalProps {
  role: 'ADMIN' | 'MANAGER';
  isLight: boolean;
  cardBg: string;
  subText: string;
  inputCls: string;
  onClose: () => void;
  onSuccess: (msg: string) => void;
}

export const CreateUserOtpModal: React.FC<CreateUserOtpModalProps> = ({
  role,
  isLight,
  cardBg,
  subText,
  inputCls,
  onClose,
  onSuccess,
}) => {
  const isAdmin = role === 'ADMIN';
  const accentBtn = isAdmin
    ? 'bg-emerald-500 hover:bg-emerald-400 text-black'
    : 'bg-sky-500 hover:bg-sky-400 text-black';

  const [step, setStep] = useState<'DETAILS' | 'OTP'>('DETAILS');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('India');
  const [password, setPassword] = useState('');
  const [accountRole, setAccountRole] = useState<'TRADER' | 'MANAGER'>('TRADER');
  const [demoBalance, setDemoBalance] = useState('10000');
  const [realBalance, setRealBalance] = useState('0');
  const [vipLevel, setVipLevel] = useState<'STANDARD' | 'PRO' | 'VIP'>('STANDARD');
  const [kycVerified, setKycVerified] = useState(false);

  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const sendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ ok: boolean; message: string }>('/api/auth/request-otp', {
        method: 'POST',
        body: JSON.stringify({
          email,
          password,
          name,
          country,
          phone,
        }),
      });
      setStep('OTP');
      setInfo(res.message || `6-digit OTP sent to ${email}`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const verifyAndCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await apiFetch('/api/desk/users/verify-create', {
        method: 'POST',
        body: JSON.stringify({
          email,
          otp,
          role: isAdmin ? accountRole : 'TRADER',
          phone,
          country,
          demoBalance: Number(demoBalance) || 10000,
          realBalance: Number(realBalance) || 0,
          vipLevel,
          kycVerified,
        }),
      });
      onSuccess(`OTP verified & created ${isAdmin ? accountRole : 'TRADER'} account for ${email}.`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
      <div className={`border rounded-3xl max-w-lg w-full max-h-[90dvh] overflow-y-auto shadow-2xl ${cardBg}`}>
        {/* Modal Header */}
        <div
          className={`px-6 py-4 border-b flex items-center justify-between sticky top-0 z-10 ${
            isLight ? 'bg-white border-slate-200' : 'bg-[#161a26] border-[#262c3e]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                isAdmin ? 'bg-emerald-500/15 text-emerald-400' : 'bg-sky-500/15 text-sky-400'
              }`}
            >
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black">
                {step === 'DETAILS' ? 'Create Customer Account (OTP Required)' : 'Verify Customer Email OTP'}
              </h3>
              <p className={`text-[11px] ${subText}`}>
                {step === 'DETAILS'
                  ? 'Step 1 of 2: Enter details & send 6-digit OTP to customer'
                  : 'Step 2 of 2: Enter the 6-digit OTP shared by the customer'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-white/10 text-gray-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs font-bold text-rose-400">
              {error}
            </div>
          )}
          {info && (
            <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs font-bold text-emerald-400">
              {info}
            </div>
          )}

          {step === 'DETAILS' ? (
            <form onSubmit={sendOtp} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={`block text-[11px] mb-1 ${subText}`}>Full Name *</label>
                  <input
                    required
                    placeholder="Customer Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={`${inputCls} w-full`}
                  />
                </div>
                <div>
                  <label className={`block text-[11px] mb-1 ${subText}`}>Mobile Number *</label>
                  <input
                    required
                    type="tel"
                    placeholder="+91 98765 43210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className={`${inputCls} w-full`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={`block text-[11px] mb-1 ${subText}`}>Email Address *</label>
                  <input
                    required
                    type="email"
                    placeholder="customer@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={`${inputCls} w-full`}
                  />
                </div>
                <div>
                  <label className={`block text-[11px] mb-1 ${subText}`}>Country</label>
                  <input
                    placeholder="India"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className={`${inputCls} w-full`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={`block text-[11px] mb-1 ${subText}`}>Account Password (min 6 chars) *</label>
                  <input
                    required
                    minLength={6}
                    placeholder="Set password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`${inputCls} w-full`}
                  />
                </div>
                <div>
                  <label className={`block text-[11px] mb-1 ${subText}`}>VIP Tier</label>
                  <select
                    value={vipLevel}
                    onChange={(e) => setVipLevel(e.target.value as any)}
                    className={`${inputCls} w-full`}
                  >
                    <option value="STANDARD">STANDARD</option>
                    <option value="PRO">PRO</option>
                    <option value="VIP">VIP</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={`block text-[11px] mb-1 ${subText}`}>Initial Demo Balance ($)</label>
                  <input
                    type="number"
                    min={0}
                    value={demoBalance}
                    onChange={(e) => setDemoBalance(e.target.value)}
                    className={`${inputCls} w-full`}
                  />
                </div>
                <div>
                  <label className={`block text-[11px] mb-1 ${subText}`}>Initial Real Balance ($)</label>
                  <input
                    type="number"
                    min={0}
                    value={realBalance}
                    onChange={(e) => setRealBalance(e.target.value)}
                    className={`${inputCls} w-full`}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                {isAdmin && (
                  <select
                    value={accountRole}
                    onChange={(e) => setAccountRole(e.target.value as any)}
                    className={inputCls}
                  >
                    <option value="TRADER">Role: TRADER</option>
                    <option value="MANAGER">Role: MANAGER</option>
                  </select>
                )}
                <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={kycVerified}
                    onChange={(e) => setKycVerified(e.target.checked)}
                  />
                  Pre-Verify KYC
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl bg-slate-600/20 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className={`flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-black transition disabled:opacity-50 ${accentBtn}`}
                >
                  <Mail className="w-3.5 h-3.5" />
                  {loading ? 'Sending OTP...' : 'Send Customer OTP →'}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={verifyAndCreate} className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-black/20 text-xs space-y-1">
                <div>Customer: <strong>{name}</strong> ({email})</div>
                <div>Mobile: <strong className="font-mono">{phone}</strong> • Country: <strong>{country}</strong></div>
              </div>

              <div>
                <label className={`block text-xs font-bold mb-1.5 ${subText}`}>
                  Enter 6-Digit OTP Shared by Customer
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  placeholder="123456"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  className={`${inputCls} w-full text-center text-xl font-mono tracking-[0.45em] py-3`}
                />
              </div>

              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => setStep('DETAILS')}
                  className="flex items-center gap-1 text-gray-400 hover:text-white font-bold"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Edit Details
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => sendOtp()}
                  className="text-emerald-400 font-bold hover:underline"
                >
                  Resend OTP
                </button>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl bg-slate-600/20 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className={`flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-black transition disabled:opacity-50 ${accentBtn}`}
                >
                  <ShieldCheck className="w-4 h-4" />
                  {loading ? 'Verifying...' : 'Verify OTP & Create Account'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
