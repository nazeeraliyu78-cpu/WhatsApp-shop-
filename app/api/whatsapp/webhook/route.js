import { NextResponse } from 'next/server';

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');

  if (mode === 'subscribe' && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    return new Response(challenge, { status: 200 });
  }
  return new Response('Forbidden', { status: 403 });
}

export async function POST(req) {
  const body = await req.json();
  const message = body.entry?.[0]?.changes?.[0]?.value?.messages?.[0];

  if (message && message.type === 'text') {
    const from = message.from;
    const text = message.text.body.trim().toLowerCase();

    if (text === 'hi' || text === 'hello' || text === 'menu' || text === 'shop') {
      const storeUrl = `${process.env.NEXT_PUBLIC_SITE_URL}?phone=${from}`;
      const metaUrl = ['https:', '', 'https://facebook.com', 'v21.0', process.env.WHATSAPP_PHONE_NUMBER_ID, 'messages'].join('/');

      await fetch(metaUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: from,
          type: 'interactive',
          interactive: {
            type: 'cta_url',
            body: {
              text: 'Welcome! Tap below to browse our live inventory, place your order, and pay securely.',
            },
            action: {
              name: 'cta_url',
              parameters: {
                display_text: 'Open Live Store',
                url: storeUrl,
              },
            },
          },
        }),
      });
    }
  }

  return NextResponse.json({ status: 'ok' });
}
