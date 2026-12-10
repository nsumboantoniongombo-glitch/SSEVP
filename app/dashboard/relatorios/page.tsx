"use client"

import { useEffect, useState } from "react"
import {
  getInstitutions,
  getInterviews,
  getCitizenSurveys,
  INSTITUTION_LABELS,
  ROLE_LABELS,
} from "@/lib/data"
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell
} from "recharts"
import jsPDF from "jspdf"
import "jspdf-autotable"
import Papa from "papaparse"
import { Download, FileText, BarChart3, Users, Print, Filter, RefreshCw, Share2 } from "lucide-react"
import Link from "next/link"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4"]

export default function RelatoriosPage() {
  const [insts, setInsts] = useState<ReturnType<typeof getInstitutions>>([])
  const [interviews, setInterviews] = useState<ReturnType<typeof getInterviews>>([])
  const [surveys, setSurveys] = useState<ReturnType<typeof getCitizenSurveys>>([])
  const [filterInst, setFilterInst] = useState<string>("")
  const [activeTab, setActiveTab] = useState<"entrevistas" | "cidadaos" | "geral">("entrevistas")
  const [includeImported, setIncludeImported] = useState<boolean>(true)
  const [showMigrationPrompt, setShowMigrationPrompt] = useState<boolean>(false)

  useEffect(() => {
    setInsts(getInstitutions())
    setInterviews(getInterviews())
    setSurveys(getCitizenSurveys())
  }, [])

  const hasImported =
    interviews.some((i) => i._importedFrom) || surveys.some((s) => s._importedFrom)

  const filteredInterviews = interviews.filter((i) => {
    const matchInst = !filterInst || i.institutionId === filterInst
    return includeImported ? matchInst : matchInst && !i._importedFrom
  })

  const filteredSurveys = surveys.filter((s) => includeImported || !s._importedFrom)

  const roleCounts: Record<string, number> = {}
  filteredInterviews.forEach((i) => {
    roleCounts[i.role] = (roleCounts[i.role] || 0) + 1
  })

  const performExport = (format: "csv" | "pdf") => {
    const data = activeTab === "entrevistas" ? filteredInterviews : filteredSurveys
    if (format === "csv") {
      const csv = Papa.unparse(data)
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.setAttribute("href", url)
      link.setAttribute("download", `ssevp_${activeTab}_${new Date().toISOString().slice(0, 10)}.csv`)
      link.style.visibility = "hidden"
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    } else {
      const doc = new jsPDF()
      const title = activeTab === "entrevistas" ? "Relatório de Entrevistas SSEVP" : "Relatório de Inquéritos aos Cidadãos SSEVP"
      doc.setFontSize(18)
      doc.setTextColor(40, 40, 40)
      doc.text(title, 20, 20)
      doc.setFontSize(12)
      doc.setTextColor(100, 100, 100)
      doc.text(`Gerado em: ${new Date().toLocaleDateString("pt-AO")}`, 20, 30)
      doc.text(`Inclui dados importados: ${includeImported ? "Sim" : "Não"}`, 20, 38)
      doc.text(`Total de registos: ${data.length}`, 20, 46)

      if (activeTab === "entrevistas" && data.length > 0) {
        const tableData = data.map((i) => [
          i.institutionName,
          ROLE_LABELS[i.role as keyof typeof ROLE_LABELS] || i.role,
          i.name || "—",
          i.cargo || "—",
          i.data,
          i.entrevistador || "—",
          i._importedFrom ? `Importado de ${i._importedFrom}` : "Local",
        ])
        ;(doc as any).autoTable({
          head: [["Instituição", "Tipo", "Nome", "Cargo", "Data", "Entrevistador", "Origem"]],
          body: tableData,
          startY: 55,
          theme: "striped",
          headStyles: { fillColor: [59, 130, 246] },
        })
      } else if (data.length > 0) {
        const tableData = data.map((s) => [
          s.faixaEtaria,
          s.ocupacao,
          s.relacaoTransito,
          s.createdAt.slice(0, 10),
          s._importedFrom ? `Importado de ${s._importedFrom}` : "Local",
        ])
        ;(doc as any).autoTable({
          head: [["Faixa Etária", "Ocupação", "Relação com Trânsito", "Data", "Origem"]],
          body: tableData,
          startY: 55,
          theme: "striped",
          headStyles: { fillColor: [16, 185, 129] },
        })
      }

      doc.save(`ssevp_${activeTab}_${new Date().toISOString().slice(0, 10)}.pdf`)
    }
  }

  const handleExport = (format: "csv" | "pdf") => {
    if (hasImported && activeTab !== "geral") {
      setShowMigrationPrompt(true)
      return
    }
    performExport(format)
  }

  const handleMigrationChoice = (choice: "importados" | "locais" | "cancelar", format: "csv" | "pdf") => {
    setShowMigrationPrompt(false)
    if (choice === "cancelar") return
    setIncludeImported(choice === "importados")
    performExport(format)
  }

  const formatDate = (iso: string) => new Date(iso).toLocaleString("pt-AO")

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Relatórios e Exportação</h2>
          <p className="text-slate-600 dark:text-slate-400">
            Gere relatórios estatísticos em PDF e CSV para integração no capítulo de análise e interpretação de dados do TFC. Pode incluir ou excluir dados importados do colega.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={filterInst}
            onChange={(e) => setFilterInst(e.target.value)}
            className="border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 dark:bg-slate-800 dark:text-white"
          >
            <option value="">Todas as instituições</option>
            {insts.map((i) => (
              <option key={i.id} value={i.id}>{i.name}</option>
            ))}
          </select>
        </div>
      </div>

      {hasImported && activeTab !== "geral" && (
        <div className="flex items-center gap-2 p-4 rounded-lg bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800">
          <Share2 className="w-4 h-4 text-yellow-600 dark:text-yellow-400" />
          <span className="text-sm text-yellow-700 dark:text-yellow-300">
            Existem dados importados no sistema. Ao gerar o relatório, escolha se deseja incluí-los.
          </span>
        </div>
      )}

      <div className="flex gap-2 mb-4 border-b border-slate-200 dark:border-slate-700 pb-2">
        {["entrevistas", "cidadaos", "geral"] as const.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium transition-colors rounded-lg ${
              activeTab === tab
                ? "bg-blue-600 text-white"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
            }`}
          >
            {tab === "entrevistas" ? "Entrevistas (Inst.)" : tab === "cidadaos" ? "Cidadãos (Inquérito)" : "Geral"}
          </button>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {activeTab === "entrevistas" && (
          <>
            <Card>
              <CardHeader>
                <CardTitle>Total de Entrevistas</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-blue-600">{filteredInterviews.length}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Instituições com Dados</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-green-600">
                  {new Set(filteredInterviews.map((i) => i.institutionId)).size}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Entrevistas por Tipo</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-purple-600">
                  {Object.keys(roleCounts).length}
                </div>
              </CardContent>
            </Card>
          </>
        )}
        {activeTab === "cidadaos" && (
          <>
            <Card>
              <CardHeader>
                <CardTitle>Total de Inquéritos</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-green-600">{filteredSurveys.length}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Meta de Amostragem</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-indigo-600">150</div>
                <p className="text-xs text-slate-500 mt-1">Proposto no dossiê (n=150)</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Progresso</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-orange-600">
                  {Math.round((filteredSurveys.length / 150) * 100)}%
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {activeTab === "entrevistas" && (
          <Card className="col-span-2">
            <CardHeader>
              <CardTitle>Entrevistas por Tipo de Entrevistado</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between mb-4">
                <div className="flex gap-2">
                  <button
                    onClick={() => handleExport("csv")}
                    className="text-xs flex items-center gap-1 text-slate-600 hover:text-blue-600"
                  >
                    <Download className="w-3 h-3" /> CSV
                  </button>
                  <button
                    onClick={() => handleExport("pdf")}
                    className="text-xs flex items-center gap-1 text-slate-600 hover:text-red-600"
                  >
                    <FileText className="w-3 h-3" /> PDF
                  </button>
                </div>
              </div>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={Object.entries(roleCounts).map(([role, value]) => ({ name: ROLE_LABELS[role as keyof typeof ROLE_LABELS] || role, value }))}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        )}
        {activeTab === "cidadaos" && (
          <Card>
            <CardHeader>
              <CardTitle>Faixa Etária dos Cidadãos</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between mb-4">
                <div className="flex gap-2">
                  <button
                    onClick={() => handleExport("csv")}
                    className="text-xs flex items-center gap-1 text-slate-600 hover:text-blue-600"
                  >
                    <Download className="w-3 h-3" /> CSV
                  </button>
                  <button
                    onClick={() => handleExport("pdf")}
                    className="text-xs flex items-center gap-1 text-slate-600 hover:text-red-600"
                  >
                    <FileText className="w-3 h-3" /> PDF
                  </button>
                </div>
              </div>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={[
                        { name: "18-25", value: filteredSurveys.filter((s) => s.faixaEtaria === "18 a 25").length },
                        { name: "26-35", value: filteredSurveys.filter((s) => s.faixaEtaria === "26 a 35").length },
                        { name: "36-45", value: filteredSurveys.filter((s) => s.faixaEtaria === "36 a 45").length },
                        { name: "46-55", value: filteredSurveys.filter((s) => s.faixaEtaria === "46 a 55").length },
                        { name: "55+", value: filteredSurveys.filter((s) => s.faixaEtaria === "Mais de 55").length },
                      ]}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      labelLine
                    >
                      {COLORS.map((color, index) => (
                        <Cell key={`cell-${index}`} fill={color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Tabela de Dados</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left text-slate-600 dark:text-slate-300">
                <thead className="text-xs text-slate-700 dark:text-slate-400 uppercase bg-slate-50 dark:bg-slate-800/50">
                  <tr>
                    {activeTab === "entrevistas" ? (
                      <>
                        <th className="px-4 py-3">Instituição</th>
                        <th className="px-4 py-3">Tipo</th>
                        <th className="px-4 py-3">Nome</th>
                        <th className="px-4 py-3">Cargo</th>
                        <th className="px-4 py-3">Data</th>
                        <th className="px-4 py-3">Origem</th>
                      </>
                    ) : (
                      <>
                        <th className="px-4 py-3">Faixa Etária</th>
                        <th className="px-4 py-3">Ocupação</th>
                        <th className="px-4 py-3">Relação Trânsito</th>
                        <th className="px-4 py-3">Data</th>
                        <th className="px-4 py-3">Origem</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {(activeTab === "entrevistas" ? filteredInterviews : filteredSurveys).map((row, i) => (
                    <tr key={i} className="border-b border-slate-100 dark:border-slate-700/50 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      {activeTab === "entrevistas" ? (
                        <>
                          <td className="px-4 py-3">{row.institutionName}</td>
                          <td className="px-4 py-3">{ROLE_LABELS[row.role as keyof typeof ROLE_LABELS] || row.role}</td>
                          <td className="px-4 py-3">{row.name || "—"}</td>
                          <td className="px-4 py-3">{row.cargo || "—"}</td>
                          <td className="px-4 py-3">{row.data}</td>
                          <td className="px-4 py-3 text-xs">
                            {row._importedFrom ? `Importado de ${row._importedFrom}` : "Local"}
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="px-4 py-3">{row.faixaEtaria}</td>
                          <td className="px-4 py-3">{row.ocupacao}</td>
                          <td className="px-4 py-3">{row.relacaoTransito}</td>
                          <td className="px-4 py-3">{row.createdAt.slice(0, 10)}</td>
                          <td className="px-4 py-3 text-xs">
                            {row._importedFrom ? `Importado de ${row._importedFrom}` : "Local"}
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {(activeTab === "entrevistas" ? filteredInterviews.length : filteredSurveys.length) === 0 && (
              <div className="text-center py-8 text-slate-500 dark:text-slate-400">Sem dados para exibir.</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Exportar Relatório</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
              Os relatórios contêm todos os dados recolhidos nos formulários de entrevistas e inquéritos, com indicação da origem (local ou importado), prontos para o capítulo de análise do TFC SSEVP.
            </p>
            <div className="space-y-3">
              <button
                onClick={() => handleExport("csv")}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
              >
                <Download className="w-4 h-4" /> Exportar CSV
              </button>
              <button
                onClick={() => handleExport("pdf")}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors"
              >
                <FileText className="w-4 h-4" /> Exportar PDF
              </button>
              <button
                onClick={() => window.print()}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              >
                <Print className="w-4 h-4" /> Imprimir Página
              </button>
            </div>
          </CardContent>
        </Card>
      </div>

      {showMigrationPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => setShowMigrationPrompt(false)}>
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Incluir dados importados?</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
              Existem dados importados do colega neste relatório. Deseja incluí-los?
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => handleMigrationChoice("importados", "csv")}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
              >
                Sim, incluir (CSV)
              </button>
              <button
                onClick={() => handleMigrationChoice("importados", "pdf")}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
              >
                Sim, incluir (PDF)
              </button>
              <button
                onClick={() => handleMigrationChoice("locais", "csv")}
                className="flex-1 bg-slate-600 hover:bg-slate-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
              >
                Não, apenas locais (CSV)
              </button>
              <button
                onClick={() => handleMigrationChoice("locais", "pdf")}
                className="flex-1 bg-slate-600 hover:bg-slate-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
              >
                Não, apenas locais (PDF)
              </button>
              <button
                onClick={() => handleMigrationChoice("cancelar", "csv")}
                className="flex-1 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 py-2 rounded-lg text-sm"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
