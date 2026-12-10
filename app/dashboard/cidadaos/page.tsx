"use client"

import { useState } from "react"
import { addCitizenSurvey } from "@/lib/data"
import { getSession } from "@/lib/auth"
import { X, Users, FileText, Building2 } from "lucide-react"

function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 shadow-sm p-6 ${className}`}>
      {children}
    </div>
  )
}

const FAIXA_ETARIA = ["18 a 25", "26 a 35", "36 a 45", "46 a 55", "Mais de 55"]
const OCUPACAO = [
  "Estudante",
  "Funcionário público",
  "Trabalhador do sector privado",
  "Comerciante",
  "Taxista ou mototaxista",
  "Outra",
]
const RELACAO_TRANSITO = [
  "Condutor de automóvel",
  "Mototaxista",
  "Passageiro",
  "Peão",
  "Ciclista",
  "Outra",
]
const FREQUENCIA = ["Muito frequentemente", "Frequentemente", "Às vezes", "Raramente", "Nunca"]
const SIM_NAO_CERTEZA = ["Sim", "Não", "Não tenho a certeza"]
const DIFICULDADES = [
  "Congestionamento",
  "Falta de atenção dos condutores",
  "Cruzamentos e rotundas congestionados",
  "Condutores que não cedem passagem",
  "Falta de sinalização adequada",
  "Ruas estreitas ou obstruídas",
  "Outras",
]
const IDENTIFICAR_SIRENE = ["Sempre", "Na maioria das vezes", "Algumas vezes", "Raramente", "Nunca"]
const ACAO_SIRENE = [
  "Procuro a viatura e dou-lhe passagem",
  "Paro onde estou",
  "Continuo o meu caminho",
  "Depende da situação e do trânsito",
  "Outra",
]
const REAGE_ADEQUADAMENTE = ["Sim", "Não", "Às vezes", "Não sei"]
const UTILIDADE = ["Muito útil", "Útil", "Pouco útil", "Nada útil", "Não sei"]
const EFICACIA = ["Muito eficazes", "Eficazes", "Pouco eficazes", "Nada eficazes", "Não sei"]
const PREOCUPACAO = [
  "Falsos alertas",
  "Falhas de comunicação",
  "Confusão com os sinais de trânsito existentes",
  "Segurança dos equipamentos",
  "Custos de instalação e manutenção",
  "Não tenho preocupações",
  "Outra",
]

export default function CidadaosPage() {
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [multi, setMulti] = useState<Set<string>>(new Set())

  const toggleMulti = (key: string, val: string) => {
    const next = new Set(multi)
    const combo = `${key}:${val}`
    if (next.has(combo)) next.delete(combo)
    else next.add(combo)
    setMulti(next)
    setForm({ ...form, [key]: Array.from(next).filter((c) => c.startsWith(`${key}:`)).map((c) => c.split(":")[1]) })
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const user = getSession()
    setSubmitting(true)
    setTimeout(() => {
      addCitizenSurvey({
        faixaEtaria: form.faixaEtaria || "",
        ocupacao: form.ocupacao || "",
        relacaoTransito: form.relacaoTransito || "",
        userId: user?.id || "",
        userName: user?.name || "",
        responses: form,
      })
      setSubmitting(false)
      setOpen(false)
      setForm({})
      setMulti(new Set())
      alert("Inquérito ao cidadão guardado com sucesso!")
    }, 500)
  }

  if (!open) return null

  const QUESTIONS = [
    { id: "q1", label: "Faixa etária:", type: "select", options: FAIXA_ETARIA, required: true },
    { id: "q2", label: "Ocupação principal:", type: "select", options: OCUPACAO, required: true },
    { id: "q3", label: "Relação com o trânsito:", type: "select", options: RELACAO_TRANSITO, required: true },
    { id: "q4", label: "Com que frequência encontra ambulâncias, viaturas dos bombeiros ou da polícia em situação de emergência?", type: "select", options: FREQUENCIA, required: true },
    { id: "q5", label: "Já presenciou uma situação em que uma viatura prioritária teve dificuldades para atravessar o trânsito?", type: "select", options: SIM_NAO_CERTEZA, required: true },
    { id: "q6", label: "Quais são, na sua opinião, as principais dificuldades enfrentadas pelas viaturas prioritárias? (Pode seleccionar mais de uma)", type: "multi", options: DIFICULDADES, required: true },
    { id: "q7", label: "Quando ouve uma sirene de emergência, consegue identificar de onde vem a viatura?", type: "select", options: IDENTIFICAR_SIRENE, required: true },
    { id: "q8", label: "Quando ouve uma sirene de emergência, o que costuma fazer?", type: "select", options: ACAO_SIRENE, required: true },
    { id: "q9", label: "Considera que os automobilistas reagem adequadamente quando uma viatura prioritária se aproxima?", type: "select", options: REAGE_ADEQUADAMENTE, required: true },
    { id: "q10", label: "Já teve dificuldades em dar passagem a uma ambulância, viatura dos bombeiros ou da polícia?", type: "select", options: SIM_NAO_CERTEZA, required: true },
    { id: "q10d", label: "Se sim, qual foi a principal dificuldade?", type: "text", required: false },
    { id: "q11", label: "A sinalização rodoviária existente no Uíge facilita a circulação das viaturas prioritárias?", type: "select", options: ["Sim", "Não", "Parcialmente", "Não sei"], required: true },
    { id: "q12", label: "Acredita que os condutores precisam de mais informação e sensibilização sobre como reagir à aproximação de viaturas prioritárias?", type: "select", options: SIM_NAO_CERTEZA, required: true },
    { id: "q13", label: "Em que locais seria mais importante melhorar a sinalização de emergência? (Pode seleccionar mais de uma)", type: "multi", options: ["Cruzamentos", "Rotundas", "Avenidas principais", "Próximo de hospitais", "Vias com muito congestionamento", "Outros"], required: true },
    { id: "q14", label: "Antes desta explicação, já conhecia algum sistema com esta finalidade?", type: "select", options: SIM_NAO_CERTEZA, required: true },
    { id: "q15", label: "Considera útil a existência de postos electrónicos que alertem antecipadamente sobre a aproximação de uma viatura prioritária?", type: "select", options: UTILIDADE, required: true },
    { id: "q16", label: "Considera importante que os postos sejam activados apenas quando a viatura se aproxima pela rota seleccionada?", type: "select", options: SIM_NAO_CERTEZA, required: true },
    { id: "q17", label: "Acredita que um sistema deste tipo poderia ajudar a reduzir atrasos das viaturas prioritárias?", type: "select", options: SIM_NAO_CERTEZA, required: true },
    { id: "q18", label: "Os sinais luminosos dos postos seriam eficazes para chamar a atenção dos condutores e peões?", type: "select", options: EFICACIA, required: true },
    { id: "q19", label: "Qual seria a sua maior preocupação?", type: "select", options: PREOCUPACAO, required: true },
    { id: "q20", label: "Considera importante que o sistema seja testado antes de uma eventual utilização nas vias públicas?", type: "select", options: SIM_NAO_CERTEZA, required: true },
    { id: "q21", label: "Apoia a realização de estudos e testes académicos para avaliar a viabilidade de um sistema como o SSEVP no Uíge?", type: "select", options: SIM_NAO_CERTEZA, required: true },
    { id: "q22", label: "Qual seria o principal benefício de um sistema como o SSEVP?", type: "textarea", required: true },
    { id: "q23", label: "Que recomendações daria para melhorar a circulação das viaturas prioritárias no Uíge?", type: "textarea", required: true },
    { id: "q24", label: "Tem alguma outra sugestão sobre o projecto?", type: "textarea", required: false },
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={setOpen.bind(null, false)}>
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl w-full max-w-lg max-h-[95vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-2">
            <Users className="w-6 h-6 text-blue-600" />
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Inquérito aos Cidadãos (C5)</h2>
          </div>
          <button onClick={() => setOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto max-h-[65vh]">
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-lg p-4 mb-6">
            <div className="flex items-start gap-3">
              <FileText className="w-5 h-5 text-blue-600 mt-0.5" />
              <div>
                <div className="font-semibold text-slate-900 dark:text-white text-sm">Instruções</div>
                <div className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                  Questionário anónimo, voluntário e destinado exclusivamente a maiores de 18 anos, para fins académicos. Não existem respostas certas ou erradas. Ao responder, aceita participar. Assinale a opção que melhor representa a sua opinião.
                </div>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {QUESTIONS.map((q) => (
              <div key={q.id} className="space-y-2">
                <div className="flex items-start gap-2">
                  <span className="text-xs font-bold text-blue-600 bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded">Q{q.id.replace("q", "")}</span>
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300 leading-relaxed">
                    {q.label} {q.required ? <span className="text-red-500 ml-1">*</span> : null}
                  </label>
                </div>
                {q.type === "select" ? (
                  <select
                    className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-800 dark:text-white"
                    value={form[q.id] || ""}
                    onChange={(e) => setForm({ ...form, [q.id]: e.target.value })}
                  >
                    <option value="">Seleccione uma opção...</option>
                    {q.options!.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                ) : q.type === "multi" ? (
                  <div className="flex flex-wrap gap-2">
                    {q.options!.map((opt) => {
                      const active = multi.has(`${q.id}:${opt}`)
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => toggleMulti(q.id, opt)}
                          className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                            active
                              ? "bg-blue-600 border-blue-600 text-white"
                              : "bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                          }`}
                        >
                          {opt}
                        </button>
                      )
                    })}
                  </div>
                ) : (
                  <textarea
                    className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-800 dark:text-white"
                    rows={3}
                    value={form[q.id] || ""}
                    onChange={(e) => setForm({ ...form, [q.id]: e.target.value })}
                    placeholder="Escreva aqui..."
                  />
                )}
              </div>
            ))}
          </form>
        </div>

        <div className="p-6 border-t border-slate-200 dark:border-slate-700 flex justify-end gap-3">
          <button onClick={() => setOpen(false)} className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors">
            Cancelar
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="px-6 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 disabled:opacity-50 rounded-lg transition-colors flex items-center gap-2"
          >
            {submitting ? "A guardar..." : "Guardar Inquérito"}
          </button>
        </div>
      </div>
    </div>
  )
}
