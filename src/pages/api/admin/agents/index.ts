import type { APIRoute } from 'astro';
import { createAgent } from '../../../../lib/queries';

export const POST: APIRoute = async ({ request, redirect, session }) => {
  const user = await session?.get('adminUser');
  if (!user) return new Response('Unauthorized', { status: 401 });

  const form = await request.formData();
  const name = form.get('name')?.toString().trim() ?? '';
  const email = form.get('email')?.toString().trim() ?? '';

  if (!name || !email) return redirect('/admin/agentes?error=missing');

  createAgent({
    name,
    email,
    phone: form.get('phone')?.toString() ?? '',
    bio: form.get('bio')?.toString() ?? '',
    photo_url: form.get('photo_url')?.toString() ?? '',
  });

  return redirect('/admin/agentes?msg=created');
};
