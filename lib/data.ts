export type RoleType = "diretor" | "motorista" | "tecnico" | "outro"

export type Institution = {
  id: string
  name: string
  type: "hospital" | "bombeiros" | "policia" | "viacao_transito"
  address?: string
  contact?: string
  createdAt: string
}

export type Interview = {
  id: string
  institutionId: string
  institutionName: string
  role: RoleType
  name?: string
  cargo?: string
  departamento?: string
  tempoServico?: string
  data: string
  local: string
  entrevistador: string
  responses: Record<string, string>
  createdAt: string
}

export type CitizenSurvey = {
  id: string
  faixaEtaria: string
  ocupacao: string
  relacaoTransito: string
  responses: Record<string, string>
  createdAt: string
}

const INSTITUTIONS_KEY = "ssevp_instituicoes"
const INTERVIEWS_KEY = "ssevp_entrevistas"
const CITIZEN_KEY = "ssevp_cidadaos"

export function getInstitutions(): Institution[] {
  if (typeof window === "undefined") return []
  try {
    return JSON.parse(localStorage.getItem(INSTITUTIONS_KEY) || "[]")
  } catch {
    return []
  }
}

export function saveInstitutions(list: Institution[]) {
  if (typeof window === "undefined") return
  localStorage.setItem(INSTITUTIONS_KEY, JSON.stringify(list))
}

export function addInstitution(inst: Omit<Institution, "id" | "createdAt">): Institution {
  const list = getInstitutions()
  const newInst: Institution = { ...inst, id: crypto.randomUUID(), createdAt: new Date().toISOString() }
  saveInstitutions([...list, newInst])
  return newInst
}

export function updateInstitution(id: string, data: Partial<Institution>) {
  const list = getInstitutions()
  const idx = list.findIndex((i) => i.id === id)
  if (idx === -1) return
  list[idx] = { ...list[idx], ...data }
  saveInstitutions(list)
}

export function deleteInstitution(id: string) {
  let list = getInstitutions()
  list = list.filter((i) => i.id !== id)
  saveInstitutions(list)
  // remove related interviews
  const interviews = getInterviews().filter((i) => i.institutionId !== id)
  saveInterviews(interviews)
}

export function seedInstitutions() {
  const existing = getInstitutions()
  if (existing.length > 0) return existing
  const defaults: Omit<Institution, "id" | "createdAt">[] = [
    { name: "Hospital Geral do Uíge", type: "hospital", address: "Uíge, Angola", contact: "" },
    { name: "Comando de Protecção Civil e Bombeiros do Uíge", type: "bombeiros", address: "Uíge, Angola", contact: "" },
    { name: "Comando Provincial da Polícia Nacional no Uíge", type: "policia", address: "Uíge, Angola", contact: "" },
    { name: "Direcção Provincial do Serviço de Viação e Trânsito do Uíge", type: "viacao_transito", address: "Uíge, Angola", contact: "" },
  ]
  const saved = defaults.map(addInstitution)
  return saved
}

export function getInterviews(): Interview[] {
  if (typeof window === "undefined") return []
  try {
    return JSON.parse(localStorage.getItem(INTERVIEWS_KEY) || "[]")
  } catch {
    return []
  }
}

export function saveInterviews(list: Interview[]) {
  if (typeof window === "undefined") return
  localStorage.setItem(INTERVIEWS_KEY, JSON.stringify(list))
}

export function addInterview(interview: Omit<Interview, "id" | "createdAt">): Interview {
  const list = getInterviews()
  const newInt: Interview = { ...interview, id: crypto.randomUUID(), createdAt: new Date().toISOString() }
  saveInterviews([...list, newInt])
  return newInt
}

export function getCitizenSurveys(): CitizenSurvey[] {
  if (typeof window === "undefined") return []
  try {
    return JSON.parse(localStorage.getItem(CITIZEN_KEY) || "[]")
  } catch {
    return []
  }
}

export function saveCitizenSurveys(list: CitizenSurvey[]) {
  if (typeof window === "undefined") return
  localStorage.setItem(CITIZEN_KEY, JSON.stringify(list))
}

export function addCitizenSurvey(survey: Omit<CitizenSurvey, "id" | "createdAt">): CitizenSurvey {
  const list = getCitizenSurveys()
  const newS: CitizenSurvey = { ...survey, id: crypto.randomUUID(), createdAt: new Date().toISOString() }
  saveCitizenSurveys([...list, newS])
  return newS
}

export const INSTITUTION_LABELS: Record<string, string> = {
  hospital: "Hospital",
  bombeiros: "Bombeiros",
  policia: "Polícia Nacional",
  viacao_transito: "Viação e Trânsito",
}

export const ROLE_LABELS: Record<RoleType, string> = {
  diretor: "Director / Comandante / Responsável Institucional",
  motorista: "Motorista de Viatura Prioritária",
  tecnico: "Responsável Técnico",
  outro: "Outro Responsável",
}
