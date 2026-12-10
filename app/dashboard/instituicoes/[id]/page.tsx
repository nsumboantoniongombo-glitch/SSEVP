"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import {
  getInstitutions,
  getInterviews,
  addInterview,
  INSTITUTION_LABELS,
  ROLE_LABELS,
} from "@/lib/data"
import { ArrowLeft, Plus, FileText, Users, BarChart3, Trash2, Search } from "lucide.react"
import Link from "next/link"

function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 shadow-sm p-6 ${className}`}>
      {children}
    </div>
  )
}

const ROLES = [
  { value: "diretor", label: "Director / Comandante / Responsável Institucional" },
  { value: "motorista", label: "Motorista de Viatura Prioritária" },
  { value: "tecnico", label: "Responsável Técnico" },
  { value: "outro", label: "Outro Responsável" },
]

export default function InstituicaoDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string

  const [inst, setInst] = useState<any>(null)
  const [interviews, setInterviews] = useState<any[]>([])
  const [openModal, setOpenModal] = useState(false)
  const [selectedRole, setSelectedRole] = useState<"diretor" | "motorista" | "tecnico" | "outro">("diretor")
  const [search, setSearch] = useState("")

  useEffect(() => {
    const institutions = getInstitutions()
    const institution = institutions.find((i) => i.id === id)
    setInst(institution || null)
    if (institution) {
      setInterviews(getInterviews().filter((i) => i.institutionId === id))
    }
  }, [id])

  const handleAddInterview = () => {
    if (!inst) return
    router.push(`/dashboard/formularios/novo?instituicaoId=${inst.id}&instituicaoNome=${encodeURIComponent(inst.name)}&role=${selectedRole}`)
    setOpenModal(false)
  }

  const filtered = interviews.filter((i) => {
    const q = search.toLowerCase()
    return (
      (i.name || "").toLowerCase().includes(q) ||
      (i.cargo || "").toLowerCase().includes(q) ||
      (i.role || "").toLowerCase().includes(q)
    )
  })

  if (!inst) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-slate-500 dark:text-slate-400">
        <p className="text-lg">Instituição não encontrada.</p>
        <Link href="/dashboard/instituicoes" className="mt-4 text-blue-600 hover:underline">
          Voltar às instituições
        </Link>
      </div>
    )
  }

  const roleLabel = ROLE_LABELS.find((r) => r.value === inst.type)?.label || inst.type

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <Link href="/dashboard/instituicoes" className="text-sm text-blue-600 hover:underline mb-2 flex items-center gap-1">
            <ArrowLeft className="w-4 h-4" /> Todas as instituições
          </Link>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{inst.name}</h2>
          <p className="text-slate-600 dark:text-slate-400">{roleLabel}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => { setOpenModal(true) }}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <Plus className="w-4 h-4" /> Nova Entrevista
          </button>
        </div>
      </div>

      {openModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setOpenModal(false)}>
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-lg p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Selecionar tipo de entrevistado</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
              Escolha o perfil da pessoa a ser entrevistada. O questionário será adaptado conforme o tipo selecionado.
            </p>
            <div className="space-y-2">
              {ROLES.map((r) => (
                <button
                  key={r.value}
                  onClick={() => { setSelectedRole(r.value as any); handleAddInterview() }}
                  className={`w-full text-left px-4 py-3 rounded-lg border transition-colors ${
                    selectedRole === r.value
                      ? "bg-blue-50 border-blue-200 text-blue-700"
                      : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                  }`}
                >
                  {ROLES.find((x) => x.value === r.value)!.label}
                </button>
              )}
              <button
                onClick={() => setOpenModal(false)}
                className="w-full mt-4 text-sm text-slate-500 hover:underline"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Entrevistas Recolhidas</h3>
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Buscar por nome, cargo ou função..."
                className="w-full pl-9 pr-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-900 dark:text-white"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-3">
            {filtered.length === 0 ? (
              <div className="text-center py-8 text-slate-500 dark:text-slate-400">
                <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>Nenhuma entrevista registada para esta instituição.</p>
              </div>
            ) : (
              filtered.map((int) => (
                <Card key={int.id}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          {ROLE_LABELS[int.role as keyof typeof ROLE_LABELS] || int.role}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-700">
                          {int.data}
                        </span>
                      </div>
                      <h4 className="font-bold text-slate-900 dark:text-white">{int.name || "Sem nome"}</h4>
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        {int.cargo || "Sem cargo definido"} • {int.local || ""}
                      </p>
                      <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                        Entrevistador: {int.entrevistador}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        className="w-8 h-8 flex items-center justify-center rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100"
                      >
                        <FileText className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          const list = getInterviews().filter((i) => i.id !== int.id)
                          localStorage.setItem("ssevp_entrevistas", JSON.stringify(list))
                          setInterviews(filtered.filter((i) => i.id !== int.id))
                        }}
                        className="w-8 h-8 flex items-center justify-center rounded-lg bg-red-50 text-red-600 hover:bg-red-100"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>
        </div>

        <div className="w-full md:w-80">
          <Card>
            <h3 className="font-bold text-slate-900 dark:text-white mb-4">Resumo da Instituição</h3>
            <div className="space-y-4 text-sm">
              <div className="flex justify-between border-b border-slate-200 dark:border-slate-700 pb-2">
                <span className="text-slate-500">Total de entrevistas</span>
                <span className="font-semibold text-slate-900 dark:text-white">{interviews.length}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 dark:border-slate-700 pb-2">
                <span className="text-slate-500">Tipo</span>
                <span className="font-semibold text-slate-900 dark:text-white">{inst.type}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 dark:border-slate-700 pb-2">
                <span className="text-slate-500">Endereço</span>
                <span className="font-semibold text-slate-900 dark:text-white truncate">{inst.address || "—"}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 dark:border-slate-700 pb-2">
                <span className="text-slate-500">Contacto</span>
                <span className="font-semibold text-slate-900 dark:text-white truncate">{inst.contact || "—"}</span>
              </div>
              <div className="pt-2">
                <Link
                  href={`/dashboard/relatorios?instituicao=${inst.id}&tipo=entrevista`}
                  className="text-sm text-blue-600 hover:underline flex items-center gap-1"
                >
                  <BarChart3 className="w-3 h-3" /> Gerar relatório desta instituição
                </Link>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
