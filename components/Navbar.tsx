"use client"

import { Sun, Moon, Bell, Layout } from "lucide-react"

export function Navbar() {
  return (
    <header className="h-16 border-b border-slate-200 bg-white flex items-center justify-between px-6 dark:bg-slate-900 dark:border-slate-700">
      <div className="flex items-center gap-4">
        <button className="lg:hidden p-2 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white">
          <Layout className="w-6 h-6" />
        </button>
        <h1 className="text-lg font-semibold text-slate-800 dark:text-white flex items-center gap-2">
          Painel Administrativo
          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium uppercase">
            ssevp
          </span>
        </h1>
      </div>
      <div className="flex items-center gap-4">
        <button className="p-2 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors" title="Alternar tema">
          <Sun className="w-5 h-5" />
        </button>
        <button className="relative p-1 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors" title="Notificações">
          <div className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full border-2 border-white dark:border-slate-900" />
          <Bell className="w-5 h-5" />
        </button>
      </div>
    </header>
  )
}
