import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

export async function POST(req) {
  const rawBody = await req.text();
  const signature = req.headers.get('x-paystack-signature');

  const hash = crypto
    .createHmac('sha512', process.env.PAYSTACK_SECRET_KEY)
    .update(rawBody)
    .digest('hex');

  if (hash !== signature) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }

  const event = JSON.parse(rawBody);
  if (event.event === 'charge.success') {
    const reference = event.data.reference;
    const supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    const { data: order } = await supabase
      .from('orders')
      .select('*')
      .eq('reference', reference)
      .single();

    if (order && order.status !== 'paid') {
      await supabase.from('orders').update({ status: 'paid' }).eq('id', order.id);

      for (const item of order.items_json) {
        await supabase.rpc('deduct_stock', { p_id: item.id, qty: item.qty });
      }

      const itemsList = order.items_json
        .map((i) => `• ${i.qty}x ${i.name} (₦${((i.price_kobo * i.qty) / 100).toLocaleString()})`)
        .join('\n');

      const receiptText = `✅ *PAYMENT RECEIPT*\nRef: ${reference}\n\n${itemsList}\n\n*Total Paid:* ₦${(order.total_kobo / 100).toLocaleString()}\n\nThank you for your order!`;
      const metaUrl = ['https:', '', 'https://facebook.com', 'v21.0', process.env.WHATSAPP_PHONE_NUMBER_ID, 'messages'].join('/');

      await fetch(metaUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: order.customer_phone,
          type: 'text',
          text: { body: receiptText },
        }),
      });
    }
  }

  return NextResponse.json({ received: true });
}
