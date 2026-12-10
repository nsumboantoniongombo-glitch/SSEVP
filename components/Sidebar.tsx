"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  Users,
  FileText,
  BarChart3,
  FilePdf,
  LogOut,
  Menu,
  ChevronRight,
  Building2,
  UserPlus,
  Mail,
  Share2,
  Download,
  Upload,
  Settings,
  RefreshCw,
} from "lucide.react"
import { getSession, clearSession } from "@/lib/auth"

const NAV = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Instituições", href: "/dashboard/instituicoes", icon: Building2 },
  { name: "Entrevistas (Inst.)", href: "/dashboard/formularios", icon: FileText },
  { name: "Cidadãos (Inquérito)", href: "/dashboard/cidadaos", icon: Users },
  { name: "Relatórios PDF/CSV", href: "/dashboard/relatorios", icon: BarChart3 },
  { name: "Partilhar/Importar", href: "/dashboard/sincronizacao", icon: Share2 },
  { name: "Minhas Credenciais", href: "/dashboard/credenciais", icon: Settings },
  { name: "Cadastro de Contas", href: "/dashboard/cadastro", icon: UserPlus },
]

export function Sidebar() {
  const [open, setOpen] = useState(true)
  const pathname = usePathname()
  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem("ssevp_session") || "null")
    } catch {
      return null
    }
  })()

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-30 w-64 bg-slate-900 text-white transition-all duration-300 ${
        open ? "transform translate-x-0" : "transform -translate-x-full"
      } lg:static lg:transform lg:translate-x-0`}
    >
      <div className="flex items-center justify-between h-16 px-6 bg-slate-950 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V7zm0 0v2a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2H6a2 2 0 00-2 2zM12 12a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2zM7 17a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H9a2 2 0 01-2-2v-2a2 2 0 01-2-2zM17 3a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V5a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V5a2 2 0 012-2z" />
            </svg>
          </div>
          <span className="font-bold text-xl tracking-tight">SSEVP</span>
        </div>
        <button
          onClick={() => setOpen(!open)}
          className="lg:hidden p-2 text-slate-400 hover:text-white"
        >
          <Menu className="w-6 h-6" />
        </button>
      </div>

      <nav className="mt-6 px-4 space-y-1">
        {NAV.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
                isActive
                  ? "bg-blue-600 text-white"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <Icon className="w-5 h-5" />
              {item.name}
            </Link>
          )
        })}
      </nav>

      <div className="absolute bottom-0 w-full border-t border-slate-800 p-4">
        <div className="flex items-center gap-3 px-3 py-2 text-xs text-slate-400 bg-slate-950 rounded-t-lg">
          <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-slate-300">
            {user?.name?.charAt(0) || "U"}
          </div>
          <div className="flex flex-col">
            <div className="font-semibold text-sm text-white">{user?.name || "Utilizador"}</div>
            <div className="text-[10px] text-slate-500">{user?.email || ""}</div>
          </div>
        </div>
        <button
          onClick={() => {
            clearSession()
            window.location.href = "/login"
          }}
          className="mt-3 w-full flex items-center gap-2 px-4 py-2 text-sm text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sair
        </button>
      </div>
    </aside>
  )
}
