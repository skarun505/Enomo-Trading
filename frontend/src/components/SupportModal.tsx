import React, { useEffect, useState } from 'react';
import { MessageSquare, Plus, Send, X } from 'lucide-react';
import { SupportTicket } from '../types';
import { apiFetch } from '../utils/api';

interface SupportModalProps {
  onClose: () => void;
}

export const SupportModal: React.FC<SupportModalProps> = ({ onClose }) => {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [selected, setSelected] = useState<SupportTicket | null>(null);
  const [creating, setCreating] = useState(false);

  const [category, setCategory] = useState('TRADING');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [reply, setReply] = useState('');

  const loadTickets = async () => {
    try {
      const res = await apiFetch<{ tickets: SupportTicket[] }>('/api/support/tickets');
      setTickets(res.tickets);
      if (selected) {
        const updated = res.tickets.find((t) => t.id === selected.id);
        if (updated) setSelected(updated);
      }
    } catch {}
  };

  useEffect(() => {
    loadTickets();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ ticket: SupportTicket }>('/api/support/tickets', {
      method: 'POST',
      body: JSON.stringify({ category, subject, message }),
    });
    setCreating(false);
    setSubject('');
    setMessage('');
    setSelected(res.ticket);
    loadTickets();
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !reply.trim()) return;
    const res = await apiFetch<{ ticket: SupportTicket }>(
      `/api/support/tickets/${selected.id}/reply`,
      {
        method: 'POST',
        body: JSON.stringify({ text: reply }),
      }
    );
    setReply('');
    setSelected(res.ticket);
    loadTickets();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="max-w-3xl w-full h-[80vh] bg-[#111622] border border-[#1f293d] rounded-2xl overflow-hidden flex flex-col shadow-2xl">
        <div className="px-5 py-3.5 border-b border-[#1f293d] flex items-center justify-between bg-[#151b29]">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-blue-400" />
            <h2 className="text-sm font-bold text-white">Support Helpdesk</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setCreating(true);
                setSelected(null);
              }}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white"
            >
              <Plus className="w-3.5 h-3.5" /> New Ticket
            </button>
            <button onClick={onClose} className="p-1 text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 grid md:grid-cols-3 overflow-hidden">
          <div className="border-r border-[#1f293d] overflow-y-auto divide-y divide-[#1a2234]">
            {tickets.length === 0 ? (
              <div className="p-4 text-xs text-slate-500 text-center">No tickets yet.</div>
            ) : (
              tickets.map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    setSelected(t);
                    setCreating(false);
                  }}
                  className={`w-full p-3 text-left transition ${
                    selected?.id === t.id ? 'bg-blue-600/15' : 'hover:bg-[#161d2b]'
                  }`}
                >
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>{t.id}</span>
                    <span className="text-blue-400 font-semibold">{t.status}</span>
                  </div>
                  <div className="text-xs font-semibold text-white truncate mt-0.5">{t.subject}</div>
                  <div className="text-[10px] text-slate-500">{t.category}</div>
                </button>
              ))
            )}
          </div>

          <div className="md:col-span-2 flex flex-col overflow-hidden p-4">
            {creating ? (
              <form onSubmit={handleCreate} className="space-y-3">
                <h3 className="text-sm font-bold text-white">Open a Support Ticket</h3>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-xs text-white"
                >
                  <option value="TRADING">Trading / Orders</option>
                  <option value="DEPOSIT">Deposit Issue</option>
                  <option value="WITHDRAWAL">Withdrawal Issue</option>
                  <option value="KYC">KYC Verification</option>
                  <option value="GENERAL">General Help</option>
                </select>
                <input
                  type="text"
                  required
                  placeholder="Subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-xs text-white"
                />
                <textarea
                  required
                  rows={4}
                  placeholder="Describe your question or issue..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-xs text-white"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white"
                >
                  Submit Ticket
                </button>
              </form>
            ) : selected ? (
              <>
                <div className="pb-2 mb-3 border-b border-[#1f293d]">
                  <div className="text-sm font-bold text-white">{selected.subject}</div>
                  <div className="text-[11px] text-slate-400">
                    {selected.id} • {selected.category} • {selected.status}
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
                  {selected.messages.map((m) => (
                    <div
                      key={m.id}
                      className={`p-2.5 rounded-xl text-xs max-w-[85%] ${
                        m.senderRole === 'TRADER'
                          ? 'bg-blue-600/20 border border-blue-500/30 ml-auto text-slate-100'
                          : 'bg-[#161d2b] border border-[#243047] text-slate-200'
                      }`}
                    >
                      <div className="text-[10px] text-slate-400 mb-0.5">
                        {m.senderName} ({m.senderRole})
                      </div>
                      <div>{m.text}</div>
                    </div>
                  ))}
                </div>
                <form onSubmit={handleReply} className="mt-3 flex gap-2">
                  <input
                    type="text"
                    placeholder="Write a reply..."
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                Select a ticket or click &quot;New Ticket&quot; to contact the Desk.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
