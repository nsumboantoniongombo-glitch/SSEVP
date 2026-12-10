"use client"

import { useEffect, useState } from "react"
import { getInstitutions, getInterviews, getCitizenSurveys, INSTITUTION_LABELS } from "@/lib/data"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell
} from "recharts"
import {
  Building2, Users, FileText, BarChart3, Users as UsersIcon,
  FileText as FileIcon, Share2, RefreshCw, Mail
} from "lucide.react"
import Link from "next/link"

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4"]

export default function DashboardPage() {
  const [stats, setStats] = useState({
    instituicoes: 0,
    entrevistas: 0,
    cidadaos: 0,
    porTipo: [] as { name: string; value: number }[],
    importados: 0,
  })

  useEffect(() => {
    const insts = getInstitutions()
    const entrevistas = getInterviews()
    const cidadaos = getCitizenSurveys()
    const importados = entrevistas.filter((i) => i._importedFrom).length + cidadaos.filter((s) => s._importedFrom).length

    const porTipo = [
      { name: "Hospital", value: insts.filter((i) => i.type === "hospital").length },
      { name: "Bombeiros", value: insts.filter((i) => i.type === "bombeiros").length },
      { name: "Polícia Nacional", value: insts.filter((i) => i.type === "policia").length },
      { name: "Viação e Trânsito", value: insts.filter((i) => i.type === "viacao_transito").length },
    ]

    setStats({ instituicoes: insts.length, entrevistas: entrevistas.length, cidadaos: cidadaos.length, porTipo, importados })
  }, [])

  const cards = [
    { title: "Instituições Cadastradas", value: stats.instituicoes, icon: Building2, color: "bg-blue-500" },
    { title: "Entrevistas Realizadas", value: stats.entrevistas, icon: FileText, color: "bg-indigo-500" },
    { title: "Inquéritos a Cidadãos", value: stats.cidadaos, icon: Users, color: "bg-green-500" },
    { title: "Dados Importados", value: stats.importados, icon: Share2, color: "bg-purple-500" },
  ]

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Dashboard SSEVP</h2>
        <p className="text-slate-600 dark:text-slate-400">
          Acompanhe o progresso da recolha de dados para o TFC. Visualize estatísticas por instituição, gerencie sincronização com o colega e gere relatórios para o capítulo de análise e interpretação de dados.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        {cards.map((card) => (
          <Card key={card.title} className="border-t-2 border-t-transparent">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-500 dark:text-slate-400">{card.title}</CardTitle>
              <div className={`w-10 h-10 rounded-lg ${card.color} flex items-center justify-center text-white`}>
                <card.icon className="w-5 h-5" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900 dark:text-white">{card.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card className="col-span-2 lg:col-span-2">
          <CardHeader>
            <CardTitle>Entrevistas por Tipo de Instituição</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.porTipo}>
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

        <Card>
          <CardHeader>
            <CardTitle>Distribuição de Respostas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={[
                      { name: "Entrevistas", value: stats.entrevistas },
                      { name: "Inquéritos Cidadãos", value: stats.cidadaos },
                      { name: "Importados", value: stats.importados },
                    ]}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    fill="#8884d8"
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
          <CardFooter>
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Total Entrevistas: {stats.entrevistas}</span>
              <span>Total Inquéritos: {stats.cidadaos}</span>
              <span>Importados: {stats.importados}</span>
            </div>
          </CardFooter>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Sincronização Rápida</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-semibold text-slate-900 dark:text-white">Partilhar dados com colega</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Exporte entrevistas e inquéritos por período e envie ao outro admin.
                </div>
              </div>
              <Link
                href="/dashboard/sincronizacao"
                className="text-sm text-blue-600 hover:underline flex items-center gap-1"
              >
                Ir para Partilha <Mail className="w-3 h-3" />
              </Link>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <div className="font-semibold text-slate-900 dark:text-white">Importar dados do colega</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Receba o JSON do colega, envie pedido e mescle os dados no seu painel.
                </div>
              </div>
              <Link
                href="/dashboard/sincronizacao"
                className="text-sm text-blue-600 hover:underline flex items-center gap-1"
              >
                Ir para Importação <RefreshCw className="w-3 h-3" />
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Próximos Passos</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-600 dark:text-slate-400">
            <div className="flex items-start gap-3">
              <Building2 className="w-4 h-4 mt-0.5 text-green-500" />
              <span>Cadastre as instituições (Hospital, Bombeiros, Polícia, Viação)</span>
            </div>
            <div className="flex items-start gap-3">
              <UsersIcon className="w-4 h-4 mt-0.5 text-indigo-500" />
              <span>Realize entrevistas e inquéritos</span>
            </div>
            <div className="flex items-start gap-3">
              <BarChart3 className="w-4 h-4 mt-0.5 text-purple-500" />
              <span>Gere relatórios em PDF e CSV</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

// UI components inline
function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 shadow-sm ${className}`}>
      {children}
    </div>
  )
}
function CardHeader({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={`flex flex-col space-y-1.5 p-6 ${className}`}>{children}</div>
}
function CardTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  return <h3 className={`text-xl font-semibold leading-none tracking-tight text-slate-900 dark:text-white ${className}`}>{children}</h3>
}
function CardContent({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={`p-6 pt-0 ${className}`}>{children}</div>
}
function CardFooter({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={`flex items-center gap-2 p-6 pt-0 ${className}`}>{children}</div>
}
