import { NextResponse, type NextRequest } from 'next/server'

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Payload's emailed reset link is replaced by the code flow at /account/set-password.
  if (pathname === '/admin/forgot' || pathname.startsWith('/admin/reset/')) {
    const url = request.nextUrl.clone()
    url.pathname = '/account/set-password'
    url.search = ''
    return NextResponse.redirect(url)
  }

  // payload-totp decides between the admin, the authenticator check and enrollment from this
  // header. Set on the request (overwriting anything the client sent), as Next only passes
  // request headers to Server Components.
  const headers = new Headers(request.headers)
  headers.set('x-pathname', pathname)
  return NextResponse.next({ request: { headers } })
}

export const config = {
  matcher: ['/admin', '/admin/:path*'],
}
