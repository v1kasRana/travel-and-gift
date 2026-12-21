import { env } from '../config/env.js';

export interface WhatsAppOrderPayload {
  orderNumber: string;
  orderTotal: string;
  itemsSummary: string;
  trackingLink: string;
}

function isConfigured() {
  return (
    env.WHATSAPP_ENABLED &&
    Boolean(env.WHATSAPP_PHONE_NUMBER_ID) &&
    Boolean(env.WHATSAPP_ACCESS_TOKEN) &&
    !/CHANGE_ME|placeholder/i.test(env.WHATSAPP_PHONE_NUMBER_ID) &&
    !/CHANGE_ME|placeholder/i.test(env.WHATSAPP_ACCESS_TOKEN)
  );
}

/**
 * Official Meta WhatsApp Business Platform (Cloud API) client.
 * Uses approved templates and requires prior customer opt-in.
 */
export const whatsappService = {
  async sendOrderConfirmation(phoneE164: string, payload: WhatsAppOrderPayload): Promise<string> {
    if (!isConfigured()) {
      throw new Error(
        'WhatsApp Cloud API is not configured. Set WHATSAPP_ENABLED, WHATSAPP_PHONE_NUMBER_ID, and WHATSAPP_ACCESS_TOKEN in backend/.env.',
      );
    }

    const cleanPhone = phoneE164.replace(/[^0-9]/g, '');
    const url = `https://graph.facebook.com/${env.WHATSAPP_API_VERSION}/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`;

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: cleanPhone,
        type: 'template',
        template: {
          name: env.WHATSAPP_ORDER_TEMPLATE_NAME,
          language: { code: env.WHATSAPP_TEMPLATE_LANG },
          components: [
            {
              type: 'body',
              parameters: [
                { type: 'text', text: payload.orderNumber },
                { type: 'text', text: `INR ${payload.orderTotal}` },
                { type: 'text', text: payload.itemsSummary },
                { type: 'text', text: payload.trackingLink },
              ],
            },
          ],
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`WhatsApp Cloud API error (${res.status}): ${errText}`);
    }

    const body = (await res.json()) as { messages?: Array<{ id?: string }> };
    return body.messages?.[0]?.id ?? `wa-${Date.now()}`;
  },
};
