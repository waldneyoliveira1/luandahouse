import type { APIRoute } from 'astro';
import { createInquiry } from '../../../lib/queries';

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const { property_id, name, email, phone, message } = body;

    if (!property_id || !name || !email || !message) {
      return new Response(JSON.stringify({ error: 'Campos obrigatórios em falta' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return new Response(JSON.stringify({ error: 'E-mail inválido' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const id = createInquiry({ property_id: Number(property_id), name, email, phone, message });

    return new Response(JSON.stringify({ success: true, id }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('Inquiry error:', err);
    return new Response(JSON.stringify({ error: 'Erro interno do servidor' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
