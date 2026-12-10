// ============================================================================
// SSEVP — Chat interno entre administradores
// ----------------------------------------------------------------------------
// As mensagens são cifradas no navegador (AES-256-GCM) antes de saírem do
// dispositivo. A entrega é feita pelo serviço público ntfy.sh, que apenas vê
// texto cifrado. O histórico completo fica guardado em cada dispositivo.
//
// Para mudar a "chave" da conversa, altere CHAT_FRASE e CHAT_TOPICO em
// conjunto nos dois dispositivos (ou seja, neste ficheiro, que é o mesmo).
// ============================================================================

const CHAT_TOPICO = 'ssevp_chat_d5755791c4126f9da7c060d4'
const CHAT_FRASE = '7712625c173ed3a5fdbc3b9587945b6b'
const CHAT_CHAVE_MSGS = 'ssevp_chat_msgs'
const CHAT_CHAVE_SINCE = 'ssevp_chat_since'
const CHAT_LIMITE_MSGS = 300
const CHAT_INTERVALO_PAGINA = 15000
const CHAT_INTERVALO_GLOBAL = 45000

let _chatChave = null
let _chatMsgs = null
let _chatSincronizando = false
let _chatWs = null
let _chatTimerReconexao = null
let _chatIniciado = false

// ---------------------------------------------------------------- utilitários
function chatNaPagina() {
  return !!document.getElementById('chatList')
}

function chatUtilizador() {
  if (typeof getCurrentUser !== 'function') return null
  let u = null
  try { u = getCurrentUser() } catch (e) { u = null }
  if (!u) return null
  return {
    email: String(u.email || '').trim().toLowerCase(),
    nome: u.name || u.email || 'Administrador'
  }
}

function chatNovoId() {
  try {
    if (window.crypto && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  } catch (e) { /* ignorar */ }
  return 'm' + Date.now() + '_' + Math.random().toString(16).slice(2)
}

function chatEscaparHtml(texto) {
  return String(texto === undefined || texto === null ? '' : texto)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

// ------------------------------------------------------------------- cifra
function chatB64(buffer) {
  const bytes = new Uint8Array(buffer)
  let bin = ''
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i])
  return btoa(bin)
}

function chatDeB64(texto) {
  const bin = atob(texto)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return bytes
}

function chatObterChave() {
  if (_chatChave) return Promise.resolve(_chatChave)
  if (!window.crypto || !window.crypto.subtle) {
    return Promise.reject(new Error('Este navegador não suporta encriptação (Web Crypto).'))
  }
  const enc = new TextEncoder()
  return crypto.subtle
    .importKey('raw', enc.encode(CHAT_FRASE), 'PBKDF2', false, ['deriveKey'])
    .then(function(base) {
      return crypto.subtle.deriveKey(
        {
          name: 'PBKDF2',
          salt: enc.encode('ssevp-chat-sal-2026'),
          iterations: 120000,
          hash: 'SHA-256'
        },
        base,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt']
      )
    })
    .then(function(chave) {
      _chatChave = chave
      return chave
    })
}

function chatCifrar(objecto) {
  return chatObterChave().then(function(chave) {
    const iv = crypto.getRandomValues(new Uint8Array(12))
    return crypto.subtle
      .encrypt({ name: 'AES-GCM', iv: iv }, chave, new TextEncoder().encode(JSON.stringify(objecto)))
      .then(function(dados) {
        return 'SSEVP1:' + chatB64(iv) + ':' + chatB64(dados)
      })
  })
}

function chatDecifrar(texto) {
  if (typeof texto !== 'string' || texto.indexOf('SSEVP1:') !== 0) return Promise.resolve(null)
  const partes = texto.split(':')
  if (partes.length !== 3) return Promise.resolve(null)
  let iv, dados
  try {
    iv = chatDeB64(partes[1])
    dados = chatDeB64(partes[2])
  } catch (e) {
    return Promise.resolve(null)
  }
  return chatObterChave()
    .then(function(chave) {
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv }, chave, dados)
    })
    .then(function(claro) {
      return JSON.parse(new TextDecoder().decode(claro))
    })
    .catch(function() {
      return null
    })
}

// ------------------------------------------------------------------ histórico
function chatCarregar() {
  if (_chatMsgs) return _chatMsgs
  try {
    const raw = localStorage.getItem(CHAT_CHAVE_MSGS)
    const lista = raw ? JSON.parse(raw) : []
    _chatMsgs = Array.isArray(lista) ? lista : []
  } catch (e) {
    _chatMsgs = []
  }
  return _chatMsgs
}

function chatGuardar() {
  const lista = chatCarregar()
  if (lista.length > CHAT_LIMITE_MSGS) {
    _chatMsgs = lista.slice(lista.length - CHAT_LIMITE_MSGS)
  }
  try {
    localStorage.setItem(CHAT_CHAVE_MSGS, JSON.stringify(_chatMsgs))
  } catch (e) { /* armazenamento cheio: mantém em memória */ }
}

function chatAdicionar(msg) {
  if (!msg || !msg.id) return false
  const lista = chatCarregar()
  if (lista.some(function(m) { return m.id === msg.id })) return false
  lista.push(msg)
  lista.sort(function(a, b) { return String(a.at).localeCompare(String(b.at)) })
  chatGuardar()
  return true
}

// ------------------------------------------------------------ não lidas
function chatChaveLido(u) {
  return 'ssevp_chat_lido_' + u.email
}

function chatUltimaLeitura(u) {
  try { return localStorage.getItem(chatChaveLido(u)) || '' } catch (e) { return '' }
}

function chatNaoLidas() {
  const u = chatUtilizador()
  if (!u) return 0
  const lido = chatUltimaLeitura(u)
  return chatCarregar().filter(function(m) {
    return m.fromEmail !== u.email && String(m.at) > lido
  }).length
}

function chatMarcarLido() {
  const u = chatUtilizador()
  if (!u) return
  const lista = chatCarregar()
  const ultima = lista.length ? String(lista[lista.length - 1].at) : ''
  try { localStorage.setItem(chatChaveLido(u), ultima) } catch (e) { /* ignorar */ }
  chatAtualizarBadge()
}

function chatAtualizarBadge() {
  const el = document.getElementById('chatBadge')
  if (!el) return
  const n = chatNaoLidas()
  if (n > 0) {
    el.textContent = n > 99 ? '99+' : String(n)
    el.style.display = 'inline-block'
  } else {
    el.textContent = ''
    el.style.display = 'none'
  }
}

// ---------------------------------------------------------------- enviar
function chatEnviar(texto) {
  const u = chatUtilizador()
  if (!u) return Promise.reject(new Error('Sem sessão iniciada'))
  const limpo = String(texto || '').trim()
  if (!limpo) return Promise.resolve(null)

  const msg = {
    id: chatNovoId(),
    fromEmail: u.email,
    fromName: u.nome,
    text: limpo.slice(0, 1000),
    at: new Date().toISOString()
  }

  return chatCifrar(msg)
    .then(function(corpo) {
      return fetch('https://ntfy.sh/' + CHAT_TOPICO, { method: 'POST', body: corpo })
    })
    .then(function(resp) {
      if (!resp.ok) throw new Error('O servidor recusou a mensagem (' + resp.status + ')')
      chatAdicionar(msg)
      chatRenderizar()
      return msg
    })
}

// ---------------------------------------------------------------- receber
function chatSinceGuardado() {
  try { return localStorage.getItem(CHAT_CHAVE_SINCE) || 'all' } catch (e) { return 'all' }
}

function chatGuardarSince(valor) {
  try { localStorage.setItem(CHAT_CHAVE_SINCE, String(valor)) } catch (e) { /* ignorar */ }
}

function chatSincronizar() {
  if (_chatSincronizando) return Promise.resolve(0)
  _chatSincronizando = true

  const since = chatSinceGuardado()
  return fetch('https://ntfy.sh/' + CHAT_TOPICO + '/json?poll=1&since=' + encodeURIComponent(since), { cache: 'no-store' })
    .then(function(resp) {
      if (!resp.ok) throw new Error('Falha de rede (' + resp.status + ')')
      return resp.text()
    })
    .then(function(texto) {
      const linhas = String(texto || '').split('\n')
      let ultimoTempo = 0
      const tarefas = []

      linhas.forEach(function(linha) {
        const t = linha.trim()
        if (!t) return
        let ev
        try { ev = JSON.parse(t) } catch (e) { return }
        if (!ev || ev.event !== 'message' || !ev.message) return
        if (ev.time && ev.time > ultimoTempo) ultimoTempo = ev.time
        tarefas.push(chatDecifrar(ev.message).then(function(dados) {
          if (dados && dados.id) chatAdicionar(dados)
        }))
      })

      return Promise.all(tarefas).then(function() {
        if (ultimoTempo) chatGuardarSince(Math.max(1, ultimoTempo - 2))
        chatRenderizar()
        chatAtualizarBadge()
        chatDefinirEstado('')
        return linhas.length
      })
    })
    .catch(function(erro) {
      chatDefinirEstado('Sem ligação ao servidor. Nova tentativa automática.', true)
      return 0
    })
    .then(function(n) {
      _chatSincronizando = false
      return n
    })
}

// ------------------------------------------------------------ tempo real
function chatLigarTempoReal() {
  if (_chatWs || !('WebSocket' in window)) return
  try {
    _chatWs = new WebSocket('wss://ntfy.sh/' + CHAT_TOPICO + '/ws')
  } catch (e) {
    _chatWs = null
    return
  }

  _chatWs.onmessage = function(evento) {
    let ev
    try { ev = JSON.parse(evento.data) } catch (e) { return }
    if (!ev || ev.event !== 'message' || !ev.message) return
    chatDecifrar(ev.message).then(function(dados) {
      if (!dados || !dados.id) return
      if (chatAdicionar(dados)) {
        chatRenderizar()
        chatAtualizarBadge()
        if (chatNaPagina() && !document.hidden) chatMarcarLido()
      }
    })
  }

  _chatWs.onopen = function() {
    chatDefinirEstado('Ligado em tempo real')
  }

  _chatWs.onclose = function() {
    _chatWs = null
    chatDefinirEstado('A reconectar…', true)
    if (_chatTimerReconexao) clearTimeout(_chatTimerReconexao)
    _chatTimerReconexao = setTimeout(chatLigarTempoReal, 10000)
  }

  _chatWs.onerror = function() {
    try { if (_chatWs) _chatWs.close() } catch (e) { /* ignorar */ }
  }
}

// ---------------------------------------------------------------- interface
function chatDefinirEstado(texto, erro) {
  const el = document.getElementById('chatStatus')
  if (!el) return
  if (!texto) {
    const hora = new Date().toLocaleTimeString('pt-AO', { hour: '2-digit', minute: '2-digit' })
    el.textContent = 'Atualizado às ' + hora
    el.className = 'text-xs text-muted'
    return
  }
  el.textContent = texto
  el.className = 'text-xs ' + (erro ? 'text-danger' : 'text-muted')
}

function chatRenderizar() {
  const lista = document.getElementById('chatList')
  if (!lista) return

  const u = chatUtilizador()
  const msgs = chatCarregar()

  if (!msgs.length) {
    lista.innerHTML =
      '<div class="chat-vazio">' +
        '<i class="fas fa-comments"></i>' +
        '<p class="mb-1">Ainda não há mensagens.</p>' +
        '<p class="text-muted text-sm mb-0">Escreva abaixo para iniciar a conversa com o outro administrador.</p>' +
      '</div>'
    return
  }

  let html = ''
  let diaAtual = ''

  msgs.forEach(function(m) {
    const data = new Date(m.at)
    const dia = data.toLocaleDateString('pt-AO', { day: '2-digit', month: '2-digit', year: 'numeric' })
    if (dia !== diaAtual) {
      diaAtual = dia
      html += '<div class="chat-dia"><span>' + chatEscaparHtml(dia) + '</span></div>'
    }
    const minha = !!u && m.fromEmail === u.email
    const hora = data.toLocaleTimeString('pt-AO', { hour: '2-digit', minute: '2-digit' })
    html +=
      '<div class="chat-linha ' + (minha ? 'minha' : 'outra') + '">' +
        '<div class="chat-balao">' +
          (minha ? '' : '<div class="chat-autor">' + chatEscaparHtml(m.fromName || 'Administrador') + '</div>') +
          '<div class="chat-texto">' + chatEscaparHtml(m.text).replace(/\n/g, '<br>') + '</div>' +
          '<div class="chat-hora">' + chatEscaparHtml(hora) + '</div>' +
        '</div>' +
      '</div>'
  })

  lista.innerHTML = html
  lista.scrollTop = lista.scrollHeight
}

function chatInjetarInterface() {
  const acoes = document.querySelector('.header-actions')
  if (acoes && !document.getElementById('chatBotaoTopo')) {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.id = 'chatBotaoTopo'
    btn.className = 'header-chat'
    btn.title = 'Chat interno entre administradores'
    btn.innerHTML = '<i class="fas fa-comments"></i><span class="chat-badge" id="chatBadge" style="display:none"></span>'
    btn.addEventListener('click', function() { window.location.href = 'chat.html' })
    acoes.insertBefore(btn, acoes.firstChild)
  }

  const listaNav = document.querySelector('.nav_list')
  if (listaNav && !document.getElementById('chatNavLink')) {
    const a = document.createElement('a')
    a.href = '#'
    a.id = 'chatNavLink'
    a.className = 'nav_link'
    a.innerHTML = '<i class="fas fa-comments nav_icon"></i><span class="nav_name">Chat Interno</span>'
    a.addEventListener('click', function(ev) {
      if (ev) ev.preventDefault()
      if (typeof navigateAndClose === 'function') navigateAndClose('chat.html')
      else window.location.href = 'chat.html'
    })
    listaNav.appendChild(a)
  }
}

// ---------------------------------------------------------------- arranque
function chatIniciar() {
  if (_chatIniciado) return
  if (!chatUtilizador()) return
  _chatIniciado = true

  chatInjetarInterface()
  chatCarregar()
  chatAtualizarBadge()

  if (chatNaPagina()) {
    chatRenderizar()
    chatMarcarLido()
    chatDefinirEstado('A ligar…')
    chatSincronizar()
    chatLigarTempoReal()
    setInterval(chatSincronizar, CHAT_INTERVALO_PAGINA)

    const input = document.getElementById('chatInput')
    if (input) {
      input.addEventListener('keydown', function(ev) {
        if (ev.key === 'Enter' && !ev.shiftKey) {
          ev.preventDefault()
          window.chatEnviarDoCampo()
        }
      })
    }
  } else {
    chatSincronizar()
    setInterval(function() {
      chatSincronizar()
      chatAtualizarBadge()
    }, CHAT_INTERVALO_GLOBAL)
  }

  document.addEventListener('visibilitychange', function() {
    if (!document.hidden) {
      chatSincronizar()
      chatAtualizarBadge()
    }
  })
}

window.chatEnviarDoCampo = function() {
  const input = document.getElementById('chatInput')
  const botao = document.getElementById('chatSend')
  if (!input) return
  const texto = input.value
  if (!texto.trim()) return

  input.value = ''
  if (botao) botao.disabled = true

  chatEnviar(texto)
    .then(function() {
      chatMarcarLido()
      chatDefinirEstado('')
    })
    .catch(function(erro) {
      input.value = texto
      chatDefinirEstado(erro && erro.message ? erro.message : 'Não foi possível enviar.', true)
    })
    .then(function() {
      if (botao) botao.disabled = false
      input.focus()
    })
}

window.chatSincronizar = chatSincronizar
window.chatEnviar = chatEnviar
window.chatMarcarLido = chatMarcarLido
window.chatRenderizar = chatRenderizar

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', chatIniciar)
} else {
  chatIniciar()
}
