"use client"

import { useState } from "react"
import { addInterview } from "@/lib/data"
import { getSession } from "@/lib/auth"
import { X, Mail, Phone, MapPin, User, Clock, Building, FileText } from "lucide-react"

type RoleType = "diretor" | "motorista" | "tecnico" | "outro"

interface InterviewFormProps {
  open: boolean
  onClose: () => void
  institutionId?: string
  institutionName?: string
  defaultRole?: RoleType
  onSuccess?: () => void
}

const C1_QUESTIONS = [
  "Quais são as principais responsabilidades da instituição no atendimento ou apoio a situações de emergência?",
  "Quais são as principais dificuldades que afectam a rapidez das operações de emergência?",
  "De que forma o congestionamento do trânsito afecta o atendimento das ocorrências?",
  "Com que frequência, em média (por dia, semana ou mês), ocorrem atrasos ou dificuldades de circulação que afectam as vossas viaturas?",
  "A instituição dispõe de registos (sem dados confidenciais), como tempos de resposta ou ocorrências com atraso por causa do trânsito, que possam ser partilhados de forma agregada?",
  "Existem procedimentos ou mecanismos específicos para facilitar a circulação das viaturas prioritárias?",
  "Que meios de comunicação e sinalização são actualmente utilizados nas operações de emergência?",
  "Na sua opinião, os meios actuais (sirenes e sinais luminosos das viaturas) são suficientes para garantir uma circulação mais rápida e segura? Em que situações não são?",
  "Existem zonas, cruzamentos ou rotundas do Uíge que representam dificuldades frequentes para as viaturas prioritárias?",
  "Qual é a sua opinião sobre um sistema com estas características (viatura envia alertas autenticados a postos de sinalização no percurso)?",
  "Considera necessária a implementação de soluções tecnológicas para melhorar a comunicação entre as viaturas prioritárias e pontos estratégicos das vias?",
  "Que benefícios e que riscos, limitações ou dificuldades poderiam surgir na implementação de um sistema como o SSEVP?",
  "Que requisitos técnicos, administrativos ou legais deveriam ser observados antes da realização de testes?",
  "A instituição estaria disponível para colaborar numa demonstração ou avaliação académica do protótipo, mediante autorização superior?",
  "Que recomendações gostaria de deixar para o desenvolvimento deste projecto?",
]

const C2_QUESTIONS = [
  "Há quanto tempo trabalha como motorista de uma viatura prioritária?",
  "Em que situações precisa de conduzir em regime de emergência?",
  "Quais são as maiores dificuldades que enfrenta durante as deslocações de emergência?",
  "Como reagem normalmente os automobilistas quando se apercebem da aproximação da sua viatura?",
  "Com que frequência, em média (por turno ou por semana), encontra condutores que não cedem passagem ou situações de congestionamento que atrasam a deslocação?",
  "Existem cruzamentos, rotundas ou zonas do Uíge onde a passagem da sua viatura é particularmente difícil?",
  "Já viveu situações em que o congestionamento atrasou uma deslocação de emergência?",
  "Considera que as sirenes e os sinais luminosos actuais são suficientes para alertar antecipadamente todos os utentes da via? Em que situações não são?",
  "Que dificuldades existem na comunicação entre o motorista e outros serviços durante uma emergência?",
  "Que recomendações daria para melhorar a circulação das viaturas prioritárias no Uíge?",
  "Na sua opinião, seria útil instalar postos de sinalização em cruzamentos e rotundas para alertar antecipadamente os condutores? Porquê?",
  "Qual é a sua opinião sobre um sistema que identifica a rota seleccionada e activa os postos à medida que a viatura se aproxima?",
  "Que características considera importantes num sistema deste tipo (por exemplo, facilidade de uso, rapidez, cancelamento, fiabilidade)?",
  "Que receios teria na utilização de um sistema destes (falsos alertas, falhas, confusão dos condutores)?",
]

const C3_QUESTIONS = [
  "A instituição ou o profissional já trabalhou com sistemas de comunicação sem fios ou de monitorização de viaturas?",
  "Que tecnologias considera adequadas para a comunicação entre uma viatura prioritária e vários postos de sinalização?",
  "Qual é a sua opinião sobre usar LoRa para transmitir alertas a distâncias relativamente longas?",
  "Considera viável usar GPS/GNSS para identificar a posição de uma viatura prioritária?",
  "Que factores podem afectar a precisão da localização e a comunicação numa zona urbana como o Uíge?",
  "Considera tecnicamente viável combinar a rota seleccionada com a proximidade geográfica para activar apenas os postos situados no percurso?",
  "Que mecanismos podem impedir que pessoas não autorizadas activem os postos de sinalização?",
  "Que medidas de segurança e protecção recomenda para os equipamentos instalados nas vias públicas?",
  "Que dificuldades podem surgir na alimentação eléctrica e na manutenção dos postos?",
  "Que testes considera essenciais para avaliar o alcance, a velocidade de comunicação e a fiabilidade?",
  "Considera importante que cada posto decida localmente, sem depender de um servidor central, para activar os alertas? Porquê?",
  "Que regras ou autorizações conhece para o uso de rádio-frequência (por exemplo, junto do INACOM) em equipamentos como estes?",
  "Que melhorias técnicas recomenda para tornar o protótipo mais seguro, eficiente e fiável?",
]

const C4_QUESTIONS = [
  "Quais são os principais problemas que afectam a circulação rodoviária na cidade do Uíge?",
  "Quais são as zonas, cruzamentos ou rotundas com maiores dificuldades de circulação?",
  "Existem estatísticas ou registos (agregados e não confidenciais) sobre congestionamentos ou ocorrências nesses locais?",
  "Que dificuldades enfrentam as viaturas prioritárias ao atravessar cruzamentos e rotundas?",
  "Existem medidas específicas para facilitar a passagem de ambulâncias, bombeiros e viaturas policiais?",
  "Quais as regras do Código de Estrada e dos regulamentos aplicáveis à passagem de viaturas prioritárias, e como são divulgadas aos condutores?",
  "Os condutores e peões estão suficientemente sensibilizados sobre como reagir à aproximação de uma viatura prioritária?",
  "Considera útil a instalação de dispositivos luminosos e sonoros em pontos estratégicos para alertar antecipadamente os utentes da via?",
  "Que cuidados devem ser observados para evitar que esses dispositivos confundam os condutores ou provoquem situações de perigo?",
  "Que autorizações ou procedimentos legais seriam necessários para testar ou instalar um sistema de sinalização electrónica nas vias públicas?",
  "Que critérios devem ser usados para seleccionar os cruzamentos e rotundas onde os postos seriam instalados?",
  "Que recomendações daria para que o SSEVP funcione de forma complementar à sinalização e às regras de trânsito existentes?",
]

const ROLE_CONFIG: Record<RoleType, { title: string; questions: string[]; extraFields: Array<{key: string; label: string; type: string; placeholder?: string}> }> = {
  diretor: {
    title: "Entrevista a Directores, Comandantes e Responsáveis Institucionais (C1)",
    questions: C1_QUESTIONS,
    extraFields: [
      { key: "nome", label: "Nome (opcional)", type: "text", placeholder: "Nome do entrevistado" },
      { key: "cargo", label: "Cargo / Função", type: "text", placeholder: "Ex: Director, Comandante" },
      { key: "departamento", label: "Departamento / Secção", type: "text", placeholder: "Secção responsável" },
      { key: "tempoServico", label: "Tempo de serviço", type: "text", placeholder: "Anos de serviço" },
    ],
  },
  motorista: {
    title: "Entrevista a Motoristas de Viaturas Prioritárias (C2)",
    questions: C2_QUESTIONS,
    extraFields: [
      { key: "nome", label: "Nome (opcional)", type: "text", placeholder: "Nome do motorista" },
      { key: "tipoViatura", label: "Tipo de viatura que conduz", type: "select", placeholder: "Selecione", options: ["Ambulância", "Viatura dos Bombeiros", "Viatura da Polícia", "Outra"] },
      { key: "anosExperiencia", label: "Anos de experiência na condução", type: "text", placeholder: "Anos" },
    ],
  },
  tecnico: {
    title: "Entrevista a Responsáveis Técnicos (C3)",
    questions: C3_QUESTIONS,
    extraFields: [
      { key: "nome", label: "Nome (opcional)", type: "text", placeholder: "Nome do técnico" },
      { key: "formacao", label: "Formação / Especialidade", type: "text", placeholder: "Área de formação" },
      { key: "cargo", label: "Cargo / Função", type: "text", placeholder: "Cargo na instituição" },
      { key: "areaAtuacao", label: "Área de actuação", type: "text", placeholder: "Ex: Telecom, Eletricidade" },
    ],
  },
  outro: {
    title: "Entrevista a Outro Responsável",
    questions: C1_QUESTIONS,
    extraFields: [
      { key: "nome", label: "Nome (opcional)", type: "text", placeholder: "Nome do entrevistado" },
      { key: "cargo", label: "Cargo / Função", type: "text", placeholder: "Cargo na instituição" },
      { key: "departamento", label: "Departamento / Secção", type: "text", placeholder: "Secção" },
    ],
  },
}

export default function InterviewForm({ open, onClose, institutionId, institutionName, defaultRole, onSuccess }: InterviewFormProps) {
  const [role, setRole] = useState<RoleType>(defaultRole || "diretor")
  const [formData, setFormData] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)

  const config = ROLE_CONFIG[role]

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!institutionId || !institutionName) return
    const user = getSession()
    setSubmitting(true)
    setTimeout(() => {
      addInterview({
        institutionId,
        institutionName,
        role,
        userId: user?.id || "",
        userName: user?.name || "",
        name: formData.nome || undefined,
        cargo: formData.cargo || undefined,
        departamento: formData.departamento || undefined,
        tempoServico: formData.tempoServico || undefined,
        data: new Date().toISOString().split("T")[0],
        local: formData.local || "",
        entrevistador: formData.entrevistador || "",
        responses: formData,
      })
      setSubmitting(false)
      onClose()
      onSuccess?.()
    }, 500)
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-700">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">{config.title}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-white">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto max-h-[60vh]">
          <div className="space-y-4 mb-6">
            <div className="flex items-center gap-3">
              <Building className="w-5 h-5 text-blue-600" />
              <div>
                <div className="font-semibold text-slate-900 dark:text-white">{institutionName}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Instituição selecionada</div>
              </div>
            </div>

            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <FileText className="w-5 h-5 text-blue-600 mt-0.5" />
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white text-sm">Instruções</div>
                  <div className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                    Responda a todas as perguntas abaixo com base no guião de entrevista oficial (C1-C4) do dossiê SSEVP. Os dados serão guardados para geração de relatórios estatísticos no capítulo de análise do TFC.
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Entrevistador</label>
                <input
                  className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-800 dark:text-white"
                  value={formData.entrevistador || ""}
                  onChange={(e) => setFormData({ ...formData, entrevistador: e.target.value })}
                  placeholder="Nome do entrevistador"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Local da entrevista</label>
                <input
                  className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-800 dark:text-white"
                  value={formData.local || ""}
                  onChange={(e) => setFormData({ ...formData, local: e.target.value })}
                  placeholder="Ex: Gabinete do Diretor"
                  required
                />
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {config.extraFields.map((field) => (
              <div key={field.key} className="space-y-1">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">{field.label}</label>
                {field.type === "select" ? (
                  <select
                    className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-800 dark:text-white"
                    value={formData[field.key] || ""}
                    onChange={(e) => setFormData({ ...formData, [field.key]: e.target.value })}
                  >
                    <option value="">{field.placeholder}</option>
                    {(field.options || []).map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-800 dark:text-white"
                    value={formData[field.key] || ""}
                    onChange={(e) => setFormData({ ...formData, [field.key]: e.target.value })}
                    placeholder={field.placeholder}
                  />
                )}
              </div>
            ))}

            <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-semibold text-slate-600 dark:text-slate-400">Perguntas da entrevista</span>
                <span className="text-xs text-slate-400">{config.questions.length} questões</span>
              </div>
              <div className="space-y-3">
                {config.questions.map((q, i) => (
                  <div key={i} className="space-y-2">
                    <div className="flex items-start gap-2">
                      <span className="text-xs font-bold text-blue-600 bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded">Q{i + 1}</span>
                      <span className="text-sm text-slate-700 dark:text-slate-300">{q}</span>
                    </div>
                    <textarea
                      className="w-full border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-800 dark:text-white"
                      rows={2}
                      value={formData[`q${i}`] || ""}
                      onChange={(e) => setFormData({ ...formData, [`q${i}`]: e.target.value })}
                      placeholder="Resposta..."
                    />
                  </div>
                ))}
              </div>
            </div>
          </form>
        </div>

        <div className="p-6 border-t border-slate-200 dark:border-slate-700 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors">
            Cancelar
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="px-6 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg transition-colors flex items-center gap-2"
          >
            {submitting ? "A guardar..." : "Guardar Entrevista"}
          </button>
        </div>
      </div>
    </div>
  )
}
