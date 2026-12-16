import React, { useEffect, useState } from 'react';
import { MessageSquare, Plus, Send } from 'lucide-react';
import { SupportTicket } from '../types';
import { apiFetch } from '../utils/api';

export const SupportPage: React.FC = () => {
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
      { method: 'POST', body: JSON.stringify({ text: reply }) }
    );
    setReply('');
    setSelected(res.ticket);
    loadTickets();
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#0b0f17] p-4 sm:p-6 pb-24 lg:pb-8">
      <div className="max-w-5xl mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-blue-400" /> Support Helpdesk
            </h1>
            <p className="text-xs text-slate-400">Open tickets and chat with the Brokerage Desk</p>
          </div>
          <button
            onClick={() => {
              setCreating(true);
              setSelected(null);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white"
          >
            <Plus className="w-4 h-4" /> New Ticket
          </button>
        </div>

        <div className="bg-[#121824] border border-[#1f293a] rounded-2xl grid md:grid-cols-3 min-h-[460px] overflow-hidden">
          <div className="border-b md:border-b-0 md:border-r border-[#1f293a] divide-y divide-[#1a2233]">
            {tickets.length === 0 ? (
              <div className="p-6 text-xs text-slate-500 text-center">No tickets yet.</div>
            ) : (
              tickets.map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    setSelected(t);
                    setCreating(false);
                  }}
                  className={`w-full p-3.5 text-left transition ${
                    selected?.id === t.id ? 'bg-blue-600/15' : 'hover:bg-[#171f2e]'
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

          <div className="md:col-span-2 p-5 flex flex-col">
            {creating ? (
              <form onSubmit={handleCreate} className="space-y-3 text-xs">
                <h2 className="text-sm font-bold text-white">Create Support Ticket</h2>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg bg-[#0b0f17] border border-[#243047] text-white"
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
                  className="w-full px-3 py-2.5 rounded-lg bg-[#0b0f17] border border-[#243047] text-white"
                />
                <textarea
                  required
                  rows={5}
                  placeholder="Describe your question..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg bg-[#0b0f17] border border-[#243047] text-white"
                />
                <button type="submit" className="px-5 py-2.5 rounded-xl bg-blue-600 text-white font-bold">
                  Submit Ticket
                </button>
              </form>
            ) : selected ? (
              <>
                <div className="pb-3 mb-3 border-b border-[#1f293a]">
                  <div className="text-sm font-bold text-white">{selected.subject}</div>
                  <div className="text-xs text-slate-400">
                    {selected.id} • {selected.category} • {selected.status}
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto space-y-2.5">
                  {selected.messages.map((m) => (
                    <div
                      key={m.id}
                      className={`p-3 rounded-xl text-xs max-w-[85%] ${
                        m.senderRole === 'TRADER'
                          ? 'bg-blue-600/20 border border-blue-500/30 ml-auto text-slate-100'
                          : 'bg-[#171f2e] border border-[#243047] text-slate-200'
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
                    className="flex-1 px-3 py-2 rounded-lg bg-[#0b0f17] border border-[#243047] text-xs text-white"
                  />
                  <button type="submit" className="px-3.5 py-2 rounded-lg bg-blue-600 text-white">
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                Select a ticket or click &quot;New Ticket&quot;.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
