import React, { useState } from 'react';
import { FileText, X } from 'lucide-react';

export const LegalPagesModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [tab, setTab] = useState<'RISK' | 'TERMS' | 'PRIVACY'>('RISK');

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="max-w-2xl w-full max-h-[82vh] bg-[#111622] border border-[#1f293d] rounded-2xl overflow-hidden flex flex-col shadow-2xl">
        <div className="px-5 py-3.5 border-b border-[#1f293d] flex items-center justify-between bg-[#151b29]">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-blue-400" />
            <h2 className="text-sm font-bold text-white">Legal &amp; Risk Disclosures</h2>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 pt-2 border-b border-[#1f293d] flex gap-3 bg-[#0e131d]">
          {[
            { id: 'RISK', label: 'Risk Disclosure' },
            { id: 'TERMS', label: 'Terms of Service' },
            { id: 'PRIVACY', label: 'Privacy Policy' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as any)}
              className={`py-2 text-xs font-semibold border-b-2 transition ${
                tab === t.id ? 'border-blue-500 text-white' : 'border-transparent text-slate-400'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="p-5 overflow-y-auto text-xs text-slate-300 leading-relaxed space-y-3">
          {tab === 'RISK' && (
            <>
              <p className="font-semibold text-amber-300">
                High Risk Investment Warning: Trading Spot Forex and CFDs on margin carries a high
                level of risk and may not be suitable for all investors.
              </p>
              <p>
                Leverage magnifies both potential profits and potential losses. Before deciding to
                trade, carefully consider your experience level and risk appetite. Always practice
                on the Demo Account and use Stop Loss orders to cap downside risk.
              </p>
            </>
          )}
          {tab === 'TERMS' && (
            <p>
              Enomo Forex Trading provides simulated &amp; manual desk-managed Spot FX accounts.
              Traders are responsible for maintaining sufficient Free Margin; positions falling below
              the configured Stop-Out level (default 50%) are automatically liquidated.
            </p>
          )}
          {tab === 'PRIVACY' && (
            <p>
              Account credentials are protected using salted scrypt hashing and HMAC-signed session
              tokens. KYC documents and transaction references are used strictly for desk
              verification and audit compliance.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
