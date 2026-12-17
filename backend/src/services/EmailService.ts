import nodemailer, { Transporter } from 'nodemailer';

export interface EmailConfig {
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpPass: string;
  apiKey: string;
  senderEmail: string;
  senderName: string;
}

class EmailService {
  private config!: EmailConfig;
  private transporter: Transporter | null = null;

  constructor() {
    this.refreshConfig();
    this.initTransporter();
  }

  public refreshConfig() {
    const envSender = process.env.SENDER_EMAIL;
    this.config = {
      smtpHost: process.env.BREVO_SMTP_HOST || 'smtp-relay.brevo.com',
      smtpPort: Number(process.env.BREVO_SMTP_PORT) || 587,
      smtpUser: process.env.BREVO_SMTP_USER || 'c8e518001@smtp-brevo.com',
      smtpPass: process.env.BREVO_SMTP_PASS || '',
      apiKey: process.env.BREVO_API_KEY || '',
      senderEmail:
        envSender && envSender !== 'noreply@enomoforex.com'
          ? envSender
          : 'enomo.support@gmail.com',
      senderName: process.env.SENDER_NAME || 'Enomo Forex Official Desk',
    };
  }

  private initTransporter() {
    try {
      this.transporter = nodemailer.createTransport({
        host: this.config.smtpHost,
        port: this.config.smtpPort,
        secure: false,
        connectionTimeout: 4000,
        greetingTimeout: 4000,
        socketTimeout: 5000,
        auth: {
          user: this.config.smtpUser,
          pass: this.config.smtpPass,
        },
      });
    } catch (err) {
      console.error('[EmailService] Failed to init Nodemailer:', err);
    }
  }

  private wrapTemplate(title: string, badge: string, badgeColor: string, bodyHtml: string): string {
    return `
      <div style="background:#0b0f17;padding:32px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#e2e8f0;">
        <div style="max-width:560px;margin:0 auto;background:#121824;border:1px solid #1f293a;border-radius:16px;overflow:hidden;">
          <div style="padding:20px 24px;background:#151d2e;border-bottom:1px solid #1f293a;display:flex;justify-content:space-between;align-items:center;">
            <div style="font-size:18px;font-weight:700;color:#ffffff;">Enomo <span style="color:#0ecb81;">Forex</span></div>
            <span style="font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px;background:${badgeColor}22;color:${badgeColor};border:1px solid ${badgeColor}44;">${badge}</span>
          </div>
          <div style="padding:24px;">
            <h2 style="margin:0 0 14px;font-size:18px;color:#ffffff;">${title}</h2>
            ${bodyHtml}
          </div>
          <div style="padding:16px 24px;background:#0d121c;border-top:1px solid #1f293a;font-size:11px;color:#64748b;">
            Enomo Forex Trading • Spot FX &amp; CFD Brokerage Desk<br/>
            Risk Warning: Trading leveraged Spot Forex and CFDs carries significant risk of loss.
          </div>
        </div>
      </div>
    `;
  }

  public async sendMail(options: {
    to: string;
    subject: string;
    html: string;
    text?: string;
  }): Promise<{ success: boolean; error?: string }> {
    this.refreshConfig();
    const { to, subject, html, text } = options;

    if (this.config.apiKey) {
      try {
        const controller = new AbortController();
        const t = setTimeout(() => controller.abort(), 4500);
        const res = await fetch('https://api.brevo.com/v3/smtp/email', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'api-key': this.config.apiKey,
          },
          body: JSON.stringify({
            sender: { name: this.config.senderName, email: this.config.senderEmail },
            to: [{ email: to }],
            subject,
            htmlContent: html,
            textContent: text || subject,
          }),
          signal: controller.signal,
        });
        clearTimeout(t);
        if (res.ok) return { success: true };
        const errBody = await res.text().catch(() => '');
        console.error('[EmailService] Brevo API error:', res.status, errBody);
      } catch (err: any) {
        console.error('[EmailService] Brevo API exception:', err?.message || err);
      }
    }

    if (this.transporter && this.config.smtpPass) {
      try {
        await this.transporter.sendMail({
          from: `"${this.config.senderName}" <${this.config.senderEmail}>`,
          to,
          subject,
          html,
          text: text || subject,
        });
        return { success: true };
      } catch (err: any) {
        return { success: false, error: err.message };
      }
    }

    return { success: false, error: 'No Brevo transport configured' };
  }

  public sendWelcomeEmail(to: string, name: string) {
    const html = this.wrapTemplate(
      `Welcome to Enomo Forex, ${name}`,
      'ACCOUNT OPENED',
      '#0ecb81',
      `<p style="font-size:13px;line-height:1.6;color:#cbd5e1;">Your Spot FX account is active with a <strong>$10,000.00 Demo Account</strong> and up to <strong>1:5000</strong> flexible leverage.</p>
       <p style="font-size:13px;line-height:1.6;color:#cbd5e1;">Use our pre-trade Risk Preview to check pip values and Stop Loss risk before placing any order.</p>`
    );
    return this.sendMail({ to, subject: 'Welcome to Enomo Forex Trading', html });
  }

  public sendOtpEmail(to: string, otpCode: string, name = 'Trader') {
    const html = this.wrapTemplate(
      'Verification Code',
      'SECURITY OTP',
      '#3b82f6',
      `<p style="font-size:13px;color:#cbd5e1;">Hi ${name}, use the one-time verification code below:</p>
       <div style="margin:18px 0;padding:14px;background:#0b0f17;border:1px solid #243047;border-radius:10px;text-align:center;font-size:26px;font-weight:700;letter-spacing:6px;color:#ffffff;font-family:monospace;">${otpCode}</div>`
    );
    return this.sendMail({ to, subject: `Your Enomo Forex OTP: ${otpCode}`, html });
  }

  public sendDepositSubmittedEmail(to: string, name: string, amountUSD: number, method: string, refId: string) {
    const html = this.wrapTemplate(
      'Deposit Request Received',
      'DEPOSIT PENDING',
      '#f59e0b',
      `<p style="font-size:13px;color:#cbd5e1;">Hi ${name}, we received your deposit request of <strong>$${amountUSD.toFixed(2)}</strong> via <strong>${method}</strong> (Ref: <code>${refId}</code>).</p>
       <p style="font-size:13px;color:#94a3b8;">Our Desk Manager will review your payment proof and credit your Live Trading Balance shortly.</p>`
    );
    return this.sendMail({ to, subject: `Deposit Received ($${amountUSD.toFixed(2)}) — ${refId}`, html });
  }

  public sendDepositApprovedEmail(to: string, name: string, amountUSD: number, bonusUSD: number, refId: string) {
    const total = amountUSD + bonusUSD;
    const html = this.wrapTemplate(
      'Deposit Credited to Live Account',
      'DEPOSIT APPROVED',
      '#0ecb81',
      `<p style="font-size:13px;color:#cbd5e1;">Hi ${name}, your deposit <code>${refId}</code> has been <strong>approved</strong>.</p>
       <p style="font-size:14px;color:#0ecb81;font-weight:700;">Credited: $${total.toFixed(2)} USD${bonusUSD > 0 ? ` (includes $${bonusUSD.toFixed(2)} promo bonus)` : ''}</p>`
    );
    return this.sendMail({ to, subject: `Deposit Approved (+$${total.toFixed(2)}) — ${refId}`, html });
  }

  public sendWithdrawalRequestedEmail(to: string, name: string, amountUSD: number, method: string, refId: string) {
    const html = this.wrapTemplate(
      'Withdrawal Request Submitted',
      'WITHDRAWAL PENDING',
      '#3b82f6',
      `<p style="font-size:13px;color:#cbd5e1;">Hi ${name}, your withdrawal request of <strong>$${amountUSD.toFixed(2)}</strong> via <strong>${method}</strong> (Ref: <code>${refId}</code>) is queued for Desk payout review.</p>`
    );
    return this.sendMail({ to, subject: `Withdrawal Requested ($${amountUSD.toFixed(2)}) — ${refId}`, html });
  }

  public sendWithdrawalApprovedEmail(to: string, name: string, amountUSD: number, method: string, refId: string) {
    const html = this.wrapTemplate(
      'Withdrawal Processed',
      'WITHDRAWAL APPROVED',
      '#0ecb81',
      `<p style="font-size:13px;color:#cbd5e1;">Hi ${name}, your withdrawal of <strong>$${amountUSD.toFixed(2)}</strong> via <strong>${method}</strong> (Ref: <code>${refId}</code>) has been approved and dispatched.</p>`
    );
    return this.sendMail({ to, subject: `Withdrawal Approved ($${amountUSD.toFixed(2)}) — ${refId}`, html });
  }

  public sendTransactionRejectedEmail(
    to: string,
    name: string,
    type: 'DEPOSIT' | 'WITHDRAWAL' | 'ADJUSTMENT',
    amountUSD: number,
    refId: string,
    reason?: string
  ) {
    const html = this.wrapTemplate(
      `${type} Request Rejected`,
      'REJECTED',
      '#f6465d',
      `<p style="font-size:13px;color:#cbd5e1;">Hi ${name}, your ${type.toLowerCase()} request of <strong>$${amountUSD.toFixed(2)}</strong> (Ref: <code>${refId}</code>) was rejected.</p>
       <p style="font-size:13px;color:#fda4af;">Reason: ${reason || 'Verification failed. Please contact Support.'}</p>`
    );
    return this.sendMail({ to, subject: `${type} Rejected — ${refId}`, html });
  }

  public sendKycStatusEmail(to: string, name: string, status: 'VERIFIED' | 'REJECTED') {
    const ok = status === 'VERIFIED';
    const html = this.wrapTemplate(
      `KYC Verification ${ok ? 'Approved' : 'Rejected'}`,
      `KYC ${status}`,
      ok ? '#0ecb81' : '#f6465d',
      `<p style="font-size:13px;color:#cbd5e1;">Hi ${name}, your identity verification status has been updated to <strong>${status}</strong>.</p>`
    );
    return this.sendMail({ to, subject: `KYC Status Update: ${status}`, html });
  }

  public sendAccountCredentialsEmail(to: string, name: string, password: string, role: string) {
    const html = this.wrapTemplate(
      'Your Enomo Forex Account Credentials',
      role,
      '#3b82f6',
      `<p style="font-size:13px;color:#cbd5e1;">Hi ${name}, your <strong>${role}</strong> credentials have been configured:</p>
       <div style="padding:12px;background:#0b0f17;border:1px solid #243047;border-radius:10px;font-family:monospace;font-size:12px;color:#e2e8f0;">
         Email: ${to}<br/>Password: ${password}
       </div>`
    );
    return this.sendMail({ to, subject: 'Enomo Forex — Account Credentials', html });
  }
}

export const emailService = new EmailService();
