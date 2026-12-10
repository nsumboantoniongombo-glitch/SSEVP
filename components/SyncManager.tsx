"use client"

import { useState } from "react"
import {
  createSyncExport,
  getSyncExports,
  deleteSyncExport,
  createSyncImport,
  getSyncImports,
  updateSyncImportStatus,
  deleteSyncImport,
  mergeImportedData,
} from "@/lib/data"
import { getSession, getOtherAdmins } from "@/lib/auth"
import { Share2, Download, Upload, Mail, Clock, Calendar, Users, Check, X, ArrowRight } from "lucide.react"

function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 shadow-sm p-6 ${className}`}>
      {children}
    </div>
  )
}

export default function SyncManager() {
  const user = getSession()
  const [activeTab, setActiveTab] = useState<"partilhar" | "importar" | "recebidos">("partilhar")
  const [exports, setExports] = useState<ReturnType<typeof getSyncExports>>([])
  const [imports, setImports] = useState<ReturnType<typeof getSyncImports>>([])
  const [otherAdmins, setOtherAdmins] = useState<ReturnType<typeof getOtherAdmins>>([])
  const [shareFilter, setShareFilter] = useState<"all" | "day" | "week" | "month">("all")
  const [shareValue, setShareValue] = useState<string>("")
  const [shareJson, setShareJson] = useState<string>("")
  const [importJson, setImportJson] = useState<string>("")
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)

  const admin = user?.id ? otherAdmins.find((a) => a.id === user.id) : undefined

  // Inicializar
  if (user) {
    setExports(getSyncExports().filter((e) => e.exportedBy === user.id))
    setImports(getSyncImports().filter((i) => i.importedBy === user.id || i.sourceUserId === user.id))
    setOtherAdmins(getOtherAdmins(user.id))
  }

  const handleShare = () => {
    if (!user) return
    const exportData = createSyncExport(user.id, user.name, shareFilter, shareValue || undefined)
    const json = JSON.stringify(exportData, null, 2)
    setShareJson(json)
    setExports(getSyncExports().filter((e) => e.exportedBy === user.id))
    setMessage({ type: "success", text: "Dados preparados para partilha. Copie o JSON abaixo e envie ao colega." })
  }

  const handleImport = () => {
    if (!user) return
    try {
      const parsed = JSON.parse(importJson) as ReturnType<typeof createSyncExport>
      const targetAdmin = otherAdmins.find((a) => a.id === parsed.exportedBy)
      if (!targetAdmin) {
        setMessage({ type: "error", text: "Não foi possível identificar o utilizador origem." })
        return
      }
      createSyncImport(
        user.id,
        user.name,
        parsed.exportedBy,
        parsed.exportedByName,
        parsed.filter || "todos",
        parsed
      )
      setImportJson("")
      setImports(getSyncImports().filter((i) => i.importedBy === user.id || i.sourceUserId === user.id))
      setMessage({ type: "success", text: "Pedido de importação enviado ao colega. Aguarde a aceitação." })
    } catch {
      setMessage({ type: "error", text": "JSON inválido. Cole o código de partilha do colega." })
    }
  }

  const handleAcceptImport = (id: string) => {
    const item = imports.find((i) => i.id === id)
    if (!item) return
    updateSyncImportStatus(id, "accepted")
    mergeImportedData(item.data, { id: user!.id, name: user!.name })
    setImports(getSyncImports().filter((i) => i.importedBy === user!.id || i.sourceUserId === user!.id))
    setMessage({ type: "success", text: "Dados importados e mesclados com sucesso!" })
  }

  const handleRejectImport = (id: string) => {
    updateSyncImportStatus(id, "rejected")
    setImports(getSyncImports().filter((i) => i.importedBy === user!.id || i.sourceUserId === user!.id))
    setMessage({ type: "success", text: "Importação rejeitada." })
  }

  const handleDeleteExport = (index: number) => {
    deleteSyncExport(index)
    setExports(getSyncExports().filter((e) => e.exportedBy === user!.id))
  }

  const handleDeleteImport = (id: string) => {
    deleteSyncImport(id)
    setImports(getSyncImports().filter((i) => i.importedBy === user!.id || i.sourceUserId === user!.id))
  }

  const downloadJson = (json: string, filename: string) => {
    const blob = new Blob([json], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }

  const formatDate = (iso: string) => new Date(iso).toLocaleString("pt-AO")

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Sincronização de Dados</h2>
          <p className="text-slate-600 dark:text-slate-400">
            Partilhe e receba dados de entrevistas e inquéritos entre si e o colega administrador.
          </p>
        </div>
        <div className="flex gap-2 border-b border-slate-200 dark:border-slate-700 pb-2">
          {["partilhar", "importar", "recebidos"] as const.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 text-sm font-medium transition-colors rounded-lg ${
                activeTab === tab
                  ? "bg-blue-600 text-white"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              {tab === "partilhar" ? "Partilhar Dados" : tab === "importar" ? "Importar Dados" : "Dados Recebidos"}
            </button>
          ))}
        </div>
      </div>

      {activeTab === "partilhar" && (
        <Card>
          <div className="space-y-4">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white mb-3">Selecionar período para partilha</h3>
              <div className="flex gap-3">
                {["all", "day", "week", "month"] as const.map((f) => (
                  <button
                    key={f}
                    onClick={() => {
                      setShareFilter(f)
                      setShareValue("")
                    }}
                    className={`px-3 py-2 rounded-lg border text-sm transition-colors ${
                      shareFilter === f
                        ? "bg-blue-600 border-blue-600 text-white"
                        : "bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                    }`}
                  >
                    {f === "all" ? "Todos" : f === "day" ? "Últimas 24h" : f === "week" ? "Última semana" : "Último mês"}
                  </button>
                ))}
              </div>
              {shareFilter !== "all" && (
                <div className="mt-3">
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Data específica (opcional)
                  </label>
                  <input
                    type="datetime-local"
                    className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 dark:bg-slate-800 dark:text-white"
                    value={shareValue}
                    onChange={(e) => setShareValue(e.target.value)}
                  />
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={handleShare}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors"
              >
                <Share2 className="w-4 h-4" /> Preparar Partilha
              </button>
            </div>

            {shareJson && (
              <div className="mt-4 border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
                <div className="bg-slate-100 dark:bg-slate-900/50 px-3 py-2 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase">Código de Partilha (JSON)</span>
                  <button
                    onClick={() => downloadJson(shareJson, `ssevp_partilha_${new Date().toISOString().slice(0, 10)}.json`)}
                    className="text-xs flex items-center gap-1 text-blue-600 hover:text-blue-700"
                  >
                    <Download className="w-3 h-3" /> Baixar ficheiro
                  </button>
                </div>
                <textarea
                  className="w-full h-48 font-mono text-xs bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 p-3 border-0 focus:outline-none"
                  value={shareJson}
                  readOnly
                />
              </div>
            )}
          </div>
        </Card>
      )}

      {activeTab === "importar" && (
        <Card>
          <div className="space-y-4">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white mb-3">Importar dados do colega</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">
                Cole aqui o código JSON que o colega gerou na opção "Partilhar Dados". O sistema vai enviar um pedido de importação para ele.
              </p>
            </div>

            <textarea
              className="w-full h-64 font-mono text-xs bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 p-3 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              value={importJson}
              onChange={(e) => setImportJson(e.target.value)}
              placeholder="Cole o JSON de partilha aqui..."
            />

            <div className="flex items-center gap-3">
              <button
                onClick={handleImport}
                className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors"
              >
                <Upload className="w-4 h-4" /> Enviar Pedido de Importação
              </button>
            </div>
          </div>
        </Card>
      )}

      {activeTab === "recebidos" && (
        <Card>
          <div className="space-y-4">
            <h3 className="font-bold text-slate-900 dark:text-white mb-3">Pedidos de Importação</h3>
            {imports.length === 0 ? (
              <div className="text-center py-8 text-slate-500 dark:text-slate-400">
                <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>Nenhum pedido de importação encontrado.</p>
              </div>
            ) : (
              imports.map((item) => (
                <Card key={item.id} className="p-4 border-t-2 border-t-transparent">
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          De: {item.sourceUserName}
                        </span>
                        <span className={`text-xs px-2 py-0.5 rounded ${
                          item.status === "pending"
                            ? "bg-yellow-100 text-yellow-700"
                            : item.status === "accepted"
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}>
                          {item.status === "pending" ? "Pendente" : item.status === "accepted" ? "Aceite" : "Rejeitado"}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700 dark:text-slate-300">
                        Período: {item.filter} {item.data.filterValue ? `• ${item.data.filterValue}` : ""}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {item.interviewsCount} entrevista(s) • {item.surveysCount} inquérito(s)
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Enviado em: {formatDate(item.importedAt)}
                      </p>
                    </div>
                  </div>
                  {item.status === "pending" && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleAcceptImport(item.id)}
                        className="flex-1 bg-green-600 hover:bg-green-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
                      >
                        <Check className="w-4 h-4 mr-2" /> Aceitar e Mesclar
                      </button>
                      <button
                        onClick={() => handleRejectImport(item.id)}
                        className="px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <X className="w-4 h-4" /> Rejeitar
                      </button>
                    </div>
                  )}
                  {item.status !== "pending" && (
                    <button
                      onClick={() => handleDeleteImport(item.id)}
                      className="text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 underline"
                    >
                      Remover registo
                    </button>
                  )}
                </Card>
              ))
            )}
          </div>
        </Card>
      )}

      {message && (
        <div className={`p-4 rounded-lg text-sm ${
          message.type === "success"
            ? "bg-green-50 text-green-800 border border-green-100 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800"
            : "bg-red-50 text-red-800 border border-red-100 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800"
        }`}>
          {message.text}
        </div>
      )}
    </div>
  )
}
