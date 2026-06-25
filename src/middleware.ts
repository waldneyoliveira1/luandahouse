import { defineMiddleware } from 'astro:middleware';

export const onRequest = defineMiddleware(async (context, next) => {
  const path = context.url.pathname;
  const isAdminRoute = path.startsWith('/admin');
  const isLoginPage = path === '/admin/login';
  const isLoginApi = path === '/api/auth/login';

  if (isAdminRoute && !isLoginPage && !isLoginApi) {
    const user = await context.session?.get('adminUser');
    if (!user) {
      return context.redirect('/admin/login');
    }
  }

  return next();
});
