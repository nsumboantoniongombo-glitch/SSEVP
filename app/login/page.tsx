"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { authenticate, seedDefaultUsers } from "@/lib/auth"
import { Mail, Lock, ShieldCheck, ArrowRight } from "lucide-react"
import Link from "next/link"

function LoginCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900 shadow-lg p-8 md:p-12 ${className}`}>
      {children}
    </div>
  )
}

export default function LoginPage() {
  const router = useRouter()
  const [form, setForm] = useState({ email: "", password: "" })
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    seedDefaultUsers()
  }, [])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError("")
    const user = authenticate(form.email, form.password)
    setLoading(false)
    if (user) {
      localStorage.setItem("ssevp_session", JSON.stringify(user))
      router.push("/dashboard")
    } else {
      setError("E-mail ou senha invalidos.")
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950 px-4">
      <LoginCard className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center mx-auto mb-4">
            <ShieldCheck className="w-6 h-6 text-white" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Bem-vindo ao SSEVP</h2>
          <p className="text-slate-600 dark:text-slate-400 mt-2">
            Sistema de Sinalizacao de Emergencia para Viaturas com Privilegio<br />
            Painel Administrativo - TFC Universidade Kimpa Vita
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">E-mail institucional</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
              <input
                type="email"
                className="w-full pl-10 pr-3 py-3 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-800 dark:text-white placeholder:text-slate-500"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="seuemail@kimpa vita.ao"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Senha</label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
              <input
                type="password"
                className="w-full pl-10 pr-3 py-3 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-800 dark:text-white placeholder:text-slate-500"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
                required
              />
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300 text-sm border border-red-100 dark:border-red-800">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors"
          >
            {loading ? "A entrar..." : "Entrar no Painel"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-700 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Contas pre-cadastradas:<br />
            <span className="text-sm font-medium text-slate-900 dark:text-white">
              nsumbo@kimpa vita.ao / clemente@kimpa vita.ao
            </span><br />
            Senha: <code className="text-xs bg-slate-200 dark:bg-slate-800 px-1.5 py-0.5 rounded text-red-600">ssevp2026</code>
          </p>
        </div>

        <div className="mt-6 text-center">
          <Link href="/dashboard/cadastro" className="text-sm text-blue-600 hover:underline font-medium">
            Criar nova conta de administrador →
          </Link>
        </div>
      </LoginCard>
    </div>
  )
}
