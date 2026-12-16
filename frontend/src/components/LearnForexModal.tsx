import React from 'react';
import { X, BookOpen, CheckCircle2, AlertTriangle } from 'lucide-react';

interface LearnForexModalProps {
  onClose: () => void;
}

const CONCEPTS = [
  {
    term: '1. Bid, Ask & Spread',
    summary: 'Every Forex pair has two prices: Bid (sell price) and Ask (buy price).',
    example:
      'If EUR/USD is 1.0844 / 1.0845, the Spread is 1.0 pip. When you click BUY, you enter at the Ask (1.0845). When you close a BUY, you exit at the Bid.',
  },
  {
    term: '2. What is a Pip?',
    summary: 'A Pip is the standard unit of price movement in Forex (usually the 4th decimal place, 0.0001; or 2nd decimal 0.01 for USD/JPY).',
    example:
      'If EUR/USD moves from 1.0840 to 1.0860, that is a +20 pip move.',
  },
  {
    term: '3. Lot Sizes (Position Size)',
    summary: 'Lots control how much currency you trade and how much $ each pip is worth.',
    example:
      'Micro (0.01 lot) = 1,000 units (~$0.10/pip) • Mini (0.10 lot) = 10,000 units (~$1.00/pip) • Standard (1.00 lot) = 100,000 units (~$10.00/pip).',
  },
  {
    term: '4. Leverage & Margin',
    summary: 'Leverage lets you control a larger position with a smaller deposit (Margin).',
    example:
      'With 1:100 leverage, a 0.01 lot ($1,000 notional) only locks ~$10.85 as Used Margin. Free Margin is what remains available for new trades.',
  },
  {
    term: '5. Balance vs. Equity vs. Margin Level',
    summary: 'Balance = closed trades only. Equity = Balance + live Floating P&L.',
    example:
      'If Balance is $10,000 and your open trade is +$50, Equity is $10,050. If Margin Level % drops below Stop-Out (50%), the system automatically closes losing trades to protect your account.',
  },
  {
    term: '6. Stop Loss (SL) & Take Profit (TP)',
    summary: 'Automatic safety orders that close your trade at your chosen price.',
    example:
      'Stop Loss caps your maximum loss if the market moves against you. Take Profit locks in your target profit automatically.',
  },
];

export const LearnForexModal: React.FC<LearnForexModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="max-w-3xl w-full max-h-[88vh] bg-[#111622] border border-[#1f293d] rounded-2xl overflow-hidden flex flex-col shadow-2xl">
        <div className="px-6 py-4 border-b border-[#1f293d] flex items-center justify-between bg-[#151b29]">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-blue-400" />
            <div>
              <h2 className="text-base font-bold text-white">Forex Quick Guide (Plain English)</h2>
              <p className="text-xs text-slate-400">
                Everything you need to understand Spot Forex before placing a trade
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#1f293d]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
            <div className="text-xs text-slate-300 leading-relaxed">
              <strong className="text-white">How Spot Forex differs from Binary Options:</strong> There
              is no fixed 60-second timer or all-or-nothing bet. You open a position, hold it as long
              as you want, and your profit or loss grows smoothly pip by pip—protected by your Stop
              Loss and Take Profit.
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-3">
            {CONCEPTS.map((c) => (
              <div
                key={c.term}
                className="p-4 rounded-xl bg-[#161d2b] border border-[#222d44] space-y-1.5"
              >
                <h3 className="text-sm font-semibold text-white">{c.term}</h3>
                <p className="text-xs text-slate-300 leading-relaxed">{c.summary}</p>
                <p className="text-[11px] text-blue-300/90 bg-blue-950/30 border border-blue-900/40 rounded-lg p-2 mt-1">
                  <strong>Example:</strong> {c.example}
                </p>
              </div>
            ))}
          </div>

          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-2.5 text-xs text-amber-200/90">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              <strong>Beginner Tip:</strong> Start with <strong>0.01 Micro Lots</strong> on your
              $10,000 Demo Account and always set a Stop Loss so you know your exact dollar risk
              before clicking Buy or Sell.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
