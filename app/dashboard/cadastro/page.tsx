"use client"

import { useState } from "react"
import { registerUser, getUsers, seedDefaultUsers } from "@/lib/auth"
import { UserPlus, Mail, ShieldCheck, Users } from "lucide.react"
import Link from "next/link"

function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 shadow-sm p-6 ${className}`}>
      {children}
    </div>
  )
}

export default function CadastroPage() {
  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "" })
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    seedDefaultUsers()
  }, [])

  const users = getUsers()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (form.password !== form.confirmPassword) {
      setMessage({ type: "error", text: "As senhas não coincidem." })
      return
    }
    if (form.password.length < 6) {
      setMessage({ type: "error", text: "A senha deve ter pelo menos 6 caracteres." })
      return
    }
    setSubmitting(true)
    const user = registerUser({
      name: form.name,
      email: form.email,
      password: form.password,
      role: "admin",
    })
    setSubmitting(false)
    if (user) {
      setMessage({ type: "success", text: "Conta criada com sucesso!" })
      setForm({ name: "", email: "", password: "", confirmPassword: "" })
    } else {
      setMessage({ type: "error", text: "Este e-mail já está cadastrado." })
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Cadastro de Contas</h2>
          <p className="text-slate-600 dark:text-slate-400">
            Cadastre as contas de administrador (ex: sua e do colega) para acesso ao painel SSEVP.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-green-600" />
          <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
            {users.length} conta(s) cadastrada(s)
          </span>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3 lg:grid-cols-4">
        <Card className="col-span-2 lg:col-span-3">
          <h3 className="font-bold text-slate-900 dark:text-white mb-6">Nova Conta de Administrador</h3>
          <form onSubmit={handleSubmit} className="space-y-4 max-w-md">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Nome completo</label>
              <input
                className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-800 dark:text-white"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ex: Nsumbo António Ngombo"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">E-mail institucional</label>
              <input
                type="email"
                className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-800 dark:text-white"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="exemplo@kimpa vita.ao"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Senha</label>
              <input
                type="password"
                className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-800 dark:text-white"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Confirmar senha</label>
              <input
                type="password"
                className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-800 dark:text-white"
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                placeholder="••••••••"
                required
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full px-4 py-3 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg transition-colors"
            >
              {submitting ? "A criar..." : "Criar Conta"}
            </button>
          </form>
          {message && (
            <div className={`mt-4 p-4 rounded-lg text-sm ${
              message.type === "success"
                ? "bg-green-50 text-green-800 border border-green-100 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800"
                : "bg-red-50 text-red-800 border border-red-100 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800"
            }`}>
              {message.text}
            </div>
          )}
        </Card>

        <Card>
          <h3 className="font-bold text-slate-900 dark:text-white mb-4">Contas sugeridas</h3>
          <div className="space-y-3 text-sm">
            <div className="flex items-center gap-3 p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800">
              <UserPlus className="w-5 h-5 text-blue-600" />
              <div>
                <div className="font-semibold text-slate-900 dark:text-white">Nsumbo António Ngombo</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">nsumbo@kimpa vita.ao</div>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-lg bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-800">
              <Users className="w-5 h-5 text-indigo-600" />
              <div>
                <div className="font-semibold text-slate-900 dark:text-white">Clemente Manuel Dinis José</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">clemente@kimpa vita.ao</div>
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">
              Senha padrão para ambas: <code className="bg-slate-200 dark:bg-slate-700 px-1 py-0.5 rounded text-red-600">ssevp2026</code>
            </p>
          </div>
        </Card>

        <Card>
          <h3 className="font-bold text-slate-900 dark:text-white mb-4">Instruções</h3>
          <ul className="text-sm text-slate-600 dark:text-slate-400 space-y-2 list-disc pl-5">
            <li>Cada conta tem acesso total ao painel administrativo.</li>
            <li>Os dados são armazenados localmente no navegador (localStorage).</li>
            <li>Exporte os relatórios em PDF/CSV para incluir no TFC.</li>
            <li>Altere as senhas após o primeiro acesso.</li>
          </ul>
        </Card>
      </div>

      <div className="flex justify-end">
        <Link href="/login" className="text-sm text-blue-600 hover:underline">
          Já tem conta? Faça login
        </Link>
      </div>
    </div>
  )
}
