// ============================================================================
// SSEVP - Sistema de Sinalização de Emergência para Viaturas com Privilégio
// Lógica da aplicação - TFC Universidade Kimpa Vita
// ============================================================================

const KEYS = {
  users: 'ssevp_users',
  session: 'ssevp_session',
  institutions: 'ssevp_instituicoes',
  interviews: 'ssevp_entrevistas',
  surveys: 'ssevp_cidadaos',
  syncExports: 'ssevp_sync_exports',
  syncImports: 'ssevp_sync_imports'
}

function getData(key) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : null
  } catch (e) {
    return null
  }
}

function setData(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch (e) {
    return false
  }
}

// ---------- AUTENTICAÇÃO ----------
function getCurrentUser() {
  try {
    const raw = localStorage.getItem(KEYS.session)
    return raw ? JSON.parse(raw) : null
  } catch (e) {
    return null
  }
}

function setCurrentUser(user) {
  localStorage.setItem(KEYS.session, JSON.stringify(user))
}

function clearCurrentUser() {
  localStorage.removeItem(KEYS.session)
}

function getUsers() {
  return getData(KEYS.users) || []
}

function saveUsers(users) {
  setData(KEYS.users, users)
}

function authenticate(email, password) {
  const users = getUsers()
  return users.find(u => u.email === email && u.password === password) || null
}

function registerUser(userData) {
  const users = getUsers()
  if (users.find(u => u.email === userData.email)) return null
  const newUser = {
    ...userData,
    id: generateId(),
    deviceId: generateId(),
    createdAt: new Date().toISOString()
  }
  saveUsers([...users, newUser])
  return newUser
}

function updateUserCredentials(userId, updates) {
  const users = getUsers()
  const idx = users.findIndex(u => u.id === userId)
  if (idx === -1) return null
  users[idx] = { ...users[idx], ...updates }
  saveUsers(users)
  return users[idx]
}

function seedDefaultUsers() {
  const existing = getUsers()
  if (existing.length > 0) return existing
  const defaults = [
    {
      id: generateId(),
      name: 'Nsumbo António Ngombo',
      email: 'nsumbo@gmail.com',
      password: '123456',
      role: 'admin',
      deviceId: generateId(),
      createdAt: new Date().toISOString()
    },
    {
      id: generateId(),
      name: 'Clemente Manuel Dinis José',
      email: 'clemente@gmail.com',
      password: '123456',
      role: 'admin',
      deviceId: generateId(),
      createdAt: new Date().toISOString()
    }
  ]
  saveUsers(defaults)
  return defaults
}

function getOtherAdmins(currentUserId) {
  return getUsers().filter(u => u.id !== currentUserId)
}

function generateId() {
  return 'ssevp_' + Math.random().toString(36).substr(2, 11) + Date.now().toString(36)
}

// ---------- INSTITUIÇÕES ----------
const INSTITUTION_TYPES = {
  hospital: 'Hospital',
  bombeiros: 'Bombeiros',
  policia: 'Polícia Nacional',
  viacao_transito: 'Viação e Trânsito'
}

function getInstitutions() {
  return getData(KEYS.institutions) || []
}

function saveInstitutions(list) {
  setData(KEYS.institutions, list)
}

function addInstitution(inst) {
  const list = getInstitutions()
  const newInst = { ...inst, id: generateId(), createdAt: new Date().toISOString() }
  saveInstitutions([...list, newInst])
  return newInst
}

function updateInstitution(id, data) {
  const list = getInstitutions()
  const idx = list.findIndex(i => i.id === id)
  if (idx === -1) return
  list[idx] = { ...list[idx], ...data }
  saveInstitutions(list)
}

function deleteInstitution(id) {
  let list = getInstitutions().filter(i => i.id !== id)
  saveInstitutions(list)
  const interviews = getInterviews().filter(i => i.institutionId !== id)
  saveInterviews(interviews)
}

function seedInstitutions() {
  const existing = getInstitutions()
  if (existing.length > 0) return existing
  const defaults = [
    { name: 'Hospital Geral do Uíge', type: 'hospital', address: 'Uíge, Angola', contact: '' },
    { name: 'Comando de Protecção Civil e Bombeiros do Uíge', type: 'bombeiros', address: 'Uíge, Angola', contact: '' },
    { name: 'Comando Provincial da Polícia Nacional no Uíge', type: 'policia', address: 'Uíge, Angola', contact: '' },
    { name: 'Direcção Provincial do Serviço de Viação e Trânsito do Uíge', type: 'viacao_transito', address: 'Uíge, Angola', contact: '' }
  ]
  return defaults.map(addInstitution)
}

// ---------- ENTREVISTAS ----------
const ROLE_LABELS = {
  diretor: 'Director / Comandante / Responsável Institucional',
  motorista: 'Motorista de Viatura Prioritária',
  tecnico: 'Responsável Técnico',
  outro: 'Outro Responsável'
}

function getInterviews() {
  return getData(KEYS.interviews) || []
}

function saveInterviews(list) {
  setData(KEYS.interviews, list)
}

function addInterview(interview) {
  const list = getInterviews()
  const newInt = { ...interview, id: generateId(), createdAt: new Date().toISOString() }
  saveInterviews([...list, newInt])
  return newInt
}

function deleteInterview(id) {
  const list = getInterviews().filter(i => i.id !== id)
  saveInterviews(list)
}

// ---------- INQUÉRITOS CIDADÃOS ----------
function getSurveys() {
  return getData(KEYS.surveys) || []
}

function saveSurveys(list) {
  setData(KEYS.surveys, list)
}

function addSurvey(survey) {
  const list = getSurveys()
  const newS = { ...survey, id: generateId(), createdAt: new Date().toISOString() }
  saveSurveys([...list, newS])
  return newS
}

function deleteSurvey(id) {
  const list = getSurveys().filter(s => s.id !== id)
  saveSurveys(list)
}

// ---------- SINCRONIZAÇÃO ----------
function getSyncExports() {
  return getData(KEYS.syncExports) || []
}

function saveSyncExports(list) {
  setData(KEYS.syncExports, list)
}

function createSyncExport(exportedBy, exportedByName, filter, filterValue) {
  const interviews = getInterviews()
  const surveys = getSurveys()
  let filteredInterviews = interviews
  let filteredSurveys = surveys

  if (filter !== 'all' && filterValue) {
    const now = new Date()
    const start = new Date()
    if (filter === 'day') start.setDate(now.getDate() - 1)
    else if (filter === 'week') start.setDate(now.getDate() - 7)
    else if (filter === 'month') start.setMonth(now.getMonth() - 1)
    filteredInterviews = interviews.filter(i => new Date(i.createdAt) >= start)
    filteredSurveys = surveys.filter(s => new Date(s.createdAt) >= start)
  }

  const exportData = {
    exportedBy,
    exportedByName,
    exportedAt: new Date().toISOString(),
    filter,
    filterValue,
    interviews: filteredInterviews,
    surveys: filteredSurveys
  }
  const list = getSyncExports()
  saveSyncExports([...list, exportData])
  return exportData
}

function deleteSyncExport(index) {
  const list = getSyncExports()
  list.splice(index, 1)
  saveSyncExports(list)
}

function getSyncImports() {
  return getData(KEYS.syncImports) || []
}

function saveSyncImports(list) {
  setData(KEYS.syncImports, list)
}

function createSyncImport(importedBy, importedByName, sourceUserId, sourceUserName, filter, data) {
  const item = {
    id: generateId(),
    importedBy,
    importedByName,
    importedAt: new Date().toISOString(),
    sourceUserId,
    sourceUserName,
    filter,
    interviewsCount: data.interviews.length,
    surveysCount: data.surveys.length,
    status: 'pending',
    data
  }
  const list = getSyncImports()
  saveSyncImports([...list, item])
  return item
}

function updateSyncImportStatus(id, status) {
  const list = getSyncImports()
  const idx = list.findIndex(i => i.id === id)
  if (idx === -1) return
  list[idx] = { ...list[idx], status }
  saveSyncImports(list)
}

function deleteSyncImport(id) {
  const list = getSyncImports().filter(i => i.id !== id)
  saveSyncImports(list)
}

function mergeImportedData(data, currentUser) {
  const interviews = getInterviews()
  const newInterviews = data.interviews.map(i => ({
    ...i,
    id: generateId(),
    userId: currentUser.id,
    userName: currentUser.name,
    _importedFrom: i.userName,
    _importedAt: new Date().toISOString()
  }))
  saveInterviews([...interviews, ...newInterviews])

  const surveys = getSurveys()
  const newSurveys = data.surveys.map(s => ({
    ...s,
    id: generateId(),
    userId: currentUser.id,
    userName: currentUser.name,
    _importedFrom: s.userName,
    _importedAt: new Date().toISOString()
  }))
  saveSurveys([...surveys, ...newSurveys])
}

// ---------- UTILITÁRIOS ----------
function navigate(page) {
  window.location.href = page
}

function logout() {
  clearCurrentUser()
  window.location.href = 'login.html'
}

function requireAuth() {
  const user = getCurrentUser()
  if (!user) {
    window.location.href = 'login.html'
    return false
  }
  return true
}

function formatDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('pt-AO', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  })
}

function formatDateShort(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('pt-AO', {
    day: '2-digit', month: '2-digit', year: 'numeric'
  })
}

function showAlert(containerId, type, message) {
  const container = document.getElementById(containerId)
  if (!container) return
  container.className = 'alert alert-' + type
  container.textContent = message
  container.style.display = 'block'
  setTimeout(() => { container.style.display = 'none' }, 5000)
}

// ---------- INICIALIZAÇÃO ----------
seedDefaultUsers()
seedInstitutions()

// ---------- GLOBALS (para uso direto no HTML) ----------
window.navigate = navigate
window.navigateAndClose = function(page) {
  const navBar = document.getElementById('nav-bar')
  if (navBar) navBar.classList.remove('show')
  setTimeout(() => navigate(page), 150)
}
window.closeSidebar = function() {
  const navBar = document.getElementById('nav-bar')
  if (navBar) navBar.classList.remove('show')
}
window.logout = logout
window.requireAuth = requireAuth
window.getCurrentUser = getCurrentUser
window.setCurrentUser = setCurrentUser
window.clearCurrentUser = clearCurrentUser
window.getUsers = getUsers
window.saveUsers = saveUsers
window.authenticate = authenticate
window.registerUser = registerUser
window.updateUserCredentials = updateUserCredentials
window.getOtherAdmins = getOtherAdmins
window.generateId = generateId
window.getInstitutions = getInstitutions
window.saveInstitutions = saveInstitutions
window.addInstitution = addInstitution
window.updateInstitution = updateInstitution
window.deleteInstitution = deleteInstitution
window.seedInstitutions = seedInstitutions
window.INSTITUTION_TYPES = INSTITUTION_TYPES
window.getInterviews = getInterviews
window.saveInterviews = saveInterviews
window.addInterview = addInterview
window.deleteInterview = deleteInterview
window.getSurveys = getSurveys
window.saveSurveys = saveSurveys
window.addSurvey = addSurvey
window.deleteSurvey = deleteSurvey
window.createSyncExport = createSyncExport
window.deleteSyncExport = deleteSyncExport
window.getSyncExports = getSyncExports
window.createSyncImport = createSyncImport
window.updateSyncImportStatus = updateSyncImportStatus
window.deleteSyncImport = deleteSyncImport
window.getSyncImports = getSyncImports
window.mergeImportedData = mergeImportedData
window.formatDate = formatDate
window.formatDateShort = formatDateShort
window.showAlert = showAlert
window.ROLE_LABELS = ROLE_LABELS

// ---------- ATUALIZAR USUÁRIO NA UI (seguro) ----------
window.atualizarUsuarioNaUI = function() {
  const user = getCurrentUser()
  if (!user) return

  // Atualizar elementos se existirem
  const elNome = document.getElementById('userName')
  if (elNome) elNome.textContent = user.name || ''
  
  const elEmail = document.getElementById('userEmail')
  if (elEmail) elEmail.textContent = user.email || ''

  const elSidebarNome = document.getElementById('sidebarUserName')
  if (elSidebarNome) elSidebarNome.textContent = user.name || ''

  const elSidebarEmail = document.getElementById('sidebarUserEmail')
  if (elSidebarEmail) elSidebarEmail.textContent = user.email || ''

  const elAvatar = document.getElementById('sidebarAvatar')
  if (elAvatar) {
    const foto = user.foto || ''
    const inicial = user.name ? user.name.charAt(0).toUpperCase() : 'U'
    if (foto) {
      elAvatar.style.backgroundImage = 'url(' + foto + ')'
      elAvatar.style.backgroundSize = 'cover'
      elAvatar.style.backgroundPosition = 'center'
      elAvatar.textContent = ''
    } else {
      elAvatar.style.backgroundImage = ''
      elAvatar.textContent = inicial
    }
  }
}

// ---------- UPLOAD DE FOTO DE PERFIL ----------
window.uploadFotoPerfil = function(fileInput, userId) {
  const file = fileInput.files[0]
  if (!file) return

  if (file.size > 5 * 1024 * 1024) {
    alert('Arquivo muito grande. Máximo 5MB.')
    return
  }

  if (!file.type.startsWith('image/')) {
    alert('Selecione apenas arquivos de imagem.')
    return
  }

  const reader = new FileReader()
  reader.onload = function(e) {
    const fotoBase64 = e.target.result
    const users = getUsers()
    const idx = users.findIndex(u => u.id === userId)
    if (idx !== -1) {
      users[idx].foto = fotoBase64
      saveUsers(users)

      // Atualizar sessão
      const user = getCurrentUser()
      if (user && user.id === userId) {
        user.foto = fotoBase64
        setCurrentUser(user)
      }

      // Atualizar avatars na página
      atualizarAvatars()
      alert('Foto de perfil atualizada com sucesso!')
    }
  }
  reader.readAsDataURL(file)
}

window.atualizarAvatars = function() {
  const user = getCurrentUser()
  if (!user) return

  const foto = user.foto || ''
  const inicial = user.name ? user.name.charAt(0).toUpperCase() : 'U'

  // Atualizar avatar no cabeçalho
  const avatarEl = document.getElementById('sidebarAvatar')
  if (avatarEl) {
    if (foto) {
      avatarEl.style.backgroundImage = 'url(' + foto + ')'
      avatarEl.style.backgroundSize = 'cover'
      avatarEl.style.backgroundPosition = 'center'
      avatarEl.textContent = ''
    } else {
      avatarEl.style.backgroundImage = ''
      avatarEl.textContent = inicial
    }
  }

  // Atualizar avatar no dropdown
  const avatarDropdown = document.querySelector('.user-avatar')
  if (avatarDropdown) {
    if (foto) {
      avatarDropdown.style.backgroundImage = 'url(' + foto + ')'
      avatarDropdown.style.backgroundSize = 'cover'
      avatarDropdown.style.backgroundPosition = 'center'
      avatarDropdown.textContent = ''
    } else {
      avatarDropdown.style.backgroundImage = ''
      avatarDropdown.textContent = inicial
    }
  }
}
