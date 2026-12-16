import { NextResponse, type NextRequest } from 'next/server'
import { staffForToken } from '@/lib/db/auth.tidb'
import { SESSION_COOKIE, canAccessRoute } from '@/lib/wms/permissions'

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const staff = staffForToken(request.cookies.get(SESSION_COOKIE)?.value)

  if (pathname === '/login') {
    return staff ? NextResponse.redirect(new URL('/', request.url)) : NextResponse.next()
  }
  if (!staff) return NextResponse.redirect(new URL('/login', request.url))
  if (!canAccessRoute(staff.role, pathname)) {
    return NextResponse.redirect(new URL('/?denied=1', request.url))
  }
  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|images|products|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)'],
}
