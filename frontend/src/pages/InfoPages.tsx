import React from 'react';

const CONTENT: Record<string, { title: string; body: string[] }> = {
  about: {
    title: 'About TravelAndGift',
    body: [
      'TravelAndGift curates practical travel gear and memorable gift hampers designed for frequent flyers, weekend explorers, and thoughtful celebrations.',
      'Every product is quality-checked and packed carefully with transparent pricing and dependable nationwide shipping.',
    ],
  },
  contact: {
    title: 'Contact Us',
    body: [
      'Questions about an order, corporate gifting, or bulk orders? Reach our support team Monday through Saturday, 9:30 AM – 6:30 PM IST.',
      'Email: support@travelandgift.example',
    ],
  },
  faqs: {
    title: 'Frequently Asked Questions',
    body: [
      'Q: How do I track my order? A: Once dispatched, your courier name and tracking number appear in My Account -> Order History and in your Email/WhatsApp update.',
      'Q: Are online payments secure? A: All payments are processed through Razorpay Checkout with server-side signature verification. We never store card numbers.',
    ],
  },
  shipping: {
    title: 'Shipping Policy',
    body: [
      'Orders above INR 999 qualify for free standard shipping across India. Orders below INR 999 carry a flat INR 99 shipping fee.',
      'In-stock items dispatch within 1–2 business days.',
    ],
  },
  returns: {
    title: 'Return & Refund Policy',
    body: [
      'Unused items in original packaging may be requested for return within 7 days of delivery. Personalized gift items are eligible for replacement if damaged in transit.',
      'Approved refunds are processed back to the original payment method within 5–7 business days.',
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    body: [
      'We collect only the information needed to fulfill your orders, provide support, and send opted-in order notifications via Email and official WhatsApp Business messaging.',
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    body: [
      'By placing an order on TravelAndGift, you agree that product availability and final pricing are confirmed on the server at checkout.',
    ],
  },
};

export const InfoPage: React.FC<{ pageKey: keyof typeof CONTENT }> = ({ pageKey }) => {
  const doc = CONTENT[pageKey];
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold text-slate-900">{doc.title}</h1>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-700">
        {doc.body.map((p, idx) => (
          <p key={idx}>{p}</p>
        ))}
      </div>
    </div>
  );
};
