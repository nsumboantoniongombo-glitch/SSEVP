"use client"

import { useState } from "react"
import { getSession, updateUserCredentials, getUsers } from "@/lib/auth"

function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 shadow-sm p-6 ${className}`}>
      {children}
    </div>
  )
}

export default function CredenciaisPage() {
  const user = getSession()
  const [form, setForm] = useState({ name: "", email: "", password: "", newPassword: "" })
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (user) {
    setForm({ name: user.name, email: user.email, password: "", newPassword: "" })
  }

  const users = getUsers()
  const currentUser = users.find((u) => u.id === user?.id)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    setSubmitting(true)
    const updates: Partial<{ name: string; email: string; password: string }> = {}
    if (form.name.trim()) updates.name = form.name
    if (form.email.trim()) updates.email = form.email
    if (form.newPassword.trim()) {
      if (form.newPassword.length < 6) {
        setSubmitting(false)
        setMessage({ type: "error", text: "A senha deve ter pelo menos 6 caracteres." })
        return
      }
      updates.password = form.newPassword
    }
    const updated = updateUserCredentials(user.id, updates)
    setSubmitting(false)
    if (updated) {
      // Atualizar sessão com novos dados
      const sessionUser = { ...user, ...updates }
      localStorage.setItem("ssevp_session", JSON.stringify(sessionUser))
      setMessage({ type: "success", text: "Credenciais atualizadas com sucesso!" })
    } else {
      setMessage({ type: "error", text: "Erro ao atualizar credenciais." })
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Minhas Credenciais</h2>
        <p className="text-slate-600 dark:text-slate-400">
          Edite os seus dados de acesso ao painel administrativo SSEVP.
        </p>
      </div>

      <Card className="max-w-2xl">
        <h3 className="font-bold text-slate-900 dark:text-white mb-6">Dados da Conta</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Nome completo</label>
            <input
              className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-800 dark:text-white"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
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
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Nova senha (opcional)</label>
            <input
              type="password"
              className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-800 dark:text-white"
              value={form.newPassword}
              onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
              placeholder="•••••••• (deixe em branco para não alterar)"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full px-4 py-3 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg transition-colors"
          >
            {submitting ? "A guardar..." : "Guardar Alterações"}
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
        <h3 className="font-bold text-slate-900 dark:text-white mb-4">Informações da Sessão</h3>
        <div className="space-y-3 text-sm text-slate-600 dark:text-slate-400">
          <div className="flex justify-between">
            <span>Utilizador:</span>
            <span className="font-semibold text-slate-900 dark:text-white">{currentUser?.name}</span>
          </div>
          <div className="flex justify-between">
            <span>E-mail:</span>
            <span className="font-semibold text-slate-900 dark:text-white">{currentUser?.email}</span>
          </div>
          <div className="flex justify-between">
            <span>ID do dispositivo:</span>
            <span className="font-semibold text-slate-900 dark:text-white truncate">{currentUser?.deviceId}</span>
          </div>
          <div className="flex justify-between">
            <span>Conta criada em:</span>
            <span className="font-semibold text-slate-900 dark:text-white">{new Date(currentUser?.createdAt || 0).toLocaleDateString("pt-AO")}</span>
          </div>
          <div className="flex justify-between">
            <span>Total de administradores:</span>
            <span className="font-semibold text-slate-900 dark:text-white">{users.length}</span>
          </div>
        </div>
      </Card>
    </div>
  )
}
