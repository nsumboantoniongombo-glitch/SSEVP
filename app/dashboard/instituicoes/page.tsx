"use client"

import { useEffect, useState } from "react"
import {
  getInstitutions,
  addInstitution,
  deleteInstitution,
  INSTITUTION_LABELS,
} from "@/lib/data"
import { Plus, Trash2, Edit3, Building2, BarChart3 } from "lucide-react"
import Link from "next/link"

function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 shadow-sm p-6 ${className}`}>
      {children}
    </div>
  )
}

export default function InstituicoesPage() {
  const [insts, setInsts] = useState<ReturnType<typeof getInstitutions>>([])
  const [name, setName] = useState("")
  const [type, setType] = useState<"hospital" | "bombeiros" | "policia" | "viacao_transito">("hospital")
  const [address, setAddress] = useState("")
  const [contact, setContact] = useState("")
  const [open, setOpen] = useState(false)

  useEffect(() => {
    setInsts(getInstitutions())
  }, [])

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    const newInst = addInstitution({ name, type, address, contact })
    setInsts([...insts, newInst])
    setName("")
    setType("hospital")
    setAddress("")
    setContact("")
    setOpen(false)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Instituições</h2>
          <p className="text-slate-600 dark:text-slate-400">
            Gerencie as instituições parceiras. Ao clicar numa, visualize as entrevistas recolhidas e estatísticas.
          </p>
        </div>
        <button
          onClick={() => setOpen(true)}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          <Plus className="w-4 h-4" /> Adicionar Instituição
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {insts.length === 0 ? (
          <div className="col-span-full text-center py-12 text-slate-500 dark:text-slate-400">
            <Building2 className="w-10 h-10 mx-auto mb-2 opacity-50" />
            <p>Nenhuma instituição cadastrada.</p>
          </div>
        ) : (
          insts.map((inst) => (
            <Card key={inst.id}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      {INSTITUTION_LABELS[inst.type]}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">{inst.name}</h3>
                  {inst.address && (
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">{inst.address}</p>
                  )}
                  {inst.contact && (
                    <p className="text-sm text-slate-500 dark:text-slate-400">{inst.contact}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/dashboard/instituicoes/${inst.id}`}
                    className="w-8 h-8 flex items-center justify-center rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors"
                  >
                    <BarChart3 className="w-4 h-4" />
                  </Link>
                  <button
                    onClick={() => deleteInstitution(inst.id)}
                    className="w-8 h-8 flex items-center justify-center rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      {open && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setOpen(false)}>
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-lg p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Nova Instituição</h3>
            <form onSubmit={handleAdd} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Nome</label>
                <input
                  className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-900 dark:text-white"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Hospital Geral do Uíge"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Tipo</label>
                <select
                  className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-900 dark:text-white"
                  value={type}
                  onChange={(e) => setType(e.target.value as any)}
                >
                  <option value="hospital">Hospital</option>
                  <option value="bombeiros">Bombeiros</option>
                  <option value="policia">Polícia Nacional</option>
                  <option value="viacao_transito">Viação e Trânsito</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Endereço</label>
                <input
                  className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-900 dark:text-white"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Ex: Uíge, Angola"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Contacto</label>
                <input
                  className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-900 dark:text-white"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="Telefone / e-mail"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
