import type { APIRoute } from 'astro';
import { getAdminUser, verifyPassword, ensureAdminExists } from '../../../lib/auth';

export const POST: APIRoute = async ({ request, session, redirect }) => {
  ensureAdminExists();

  const form = await request.formData();
  const username = form.get('username')?.toString().trim() ?? '';
  const password = form.get('password')?.toString() ?? '';

  const user = getAdminUser(username);

  if (!user || !verifyPassword(password, user.password_hash)) {
    return redirect('/admin/login?error=invalid');
  }

  await session?.set('adminUser', { id: user.id, username: user.username });

  return redirect('/admin');
};
