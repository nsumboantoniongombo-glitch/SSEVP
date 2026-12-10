"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { getInstitutions, getInterviews, addInterview, INSTITUTION_LABELS, ROLE_LABELS } from "@/lib/data"
import InterviewForm from "@/components/InterviewForm"
import { Plus, FileText, Building2, Users, Filter, Search } from "lucide.react"
import Link from "next/link"

function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 shadow-sm p-6 ${className}`}>
      {children}
    </div>
  )
}

export default function FormulariosPage() {
  const router = useRouter()
  const [insts, setInsts] = useState<ReturnType<typeof getInstitutions>>([])
  const [interviews, setInterviews] = useState<ReturnType<typeof getInterviews>>([])
  const [openForm, setOpenForm] = useState(false)
  const [selectedInst, setSelectedInst] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const [roleFilter, setRoleFilter] = useState<string>("")

  useEffect(() => {
    setInsts(getInstitutions())
    setInterviews(getInterviews())
  }, [])

  const filtered = interviews.filter((i) => {
    const q = search.toLowerCase()
    const matchInst = !selectedInst || i.institutionId === selectedInst
    const matchRole = !roleFilter || i.role === roleFilter
    const matchText =
      (i.name || "").toLowerCase().includes(q) ||
      (i.cargo || "").toLowerCase().includes(q) ||
      (i.institutionName || "").toLowerCase().includes(q)
    return matchInst && matchRole && matchText
  })

  const handleNew = () => {
    if (!selectedInst) {
      router.push(`/dashboard/formularios/novo`)
      setOpenForm(true)
      return
    }
    const inst = insts.find((i) => i.id === selectedInst)
    setOpenForm(true)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Entrevistas e Formulários</h2>
          <p className="text-slate-600 dark:text-slate-400">
            Informatize os guiões de entrevista (C1-C4) do dossiê SSEVP. Selecione o tipo de entrevistado (director, motorista, técnico ou outro) e preencha o formulário oficial.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={selectedInst || ""}
            onChange={(e) => setSelectedInst(e.target.value || null)}
            className="border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 dark:bg-slate-800 dark:text-white"
          >
            <option value="">Todas as instituições</option>
            {insts.map((i) => (
              <option key={i.id} value={i.id}>{i.name}</option>
            ))}
          </select>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 dark:bg-slate-800 dark:text-white"
          >
            <option value="">Todos os tipos</option>
            <option value="diretor">Director / Comandante</option>
            <option value="motorista">Motorista</option>
            <option value="tecnico">Técnico</option>
            <option value="outro">Outro responsável</option>
          </select>
          <button
            onClick={handleNew}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <Plus className="w-4 h-4" /> Nova Entrevista
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 mb-4">
        <Search className="w-4 h-4 text-slate-400" />
        <input
          type="text"
          placeholder="Buscar entrevistas por nome, cargo ou instituição..."
          className="w-full border border-slate-300 dark:border-slate-600 rounded-lg pl-9 pr-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-800 dark:text-white"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="grid gap-4">
        {filtered.length === 0 ? (
          <div className="col-span-full text-center py-12 text-slate-500 dark:text-slate-400">
            <FileText className="w-10 h-10 mx-auto mb-2 opacity-50" />
            <p>Nenhuma entrevista encontrada.</p>
          </div>
        ) : (
          filtered.map((int) => (
            <Card key={int.id}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      {INSTITUTION_LABELS[int.institutionName || ""] || int.institutionName}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-700">
                      {ROLE_LABELS[int.role as keyof typeof ROLE_LABELS] || int.role}
                    </span>
                  </div>
                  <h4 className="font-bold text-slate-900 dark:text-white">{int.name || "Sem nome"}</h4>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {int.cargo || ""} • {int.local || ""} • {int.data}
                  </p>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                    Entrevistador: {int.entrevistador || "—"}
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
                      setInterviews(list)
                    }}
                    className="w-8 h-8 flex items-center justify-center rounded-lg bg-red-50 text-red-600 hover:bg-red-100"
                  >
                    <Users className="w-4 h-4" /> {/* using users as delete icon placeholder */}
                  </button>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      <InterviewForm
        open={openForm}
        onClose={() => setOpenForm(false)}
        institutionId={selectedInst || undefined}
        institutionName={insts.find((i) => i.id === selectedInst)?.name || undefined}
        defaultRole={undefined}
        onSuccess={() => {
          setInterviews(getInterviews())
        }}
      />
    </div>
  )
}
