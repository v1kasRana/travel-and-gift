import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

export interface EmailTemplateData {
  orderNumber?: string;
  orderTotal?: string;
  items?: Array<{ productName: string; quantity: number; lineTotal: string }>;
  shippingAddress?: Record<string, unknown>;
  paymentStatus?: string;
  orderStatus?: string;
  trackingNumber?: string;
  courierName?: string;
  trackingUrl?: string;
  resetUrl?: string;
  customerName?: string;
}

const smtpConfigured = [env.SMTP_HOST, env.SMTP_USER, env.SMTP_PASS].every(
  (value) => value.length > 0 && !/CHANGE_ME|placeholder|example\.com/i.test(value),
);

const transporter =
  smtpConfigured
    ? nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_SECURE,
        auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
      })
    : null;

function renderOrderConfirmationHtml(data: EmailTemplateData): string {
  const rows = (data.items ?? [])
    .map(
      (i) =>
        `<tr><td style="padding:8px;border-bottom:1px solid #e5e7eb;">${i.productName}</td><td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:center;">${i.quantity}</td><td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:right;">INR ${i.lineTotal}</td></tr>`,
    )
    .join('');
  return `
  <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#1f2937;">
    <div style="background:#0f766e;color:#ffffff;padding:20px;border-radius:8px 8px 0 0;">
      <h1 style="margin:0;font-size:22px;">TravelAndGift</h1>
      <p style="margin:4px 0 0;">Order Confirmation #${data.orderNumber ?? ''}</p>
    </div>
    <div style="padding:20px;border:1px solid #e5e7eb;border-top:none;border-radius:0 0 8px 8px;">
      <p>Thank you for shopping with TravelAndGift! Your order has been confirmed.</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;">
        <thead><tr style="background:#f9fafb;"><th style="padding:8px;text-align:left;">Item</th><th style="padding:8px;">Qty</th><th style="padding:8px;text-align:right;">Amount</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <p><strong>Grand Total:</strong> INR ${data.orderTotal ?? '0.00'}</p>
      <p><strong>Payment Status:</strong> ${data.paymentStatus ?? 'Captured'}</p>
      <p style="font-size:13px;color:#6b7280;margin-top:24px;">Need help? Contact us at ${env.SUPPORT_EMAIL}.</p>
    </div>
  </div>`;
}

export const emailService = {
  async sendTemplate(to: string, templateName: string, data: EmailTemplateData): Promise<string> {
    if (!transporter) {
      throw new Error('SMTP is not configured. Set SMTP_HOST, SMTP_USER, and SMTP_PASS in backend/.env.');
    }

    let subject = 'Notification from TravelAndGift';
    let html = '<p>Update from TravelAndGift.</p>';

    if (templateName === 'order_confirmation') {
      subject = `TravelAndGift Order Confirmed — #${data.orderNumber}`;
      html = renderOrderConfirmationHtml(data);
    } else if (templateName === 'order_status_update') {
      subject = `Order #${data.orderNumber} Status Update: ${data.orderStatus}`;
      html = `<p>Your TravelAndGift order <strong>#${data.orderNumber}</strong> is now <strong>${data.orderStatus}</strong>.</p>${
        data.trackingNumber ? `<p>Courier: ${data.courierName ?? ''} | Tracking: ${data.trackingNumber}</p>` : ''
      }`;
    } else if (templateName === 'password_reset') {
      subject = 'Reset your TravelAndGift password';
      html = `<p>Hello ${data.customerName ?? ''},</p><p>Click the link below to reset your password (valid for 30 minutes):</p><p><a href="${data.resetUrl}">${data.resetUrl}</a></p>`;
    }

    const info = await transporter.sendMail({
      from: env.EMAIL_FROM,
      to,
      subject,
      html,
    });
    return info.messageId;
  },
};
