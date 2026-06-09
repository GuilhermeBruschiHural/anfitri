import { type NextRequest, NextResponse } from 'next/server';

/**
 * Porta rápida de UX para as rotas do painel: se não houver cookie de sessão,
 * redireciona ao login. A validação real da sessão acontece no servidor
 * (app/app/layout.tsx, consultando /api/me).
 */
export function middleware(request: NextRequest) {
  const hasSession =
    request.cookies.has('better-auth.session_token') ||
    request.cookies.has('__Secure-better-auth.session_token');

  if (!hasSession) {
    return NextResponse.redirect(new URL('/login', request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/app/:path*'],
};
