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
  userId: string
  userName: string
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
  userId: string
  userName: string
  faixaEtaria: string
  ocupacao: string
  relacaoTransito: string
  responses: Record<string, string>
  createdAt: string
}

export type SyncExport = {
  exportedBy: string
  exportedByName: string
  exportedAt: string
  filter: "all" | "day" | "week" | "month"
  filterValue?: string
  interviews: Interview[]
  surveys: CitizenSurvey[]
}

export type SyncImport = {
  id: string
  importedBy: string
  importedByName: string
  importedAt: string
  sourceUserId: string
  sourceUserName: string
  filter: string
  interviewsCount: number
  surveysCount: number
  status: "pending" | "accepted" | "rejected"
  data: SyncExport
}

const INSTITUTIONS_KEY = "ssevp_instituicoes"
const INTERVIEWS_KEY = "ssevp_entrevistas"
const CITIZEN_KEY = "ssevp_cidadaos"
const SYNC_EXPORTS_KEY = "ssevp_sync_exports"
const SYNC_IMPORTS_KEY = "ssevp_sync_imports"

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
  return defaults.map(addInstitution)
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

export function deleteInterview(id: string) {
  const list = getInterviews().filter((i) => i.id !== id)
  saveInterviews(list)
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

export function deleteCitizenSurvey(id: string) {
  const list = getCitizenSurveys().filter((s) => s.id !== id)
  saveCitizenSurveys(list)
}

// ---------- SYNCHRONIZATION ----------

export function getSyncExports(): SyncExport[] {
  if (typeof window === "undefined") return []
  try {
    return JSON.parse(localStorage.getItem(SYNC_EXPORTS_KEY) || "[]")
  } catch {
    return []
  }
}

export function saveSyncExports(list: SyncExport[]) {
  if (typeof window === "undefined") return
  localStorage.setItem(SYNC_EXPORTS_KEY, JSON.stringify(list))
}

export function createSyncExport(
  exportedBy: string,
  exportedByName: string,
  filter: "all" | "day" | "week" | "month",
  filterValue?: string
): SyncExport {
  const interviews = getInterviews()
  const surveys = getCitizenSurveys()

  let filteredInterviews = interviews
  let filteredSurveys = surveys

  if (filter !== "all" && filterValue) {
    const now = new Date()
    const start = new Date()
    if (filter === "day") {
      start.setDate(now.getDate() - 1)
    } else if (filter === "week") {
      start.setDate(now.getDate() - 7)
    } else if (filter === "month") {
      start.setMonth(now.getMonth() - 1)
    }

    filteredInterviews = interviews.filter((i) => new Date(i.createdAt) >= start)
    filteredSurveys = surveys.filter((s) => new Date(s.createdAt) >= start)
  }

  const exportData: SyncExport = {
    exportedBy,
    exportedByName,
    exportedAt: new Date().toISOString(),
    filter,
    filterValue,
    interviews: filteredInterviews,
    surveys: filteredSurveys,
  }

  const list = getSyncExports()
  saveSyncExports([...list, exportData])
  return exportData
}

export function deleteSyncExport(index: number) {
  const list = getSyncExports()
  list.splice(index, 1)
  saveSyncExports(list)
}

export function getSyncImports(): SyncImport[] {
  if (typeof window === "undefined") return []
  try {
    return JSON.parse(localStorage.getItem(SYNC_IMPORTS_KEY) || "[]")
  } catch {
    return []
  }
}

export function saveSyncImports(list: SyncImport[]) {
  if (typeof window === "undefined") return
  localStorage.setItem(SYNC_IMPORTS_KEY, JSON.stringify(list))
}

export function createSyncImport(
  importedBy: string,
  importedByName: string,
  sourceUserId: string,
  sourceUserName: string,
  filter: string,
  data: SyncExport
): SyncImport {
  const importItem: SyncImport = {
    id: crypto.randomUUID(),
    importedBy,
    importedByName,
    importedAt: new Date().toISOString(),
    sourceUserId,
    sourceUserName,
    filter,
    interviewsCount: data.interviews.length,
    surveysCount: data.surveys.length,
    status: "pending",
    data,
  }

  const list = getSyncImports()
  saveSyncImports([...list, importItem])
  return importItem
}

export function updateSyncImportStatus(id: string, status: "accepted" | "rejected") {
  const list = getSyncImports()
  const idx = list.findIndex((i) => i.id === id)
  if (idx === -1) return
  list[idx] = { ...list[idx], status }
  saveSyncImports(list)
}

export function deleteSyncImport(id: string) {
  const list = getSyncImports().filter((i) => i.id !== id)
  saveSyncImports(list)
}

export function mergeImportedData(data: SyncExport, currentUser: { id: string; name: string }) {
  // Adicionar entrevistas com marcação de usuário importado
  const interviews = getInterviews()
  const newInterviews = data.interviews.map((i) => ({
    ...i,
    id: crypto.randomUUID(), // novo ID para não colidir
    userId: currentUser.id,
    userName: currentUser.name,
    _importedFrom: i.userName,
    _importedAt: new Date().toISOString(),
  }))
  saveInterviews([...interviews, ...newInterviews])

  const surveys = getCitizenSurveys()
  const newSurveys = data.surveys.map((s) => ({
    ...s,
    id: crypto.randomUUID(),
    userId: currentUser.id,
    userName: currentUser.name,
    _importedFrom: s.userName,
    _importedAt: new Date().toISOString(),
  }))
  saveCitizenSurveys([...surveys, ...newSurveys])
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
