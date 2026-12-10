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
  try {
    localStorage.setItem(KEYS.session, JSON.stringify(user))
    return true
  } catch (e) {
    return false
  }
}

function clearCurrentUser() {
  try {
    localStorage.removeItem(KEYS.session)
  } catch (e) { /* armazenamento indisponível */ }
}

function getUsers() {
  return getData(KEYS.users) || []
}

function saveUsers(users) {
  return setData(KEYS.users, users)
}

function authenticate(email, password) {
  const users = getUsers()
  const e = String(email || '').trim().toLowerCase()
  return users.find(u => String(u.email || '').trim().toLowerCase() === e && u.password === password) || null
}

function registerUser(userData) {
  const users = getUsers()
  const email = String(userData.email || '').trim().toLowerCase()
  if (users.find(u => String(u.email || '').trim().toLowerCase() === email)) return null
  const newUser = {
    ...userData,
    email,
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
  const patch = { ...updates }
  if (patch.email !== undefined) {
    const email = String(patch.email || '').trim().toLowerCase()
    if (users.some((u, i) => i !== idx && String(u.email || '').trim().toLowerCase() === email)) return null
    patch.email = email
  }
  users[idx] = { ...users[idx], ...patch }
  saveUsers(users)
  return users[idx]
}

function seedDefaultUsers() {
  const existing = getUsers()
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

  if (existing.length === 0) {
    saveUsers(defaults)
    return defaults
  }

  // Migração: garante que as duas contas oficiais existem,
  // mesmo que o navegador tenha dados antigos guardados.
  let altered = false
  defaults.forEach(def => {
    const jaExiste = existing.some(u => String(u.email || '').toLowerCase() === def.email)
    if (!jaExiste) {
      existing.push(def)
      altered = true
    }
  })
  if (altered) saveUsers(existing)
  return existing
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

  // O período funciona mesmo sem data preenchida; a data, se existir, manda.
  if (filter !== 'all') {
    const now = new Date()
    let start = null
    if (filter === 'day') start = new Date(now.getTime() - 24 * 60 * 60 * 1000)
    else if (filter === 'week') start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
    else if (filter === 'month') {
      start = new Date(now.getTime())
      start.setMonth(start.getMonth() - 1)
    }
    if (filterValue) {
      const escolhida = new Date(filterValue)
      if (!isNaN(escolhida.getTime())) start = escolhida
    }
    if (start) {
      filteredInterviews = interviews.filter(i => i && i.createdAt && new Date(i.createdAt) >= start)
      filteredSurveys = surveys.filter(s => s && s.createdAt && new Date(s.createdAt) >= start)
    }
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
    interviewsCount: (data.interviews || []).length,
    surveysCount: (data.surveys || []).length,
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

// Identidade estável de um registo, para não duplicar no vaivém entre dispositivos
function assinaturaEntrevista(i) {
  if (!i) return ''
  return [
    i.createdAt || '',
    i.institutionName || i.institutionId || '',
    i.role || '',
    i.name || '',
    i.local || ''
  ].join('§')
}

function assinaturaInquerito(s) {
  if (!s) return ''
  return [
    s.createdAt || '',
    s.faixaEtaria || '',
    s.ocupacao || '',
    s.relacaoTransito || ''
  ].join('§')
}

function mergeImportedData(data, currentUser) {
  const nomeOrigem = (data && (data.exportedByName || data.exportedBy)) || 'Colega administrador'

  const entrevistas = getInterviews()
  const inqueritos = getSurveys()

  const idsEntrevistas = new Set(entrevistas.map(i => i && i.id).filter(Boolean))
  const idsInqueritos = new Set(inqueritos.map(s => s && s.id).filter(Boolean))
  const assinaturasEntrevistas = new Set(entrevistas.map(assinaturaEntrevista))
  const assinaturasInqueritos = new Set(inqueritos.map(assinaturaInquerito))

  // Mantém o id original: assim o mesmo registo nunca é duplicado no vaivém
  const novasEntrevistas = []
  let entrevistasIgnoradas = 0
  ;((data && data.interviews) || []).forEach(function(i) {
    if (!i) return
    const id = i.id
    const assinatura = assinaturaEntrevista(i)
    const repetida = (id && idsEntrevistas.has(id)) || assinaturasEntrevistas.has(assinatura)
    if (repetida) { entrevistasIgnoradas++; return }
    if (id) idsEntrevistas.add(id)
    assinaturasEntrevistas.add(assinatura)
    novasEntrevistas.push({
      ...i,
      id: id || generateId(),
      _importedFrom: i._importedFrom || i.userName || nomeOrigem,
      _importedAt: new Date().toISOString()
    })
  })

  const novosInqueritos = []
  let inqueritosIgnorados = 0
  ;((data && data.surveys) || []).forEach(function(s) {
    if (!s) return
    const id = s.id
    const assinatura = assinaturaInquerito(s)
    const repetido = (id && idsInqueritos.has(id)) || assinaturasInqueritos.has(assinatura)
    if (repetido) { inqueritosIgnorados++; return }
    if (id) idsInqueritos.add(id)
    assinaturasInqueritos.add(assinatura)
    novosInqueritos.push({
      ...s,
      id: id || generateId(),
      _importedFrom: s._importedFrom || s.userName || nomeOrigem,
      _importedAt: new Date().toISOString()
    })
  })

  if (novasEntrevistas.length) saveInterviews([...entrevistas, ...novasEntrevistas])
  if (novosInqueritos.length) saveSurveys([...inqueritos, ...novosInqueritos])

  return {
    entrevistas: novasEntrevistas.length,
    inqueritos: novosInqueritos.length,
    entrevistasIgnoradas,
    inqueritosIgnorados
  }
}

// ---------- LIMPEZA DE DUPLICADOS ----------
// Remove cópias repetidas criadas por importações antigas (que geravam ids novos).
window.removerDuplicados = function() {
  const entrevistas = getInterviews()
  const inqueritos = getSurveys()

  const chavesE = new Set()
  const assinaturasE = new Set()
  const unicasE = []
  entrevistas.forEach(function(i) {
    if (!i) return
    const assinatura = assinaturaEntrevista(i)
    const repetida = (i.id && chavesE.has(i.id)) || assinaturasE.has(assinatura)
    if (repetida) return
    if (i.id) chavesE.add(i.id)
    assinaturasE.add(assinatura)
    unicasE.push(i)
  })

  const chavesS = new Set()
  const assinaturasS = new Set()
  const unicosS = []
  inqueritos.forEach(function(s) {
    if (!s) return
    const assinatura = assinaturaInquerito(s)
    const repetido = (s.id && chavesS.has(s.id)) || assinaturasS.has(assinatura)
    if (repetido) return
    if (s.id) chavesS.add(s.id)
    assinaturasS.add(assinatura)
    unicosS.push(s)
  })

  const removidasE = entrevistas.length - unicasE.length
  const removidosS = inqueritos.length - unicosS.length

  if (removidasE > 0) saveInterviews(unicasE)
  if (removidosS > 0) saveSurveys(unicosS)

  return { entrevistas: removidasE, inqueritos: removidosS }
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
function esconderSidebar() {
  const navBar = document.getElementById('nav-bar')
  if (navBar) {
    navBar.classList.remove('show')
    navBar.classList.remove('sidebarshow')
  }
  if (document.body) document.body.classList.remove('sidebar-open')
  const overlay = document.getElementById('sidebarOverlay')
  if (overlay) overlay.classList.remove('show')
}
window.navigateAndClose = function(page) {
  esconderSidebar()
  setTimeout(() => navigate(page), 150)
}
window.closeSidebar = function() {
  esconderSidebar()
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

  // Limite de 20 MB no ficheiro original; a imagem é comprimida antes de guardar.
  if (file.size > 20 * 1024 * 1024) {
    alert('Arquivo muito grande. Máximo 20MB.')
    return
  }

  if (!file.type.startsWith('image/')) {
    alert('Selecione apenas arquivos de imagem.')
    return
  }

  const reader = new FileReader()
  reader.onload = function(e) {
    const img = new Image()
    img.onload = function() {
      const users = getUsers()
      const idx = users.findIndex(u => u.id === userId)
      if (idx === -1) {
        alert('Não foi possível encontrar a conta para actualizar a foto.')
        return
      }

      // Comprime para um tamanho pequeno antes de guardar
      const comprimir = function(maxLado, qualidade) {
        let w = img.width
        let h = img.height
        const escala = Math.min(1, maxLado / Math.max(w, h || 1))
        w = Math.max(1, Math.round(w * escala))
        h = Math.max(1, Math.round(h * escala))
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        canvas.getContext('2d').drawImage(img, 0, 0, w, h)
        return canvas.toDataURL('image/jpeg', qualidade)
      }

      let fotoBase64
      try {
        fotoBase64 = comprimir(400, 0.82)
      } catch (err) {
        fotoBase64 = e.target.result
      }

      users[idx].foto = fotoBase64
      let gravou = saveUsers(users)

      // Se o armazenamento estiver no limite, tenta uma versão mais leve
      if (!gravou) {
        try {
          fotoBase64 = comprimir(200, 0.6)
        } catch (err) {
          fotoBase64 = e.target.result
        }
        users[idx].foto = fotoBase64
        gravou = saveUsers(users)
      }

      if (!gravou) {
        alert('Não foi possível guardar a foto porque o armazenamento do navegador está no limite. Exporte ou elimine registos antigos e tente novamente.')
        if (fileInput) fileInput.value = ''
        return
      }

      // Atualizar sessão
      const user = getCurrentUser()
      if (user && user.id === userId) {
        user.foto = fotoBase64
        setCurrentUser(user)
      }

      // Atualizar avatares na página
      atualizarAvatars()
      if (fileInput) fileInput.value = ''
      alert('Foto de perfil actualizada com sucesso!')
    }
    img.onerror = function() { alert('Não foi possível ler a imagem seleccionada.') }
    img.src = e.target.result
  }
  reader.onerror = function() { alert('Falha ao ler o ficheiro.') }
  reader.readAsDataURL(file)
}

window.atualizarAvatars = function() {
  const user = getCurrentUser()
  if (!user) return

  const foto = user.foto || ''
  const inicial = user.name ? user.name.charAt(0).toUpperCase() : 'U'
  const nome = user.name || 'Utilizador'
  const email = user.email || ''

  // Nome e email (cabecalho e sidebar) - so actualiza se existir
  ;['userName', 'sidebarUserName'].forEach(id => {
    const el = document.getElementById(id)
    if (el) el.textContent = nome
  })
  ;['userEmail', 'sidebarUserEmail'].forEach(id => {
    const el = document.getElementById(id)
    if (el) el.textContent = email
  })

  // Actualizar todos os avatares (aceita varios elementos)
  const avatares = document.querySelectorAll('#sidebarAvatar, .user-avatar')
  avatares.forEach(avatarEl => {
    if (foto) {
      avatarEl.style.backgroundImage = 'url("' + foto + '")'
      avatarEl.style.backgroundSize = 'cover'
      avatarEl.style.backgroundPosition = 'center'
      avatarEl.textContent = ''
    } else {
      avatarEl.style.backgroundImage = ''
      avatarEl.textContent = inicial
    }
  })
}

// ---------- MENU / HEADER (inicialização centralizada) ----------
// Um único ponto de configuração evita handlers duplicados por página.
window.initMenu = function() {
  const navBar = document.getElementById('nav-bar')
  const headerToggle = document.getElementById('header-toggle')
  const dropdown = document.getElementById('userDropdown')
  const dropdownMenu = document.getElementById('userDropdownMenu')
  const isMobile = () => window.innerWidth < 768

  // Overlay (criado dinamicamente se a página não o tiver)
  let overlay = document.getElementById('sidebarOverlay')
  if (!overlay) {
    overlay = document.createElement('div')
    overlay.id = 'sidebarOverlay'
    overlay.className = 'overlay'
    document.body.appendChild(overlay)
  }

  if (headerToggle && !headerToggle.dataset.menuInit) {
    headerToggle.dataset.menuInit = '1'
    headerToggle.setAttribute('role', 'button')
    headerToggle.setAttribute('aria-label', 'Abrir/fechar menu')
    headerToggle.addEventListener('click', function(e) {
      e.preventDefault()
      if (isMobile()) {
        if (!navBar) return
        const aberto = navBar.classList.toggle('sidebarshow')
        overlay.classList.toggle('show', aberto)
      } else {
        document.body.classList.toggle('nav-collapsed')
      }
    })
  }

  if (!overlay.dataset.menuInit) {
    overlay.dataset.menuInit = '1'
    overlay.addEventListener('click', esconderSidebar)
  }

  // Fechar menu mobile ao escolher uma opção
  document.querySelectorAll('.nav_link').forEach(function(link) {
    if (link.dataset.menuInit) return
    link.dataset.menuInit = '1'
    link.addEventListener('click', function() {
      if (isMobile()) esconderSidebar()
    })
  })

  // Dropdown do utilizador
  if (dropdown && dropdownMenu && !dropdown.dataset.menuInit) {
    dropdown.dataset.menuInit = '1'
    dropdown.setAttribute('role', 'button')
    dropdown.setAttribute('tabindex', '0')
    dropdown.setAttribute('aria-haspopup', 'true')

    const alternar = function(e) {
      if (e) e.stopPropagation()
      const aberto = dropdownMenu.classList.toggle('show')
      dropdown.classList.toggle('show', aberto)
    }

    dropdown.addEventListener('click', alternar)
    dropdown.addEventListener('keydown', function(e) {
      if (e.key === 'Enter' || e.key === ' ') alternar(e)
    })
    dropdownMenu.addEventListener('click', function(e) { e.stopPropagation() })
    document.addEventListener('click', function() {
      dropdownMenu.classList.remove('show')
      dropdown.classList.remove('show')
    })
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', window.initMenu)
} else {
  window.initMenu()
}
