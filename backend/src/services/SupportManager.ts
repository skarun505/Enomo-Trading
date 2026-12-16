import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { SupportTicket, SupportTicketCategory, SupportTicketStatus, UserRole } from '../types.js';
import { fetchTableFromSupabase, syncRecordToSupabase } from '../db/supabase.js';
import { securityFirewall } from '../security/SecurityFirewall.js';

export class SupportManager {
  private tickets: SupportTicket[] = [];
  private filePath: string;

  constructor() {
    const dir = path.resolve(process.cwd(), 'data');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    this.filePath = path.join(dir, 'support_tickets.json');
    this.load();
    this.hydrateFromSupabase().catch(() => {});
  }

  private async hydrateFromSupabase() {
    const sbTickets = await fetchTableFromSupabase<SupportTicket>('fx_support_tickets');
    if (sbTickets.length > 0) {
      this.tickets = sbTickets.sort((a, b) => b.updatedAt - a.updatedAt);
      this.save();
    }
  }

  private load() {
    try {
      if (fs.existsSync(this.filePath)) {
        const parsed = JSON.parse(fs.readFileSync(this.filePath, 'utf8'));
        if (Array.isArray(parsed)) this.tickets = parsed;
      }
    } catch {
      this.tickets = [];
    }
  }

  private save() {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(this.tickets, null, 2), 'utf8');
    } catch {}
  }

  public createTicket(input: {
    userId: string;
    userEmail: string;
    userName: string;
    category: SupportTicketCategory;
    subject: string;
    message: string;
  }): SupportTicket {
    const now = Date.now();
    const ticket: SupportTicket = {
      id: `TKT-${uuidv4().slice(0, 6).toUpperCase()}`,
      userId: input.userId,
      userEmail: input.userEmail,
      userName: input.userName,
      category: input.category || 'GENERAL',
      subject: securityFirewall.sanitizeString(input.subject) || 'Support Request',
      status: 'OPEN',
      messages: [
        {
          id: uuidv4(),
          senderId: input.userId,
          senderName: input.userName,
          senderRole: 'TRADER',
          text: securityFirewall.sanitizeString(input.message),
          timestamp: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };
    this.tickets.unshift(ticket);
    this.save();
    syncRecordToSupabase('fx_support_tickets', ticket.id, {
      user_id: ticket.userId,
      category: ticket.category,
      status: ticket.status,
      payload: ticket,
      updated_at: new Date(now).toISOString(),
    });
    return ticket;
  }

  public replyToTicket(
    ticketId: string,
    sender: { id: string; name: string; role: UserRole },
    text: string
  ): SupportTicket {
    const t = this.tickets.find((x) => x.id === ticketId);
    if (!t) throw new Error('Ticket not found.');
    const clean = securityFirewall.sanitizeString(text);
    if (!clean) throw new Error('Message cannot be empty.');
    const now = Date.now();
    t.messages.push({
      id: uuidv4(),
      senderId: sender.id,
      senderName: sender.name,
      senderRole: sender.role,
      text: clean,
      timestamp: now,
    });
    t.status = sender.role === 'TRADER' ? 'OPEN' : 'IN_PROGRESS';
    t.updatedAt = now;
    this.save();
    syncRecordToSupabase('fx_support_tickets', t.id, {
      user_id: t.userId,
      category: t.category,
      status: t.status,
      payload: t,
      updated_at: new Date(now).toISOString(),
    });
    return t;
  }

  public updateStatus(ticketId: string, status: SupportTicketStatus): SupportTicket {
    const t = this.tickets.find((x) => x.id === ticketId);
    if (!t) throw new Error('Ticket not found.');
    t.status = status;
    t.updatedAt = Date.now();
    this.save();
    syncRecordToSupabase('fx_support_tickets', t.id, {
      user_id: t.userId,
      category: t.category,
      status: t.status,
      payload: t,
      updated_at: new Date(t.updatedAt).toISOString(),
    });
    return t;
  }

  public getUserTickets(userId: string): SupportTicket[] {
    return this.tickets.filter((t) => t.userId === userId);
  }

  public getAllTickets(): SupportTicket[] {
    return this.tickets;
  }
}
