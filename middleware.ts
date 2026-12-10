import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

export function middleware(request: NextRequest) {
  const session = request.cookies.get("ssevp_session")
  const isLogin = request.nextUrl.pathname === "/login"
  const isDashboard = request.nextUrl.pathname.startsWith("/dashboard")

  // Nota: os dados de sessão estão no localStorage do cliente,
  // este middleware serve como camada adicional. A verificação real é feita no cliente.
  if (isDashboard && !session) {
    return NextResponse.redirect(new URL("/login", request.url))
  }

  if (isLogin && session) {
    return NextResponse.redirect(new URL("/dashboard", request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/dashboard/:path*", "/login"],
}
