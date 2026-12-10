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

let _avisoQuotaMostrado = false
function setData(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch (e) {
    if (!_avisoQuotaMostrado) {
      _avisoQuotaMostrado = true
      try {
        alert('O armazenamento do navegador está cheio. Exporte ou elimine registos antigos antes de continuar.')
      } catch (err) { /* ignorar */ }
    }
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
  setData(KEYS.users, users)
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
  // Não guardar no localStorage: a partilha é feita pelo JSON mostrado/descarregado.
  // Guardar cópias integrais aqui enchia o armazenamento.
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

// Depois de mesclar, libertar a cópia integral dos dados guardada no navegador
function limparDadosImportacao(id) {
  const list = getSyncImports()
  const idx = list.findIndex(i => i.id === id)
  if (idx === -1) return
  list[idx].data = null
  saveSyncImports(list)
}

function deleteSyncImport(id) {
  const list = getSyncImports().filter(i => i.id !== id)
  saveSyncImports(list)
}

function mergeImportedData(data, currentUser) {
  const interviews = getInterviews()
  const newInterviews = (data.interviews || []).map(i => ({
    ...i,
    id: generateId(),
    userId: currentUser.id,
    userName: currentUser.name,
    _importedFrom: i.userName,
    _importedAt: new Date().toISOString()
  }))
  saveInterviews([...interviews, ...newInterviews])

  const surveys = getSurveys()
  const newSurveys = (data.surveys || []).map(s => ({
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
// Libertar o localStorage: fotos passam para IndexedDB e partilhas antigas são removidas
limparPartilhasAntigas()
migrarFotosParaIndexedDB()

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
window.limparDadosImportacao = limparDadosImportacao
window.deleteSyncImport = deleteSyncImport
window.getSyncImports = getSyncImports
window.mergeImportedData = mergeImportedData
window.formatDate = formatDate
window.formatDateShort = formatDateShort
window.showAlert = showAlert
window.ROLE_LABELS = ROLE_LABELS

// ---------- FOTOS DE PERFIL (IndexedDB — NÃO usam localStorage) ----------
const FOTO_DB = 'ssevp_fotos_db'
const FOTO_STORE = 'fotos'
const _fotoCache = {}
let _fotoDbPromise = null

function abrirBDfotos() {
  if (_fotoDbPromise) return _fotoDbPromise
  _fotoDbPromise = new Promise(function(resolve, reject) {
    if (!('indexedDB' in window) || !window.indexedDB) {
      reject(new Error('IndexedDB indisponível'))
      return
    }
    let pedido
    try {
      pedido = window.indexedDB.open(FOTO_DB, 1)
    } catch (e) {
      reject(e)
      return
    }
    pedido.onupgradeneeded = function() {
      const db = pedido.result
      if (!db.objectStoreNames.contains(FOTO_STORE)) {
        db.createObjectStore(FOTO_STORE, { keyPath: 'userId' })
      }
    }
    pedido.onsuccess = function() { resolve(pedido.result) }
    pedido.onerror = function() { reject(pedido.error || new Error('Erro ao abrir IndexedDB')) }
    pedido.onblocked = function() { reject(new Error('IndexedDB bloqueado')) }
  })
  return _fotoDbPromise
}

function guardarFotoNoSistema(userId, dataUrl) {
  return abrirBDfotos().then(function(db) {
    return new Promise(function(resolve, reject) {
      const tx = db.transaction(FOTO_STORE, 'readwrite')
      tx.objectStore(FOTO_STORE).put({
        userId: userId,
        dataUrl: dataUrl,
        atualizadoEm: new Date().toISOString()
      })
      tx.oncomplete = function() { resolve(true) }
      tx.onerror = function() { reject(tx.error || new Error('Erro ao guardar foto')) }
      tx.onabort = function() { reject(tx.error || new Error('Gravação cancelada')) }
    })
  })
}

function obterFotoDoSistema(userId) {
  if (Object.prototype.hasOwnProperty.call(_fotoCache, userId)) {
    return Promise.resolve(_fotoCache[userId])
  }
  return abrirBDfotos().then(function(db) {
    return new Promise(function(resolve, reject) {
      const pedido = db.transaction(FOTO_STORE, 'readonly').objectStore(FOTO_STORE).get(userId)
      pedido.onsuccess = function() {
        const valor = pedido.result ? pedido.result.dataUrl : null
        _fotoCache[userId] = valor
        resolve(valor)
      }
      pedido.onerror = function() { reject(pedido.error) }
    })
  }).catch(function() {
    return null
  })
}

function removerFotoDoSistema(userId) {
  delete _fotoCache[userId]
  return abrirBDfotos().then(function(db) {
    return new Promise(function(resolve, reject) {
      const tx = db.transaction(FOTO_STORE, 'readwrite')
      tx.objectStore(FOTO_STORE).delete(userId)
      tx.oncomplete = function() { resolve(true) }
      tx.onerror = function() { reject(tx.error) }
    })
  }).catch(function() { return false })
}

// ---------- FOTO NO SERVIDOR (Supabase Storage — opcional) ----------
// Basta preencher config.js com supabaseUrl + supabaseAnonKey.
function configFotosServidor() {
  const cfg = window.SSEVP_CONFIG || {}
  const url = String(cfg.supabaseUrl || '').trim().replace(/\/+$/, '')
  const chave = String(cfg.supabaseAnonKey || '').trim()
  const bucket = String(cfg.bucket || 'avatars').trim()
  return { url: url, chave: chave, bucket: bucket, ativo: !!(url && chave) }
}

function slugUtilizador(user) {
  const base = user && user.email ? String(user.email) : ''
  return base.toLowerCase().trim().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')
}

function caminhoFotoRemota(user) {
  const slug = slugUtilizador(user)
  return slug ? 'perfis/' + slug + '.jpg' : ''
}

function urlPublicaFoto(user) {
  const cfg = configFotosServidor()
  const caminho = caminhoFotoRemota(user)
  if (!cfg.ativo || !caminho) return ''
  if (user && user.semFoto) return ''
  return cfg.url + '/storage/v1/object/public/' + cfg.bucket + '/' + caminho
}

function enviarFotoParaServidor(user, dataUrl) {
  const cfg = configFotosServidor()
  const caminho = caminhoFotoRemota(user)
  if (!cfg.ativo) return Promise.reject(new Error('Servidor não configurado'))
  if (!caminho) return Promise.reject(new Error('Utilizador sem e-mail'))

  return fetch(dataUrl)
    .then(function(r) { return r.blob() })
    .then(function(blob) {
      return fetch(cfg.url + '/storage/v1/object/' + cfg.bucket + '/' + caminho, {
        method: 'POST',
        headers: {
          'apikey': cfg.chave,
          'Authorization': 'Bearer ' + cfg.chave,
          'Content-Type': blob.type || 'image/jpeg',
          'x-upsert': 'true',
          'cache-control': '60'
        },
        body: blob
      })
    })
    .then(function(resp) {
      if (!resp.ok) throw new Error('Upload falhou (' + resp.status + ')')
      return urlPublicaFoto(user) + '?v=' + Date.now()
    })
}

function apagarFotoDoServidor(user) {
  const cfg = configFotosServidor()
  const caminho = caminhoFotoRemota(user)
  if (!cfg.ativo || !caminho) return Promise.resolve(false)
  return fetch(cfg.url + '/storage/v1/object/' + cfg.bucket + '/' + caminho, {
    method: 'DELETE',
    headers: { 'apikey': cfg.chave, 'Authorization': 'Bearer ' + cfg.chave }
  }).then(function(r) { return r.ok }).catch(function() { return false })
}

function testarImagem(url) {
  return new Promise(function(resolve) {
    if (!url) { resolve(false); return }
    const img = new Image()
    img.onload = function() { resolve(true) }
    img.onerror = function() { resolve(false) }
    img.src = url
  })
}

function salvarReferenciaFoto(userId, url) {
  const lista = getUsers()
  const i = lista.findIndex(function(u) { return u.id === userId })
  if (i !== -1) {
    delete lista[i].foto
    if (url) {
      lista[i].fotoUrl = url
      delete lista[i].semFoto
    } else {
      delete lista[i].fotoUrl
      lista[i].semFoto = true
    }
    saveUsers(lista)
  }
  const sessao = getCurrentUser()
  if (sessao && sessao.id === userId) {
    delete sessao.foto
    if (url) {
      sessao.fotoUrl = url
      delete sessao.semFoto
    } else {
      delete sessao.fotoUrl
      sessao.semFoto = true
    }
    setCurrentUser(sessao)
  }
}

// Move fotos antigas (base64) do localStorage para o IndexedDB e liberta espaço
function migrarFotosParaIndexedDB() {
  let alterou = false

  const users = getUsers()
  users.forEach(function(u) {
    if (!u || typeof u.foto !== 'string' || u.foto.indexOf('data:image') !== 0) return
    const foto = u.foto
    const id = u.id
    delete u.foto
    alterou = true
    guardarFotoNoSistema(id, foto).then(function() {
      _fotoCache[id] = foto
      atualizarAvatars()
    }).catch(function() {
      _fotoCache[id] = foto
    })
  })
  if (alterou) saveUsers(users)

  const sessao = getCurrentUser()
  if (sessao && typeof sessao.foto === 'string' && sessao.foto.indexOf('data:image') === 0) {
    const foto = sessao.foto
    const id = sessao.id
    delete sessao.foto
    setCurrentUser(sessao)
    guardarFotoNoSistema(id, foto).then(function() {
      _fotoCache[id] = foto
      atualizarAvatars()
    }).catch(function() {
      _fotoCache[id] = foto
    })
  }
}

// As partilhas antigas guardavam uma cópia completa dos dados no localStorage
function limparPartilhasAntigas() {
  try {
    if (localStorage.getItem(KEYS.syncExports)) {
      localStorage.removeItem(KEYS.syncExports)
    }
  } catch (e) { /* ignorar */ }
}

function aplicarFotoNosAvatares(foto, inicial) {
  const avatares = document.querySelectorAll('#sidebarAvatar, .user-avatar')
  avatares.forEach(function(el) {
    if (foto) {
      el.style.backgroundImage = 'url("' + foto + '")'
      el.style.backgroundSize = 'cover'
      el.style.backgroundPosition = 'center'
      el.textContent = ''
    } else {
      el.style.backgroundImage = ''
      el.textContent = inicial
    }
  })
}

// ---------- ATUALIZAR USUÁRIO NA UI (seguro) ----------
window.atualizarUsuarioNaUI = function() {
  window.atualizarAvatars()
}

// ---------- UPLOAD DE FOTO DE PERFIL ----------
window.uploadFotoPerfil = function(fileInput, userId) {
  const file = fileInput && fileInput.files ? fileInput.files[0] : null
  if (!file) return

  if (!String(file.type || '').startsWith('image/')) {
    alert('Selecione apenas arquivos de imagem.')
    return
  }

  if (file.size > 20 * 1024 * 1024) {
    alert('Arquivo muito grande. Máximo 20MB.')
    return
  }

  const alvoId = userId || (getCurrentUser() || {}).id
  if (!alvoId) {
    alert('Sessão inválida. Volte a iniciar sessão.')
    return
  }

  const reader = new FileReader()
  reader.onload = function(e) {
    const img = new Image()
    img.onload = function() {
      // Redimensionar/comprimir antes de guardar no sistema
      const maxLado = 512
      let w = img.width
      let h = img.height
      const escala = Math.min(1, maxLado / Math.max(w, h || 1))
      w = Math.max(1, Math.round(w * escala))
      h = Math.max(1, Math.round(h * escala))

      let fotoFinal
      try {
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        canvas.getContext('2d').drawImage(img, 0, 0, w, h)
        fotoFinal = canvas.toDataURL('image/jpeg', 0.85)
      } catch (err) {
        fotoFinal = e.target.result
      }

      // Tentar guardar no servidor; se não estiver configurado/falhar, fica local
      const cfg = configFotosServidor()
      const registo = getUsers().find(function(u) { return u.id === alvoId; }) || getCurrentUser() || { id: alvoId }

      const finalizar = function(mensagem) {
        atualizarAvatars()
        if (fileInput) fileInput.value = ''
        alert(mensagem)
      }

      const guardarLocalmente = function(mensagem) {
        guardarFotoNoSistema(alvoId, fotoFinal).then(function() {
          _fotoCache[alvoId] = fotoFinal
          salvarReferenciaFoto(alvoId, '')
          finalizar(mensagem)
        }).catch(function() {
          _fotoCache[alvoId] = fotoFinal
          atualizarAvatars()
          if (fileInput) fileInput.value = ''
          alert('A foto foi aplicada, mas o navegador não permitiu guardá-la. Permita o armazenamento do site (ou saia do modo privado) e tente novamente.')
        })
      }

      if (!cfg.ativo) {
        guardarLocalmente('Foto de perfil actualizada com sucesso!')
        return
      }

      enviarFotoParaServidor(registo, fotoFinal).then(function(url) {
        _fotoCache[alvoId] = url
        salvarReferenciaFoto(alvoId, url)
        // Cópia local para funcionar sem internet
        guardarFotoNoSistema(alvoId, fotoFinal).catch(function() {})
        finalizar('Foto guardada no sistema e sincronizada com o servidor!')
      }).catch(function(erro) {
        console.warn('Falha ao enviar foto para o servidor:', erro)
        guardarLocalmente('Servidor indisponível. A foto ficou guardada neste dispositivo.')
      })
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

  const inicial = user.name ? user.name.charAt(0).toUpperCase() : 'U'
  const nome = user.name || 'Utilizador'
  const email = user.email || ''

  // Nome e email (cabecalho e sidebar) - so actualiza se existir
  ;['userName', 'sidebarUserName'].forEach(function(id) {
    const el = document.getElementById(id)
    if (el) el.textContent = nome
  })
  ;['userEmail', 'sidebarUserEmail'].forEach(function(id) {
    const el = document.getElementById(id)
    if (el) el.textContent = email
  })

  // 1) cache em memória, 2) foto guardada localmente, 3) foto no servidor
  const direta = _fotoCache[user.id] || user.fotoUrl || ''
  if (direta && direta.indexOf('http') === 0) {
    testarImagem(direta).then(function(ok) {
      aplicarFotoNosAvatares(ok ? direta : '', inicial)
    })
    return
  }
  if (direta) {
    aplicarFotoNosAvatares(direta, inicial)
    return
  }

  aplicarFotoNosAvatares('', inicial)
  obterFotoDoSistema(user.id).then(function(foto) {
    const atual = getCurrentUser()
    if (!atual || atual.id !== user.id) return
    if (foto) {
      aplicarFotoNosAvatares(foto, inicial)
      return
    }
    const remota = urlPublicaFoto(user)
    if (!remota) return
    testarImagem(remota).then(function(ok) {
      if (!ok) return
      _fotoCache[user.id] = remota
      aplicarFotoNosAvatares(remota, inicial)
    })
  })
}

// ---------- REMOVER FOTO DE PERFIL ----------
window.removerFotoPerfil = function(userId) {
  const registo = getUsers().find(function(u) { return u.id === userId; }) || getCurrentUser()
  if (!registo) return
  if (!confirm('Remover a foto de perfil?')) return

  removerFotoDoSistema(userId).then(function() {
    return apagarFotoDoServidor(registo)
  }).then(function() {
    salvarReferenciaFoto(userId, '')
    delete _fotoCache[userId]
    atualizarAvatars()
    const input = document.getElementById('credPhoto')
    if (input) input.value = ''
    alert('Foto de perfil removida.')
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
