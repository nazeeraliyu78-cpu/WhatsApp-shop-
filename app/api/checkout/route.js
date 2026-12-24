import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

export async function POST(req) {
  const { phone, name, items, totalKobo } = await req.json();
  const reference = `ORD_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  await supabase.from('orders').insert({
    reference,
    customer_phone: phone.replace(/\D/g, ''),
    customer_name: name || 'Customer',
    items_json: items,
    total_kobo: totalKobo,
    status: 'pending',
  });

  const url = ['https:', '', 'api.paystack.co', 'transaction', 'initialize'].join('/');
  const paystackRes = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email: `${phone.replace(/\D/g, '')}@whatsappstore.ng`,
      amount: totalKobo,
      reference,
      metadata: { customer_phone: phone, customer_name: name },
    }),
  });

  const data = await paystackRes.json();
  if (!data.status) return NextResponse.json({ error: data.message }, { status: 400 });
  return NextResponse.json({ authorization_url: data.data.authorization_url });
}
