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
  if (chatApagadas().indexOf(msg.id) !== -1) return false
  const lista = chatCarregar()
  if (lista.some(function(m) { return m.id === msg.id })) return false
  lista.push(msg)
  lista.sort(function(a, b) { return String(a.at).localeCompare(String(b.at)) })
  chatGuardar()
  return true
}

// ------------------------------------------------------- mensagens apagadas
// Guarda os ids apagados para que não voltem a aparecer numa sincronização.
const CHAT_CHAVE_APAGADAS = 'ssevp_chat_apagadas'
const CHAT_LIMITE_APAGADAS = 600

function chatApagadas() {
  try {
    const raw = localStorage.getItem(CHAT_CHAVE_APAGADAS)
    const lista = raw ? JSON.parse(raw) : []
    return Array.isArray(lista) ? lista : []
  } catch (e) {
    return []
  }
}

function chatMarcarApagadas(ids) {
  const atuais = chatApagadas()
  const conjunto = new Set(atuais)
  ;(ids || []).forEach(function(id) { if (id) conjunto.add(id) })
  let final = Array.from(conjunto)
  if (final.length > CHAT_LIMITE_APAGADAS) final = final.slice(final.length - CHAT_LIMITE_APAGADAS)
  try { localStorage.setItem(CHAT_CHAVE_APAGADAS, JSON.stringify(final)) } catch (e) { /* ignorar */ }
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

// ---------------------------------------------------------------- ficheiros
const CHAT_LIMITE_FICHEIRO = 6 * 1024 * 1024

function chatFormatarTamanho(bytes) {
  const n = Number(bytes) || 0
  if (n < 1024) return n + ' B'
  if (n < 1024 * 1024) return (n / 1024).toFixed(0) + ' KB'
  return (n / (1024 * 1024)).toFixed(1) + ' MB'
}

function chatCifrarBytes(arrayBuffer) {
  return chatObterChave().then(function(chave) {
    const iv = crypto.getRandomValues(new Uint8Array(12))
    return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, chave, arrayBuffer).then(function(dados) {
      const ivBytes = new Uint8Array(iv)
      const resultado = new Uint8Array(ivBytes.length + dados.byteLength)
      resultado.set(ivBytes, 0)
      resultado.set(new Uint8Array(dados), ivBytes.length)
      return resultado
    })
  })
}

function chatDecifrarBytes(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer)
  if (bytes.length < 20) return Promise.reject(new Error('Ficheiro inválido'))
  const iv = bytes.slice(0, 12)
  const dados = bytes.slice(12)
  return chatObterChave().then(function(chave) {
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv }, chave, dados)
  })
}

function chatEnviarFicheiro(file, opcoes) {
  const u = chatUtilizador()
  if (!u) return Promise.reject(new Error('Sem sessão iniciada'))
  if (!file) return Promise.reject(new Error('Nenhum ficheiro selecionado'))
  if (file.size > CHAT_LIMITE_FICHEIRO) {
    return Promise.reject(new Error('Ficheiro demasiado grande. Máximo ' + chatFormatarTamanho(CHAT_LIMITE_FICHEIRO) + '.'))
  }

  const id = chatNovoId()
  const extra = opcoes || {}

  return file.arrayBuffer()
    .then(function(buffer) { return chatCifrarBytes(buffer) })
    .then(function(cifrado) {
      return fetch('https://ntfy.sh/' + CHAT_TOPICO, {
        method: 'PUT',
        headers: { 'Filename': 'ssevp_' + id + '.bin' },
        body: cifrado
      })
    })
    .then(function(resp) {
      if (!resp.ok) throw new Error('O servidor recusou o ficheiro (' + resp.status + ')')
      return resp.json()
    })
    .then(function(info) {
      const url = info && info.attachment && info.attachment.url
      if (!url) throw new Error('O servidor não devolveu o endereço do ficheiro')

      const msg = {
        id: id,
        fromEmail: u.email,
        fromName: u.nome,
        tipo: extra.tipo || 'ficheiro',
        nome: file.name || 'ficheiro',
        mime: file.type || 'application/octet-stream',
        tamanho: file.size,
        url: url,
        extra: extra.extra || null,
        text: extra.texto || ('Enviou o ficheiro ' + (file.name || '')),
        at: new Date().toISOString()
      }

      return chatCifrar(msg)
        .then(function(corpo) {
          return fetch('https://ntfy.sh/' + CHAT_TOPICO, { method: 'POST', body: corpo })
        })
        .then(function(r2) {
          if (!r2.ok) throw new Error('O ficheiro subiu, mas a mensagem não foi enviada (' + r2.status + ')')
          chatAdicionar(msg)
          chatRenderizar()
          return msg
        })
    })
}

function chatObterFicheiro(mensagem) {
  if (!mensagem || !mensagem.url) return Promise.reject(new Error('Ficheiro indisponível'))
  return fetch(mensagem.url, { cache: 'no-store' })
    .then(function(resp) {
      if (!resp.ok) throw new Error('O ficheiro já expirou no servidor (guarda 3 horas). Peça para enviar novamente.')
      return resp.arrayBuffer()
    })
    .then(function(buffer) { return chatDecifrarBytes(buffer) })
}

function chatDescarregar(id) {
  const msg = chatCarregar().find(function(m) { return m.id === id })
  if (!msg) return
  chatDefinirEstado('A descarregar…')
  chatObterFicheiro(msg)
    .then(function(claro) {
      const blob = new Blob([claro], { type: msg.mime || 'application/octet-stream' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = msg.nome || 'ficheiro'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      setTimeout(function() { URL.revokeObjectURL(url) }, 4000)
      chatDefinirEstado('')
    })
    .catch(function(erro) {
      chatDefinirEstado(erro.message || 'Não foi possível descarregar.', true)
      alert(erro.message || 'Não foi possível descarregar o ficheiro.')
    })
}

function chatImportarPartilha(id) {
  const msg = chatCarregar().find(function(m) { return m.id === id })
  if (!msg) return
  if (!confirm('Importar os dados desta partilha para este dispositivo?')) return

  chatDefinirEstado('A importar…')
  chatObterFicheiro(msg)
    .then(function(claro) {
      const dados = JSON.parse(new TextDecoder().decode(claro))
      const r = mergeImportedData(dados, getCurrentUser())
      const novas = r.entrevistas + r.inqueritos
      const ignoradas = r.entrevistasIgnoradas + r.inqueritosIgnorados
      chatDefinirEstado('')
      if (novas === 0) {
        alert('Nada novo: os ' + ignoradas + ' registo(s) desta partilha já existiam neste dispositivo.')
      } else {
        alert('Importado: ' + r.entrevistas + ' entrevista(s) e ' + r.inqueritos + ' inquérito(s).' +
          (ignoradas ? ' ' + ignoradas + ' registo(s) já existiam.' : ''))
      }
    })
    .catch(function(erro) {
      chatDefinirEstado('', false)
      alert('Não foi possível importar: ' + (erro.message || 'erro desconhecido'))
    })
}

// --------------------------------------- partilha de dados direta no chat
function chatPartilharDados(dados, resumo) {
  const u = chatUtilizador()
  if (!u) return Promise.reject(new Error('Sem sessão iniciada'))

  const info = resumo || {}
  const texto = JSON.stringify(dados, null, 2)
  const nome = info.nome || ('partilha_ssevp_' + new Date().toISOString().slice(0, 10) + '.json')
  const blob = new Blob([texto], { type: 'application/json' })

  if (blob.size > CHAT_LIMITE_FICHEIRO) {
    return Promise.reject(new Error('A partilha é demasiado grande (' + chatFormatarTamanho(blob.size) +
      '). Use "Baixar ficheiro" e envie por WhatsApp ou e-mail.'))
  }

  const file = new File([blob], nome, { type: 'application/json' })

  return chatEnviarFicheiro(file, {
    tipo: 'partilha',
    texto: 'Partilhou dados (' + (info.entrevistas || 0) + ' entrevistas, ' + (info.inqueritos || 0) + ' inquéritos)',
    extra: {
      entrevistas: info.entrevistas || 0,
      inqueritos: info.inqueritos || 0,
      periodo: info.periodo || 'all'
    }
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

function chatCartaoFicheiro(m) {
  const partilha = m.tipo === 'partilha'
  const nome = String(m.nome || 'ficheiro')
  let icone = 'fa-file-lines'
  if (partilha) icone = 'fa-share-alt'
  else if (/\.csv$/i.test(nome)) icone = 'fa-file-csv'
  else if (/\.(json)$/i.test(nome)) icone = 'fa-file-code'
  else if (/\.pdf$/i.test(nome)) icone = 'fa-file-pdf'

  let meta = chatFormatarTamanho(m.tamanho)
  if (partilha) {
    meta = 'Partilha de dados'
    if (m.extra && m.extra.entrevistas !== undefined) {
      meta += ' • ' + m.extra.entrevistas + ' entrevista(s) • ' + m.extra.inqueritos + ' inquérito(s)'
    }
  }

  const acao = partilha ? 'importar' : 'descarregar'
  const iconeAcao = partilha ? 'fa-file-import' : 'fa-download'
  const rotulo = partilha ? 'Importar dados' : 'Descarregar'

  return '<div class="chat-ficheiro">' +
    '<div class="chat-ficheiro-icone"><i class="fas ' + icone + '"></i></div>' +
    '<div class="chat-ficheiro-info">' +
      '<div class="chat-ficheiro-nome">' + chatEscaparHtml(nome) + '</div>' +
      '<div class="chat-ficheiro-meta">' + chatEscaparHtml(meta) + '</div>' +
    '</div>' +
    '<button type="button" class="btn btn-sm btn-outline chat-ficheiro-btn" data-chat-acao="' + acao + '" data-chat-id="' + chatEscaparHtml(m.id) + '">' +
      '<i class="fas ' + iconeAcao + ' me-1"></i>' + rotulo +
    '</button>' +
  '</div>'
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
    const escolhida = _chatSelecionando && _chatEscolhidas.has(m.id)

    let conteudo
    if (m.tipo === 'ficheiro' || m.tipo === 'partilha') {
      conteudo = chatCartaoFicheiro(m)
    } else {
      conteudo = '<div class="chat-texto">' + chatEscaparHtml(m.text).replace(/\n/g, '<br>') + '</div>'
    }

    html +=
      '<div class="chat-linha ' + (minha ? 'minha' : 'outra') +
        (_chatSelecionando ? ' modo-selecao' : '') + (escolhida ? ' escolhida' : '') +
        '" data-msg-id="' + chatEscaparHtml(m.id) + '">' +
        (_chatSelecionando ? '<span class="chat-check"><i class="fas fa-check"></i></span>' : '') +
        '<div class="chat-balao">' +
          (minha ? '' : '<div class="chat-autor">' + chatEscaparHtml(m.fromName || 'Administrador') + '</div>') +
          conteudo +
          '<div class="chat-hora">' + chatEscaparHtml(hora) + '</div>' +
        '</div>' +
      '</div>'
  })

  lista.innerHTML = html
  lista.scrollTop = lista.scrollHeight
}

// --------------------------------------------------------- apagar mensagens
let _chatSelecionando = false
let _chatEscolhidas = new Set()

function chatSelecionarModo(ligar) {
  _chatSelecionando = !!ligar
  if (!_chatSelecionando) _chatEscolhidas = new Set()
  const barra = document.getElementById('chatSelecaoBar')
  if (barra) barra.style.display = _chatSelecionando ? 'block' : 'none'
  const btn = document.getElementById('chatBtnSelecionar')
  if (btn) btn.classList.toggle('btn-primary', _chatSelecionando)
  chatAtualizarBarraSelecao()
  if (typeof chatRenderizar === 'function') chatRenderizar()
}

function chatAtualizarBarraSelecao() {
  const info = document.getElementById('chatSelecaoInfo')
  if (info) info.textContent = String(_chatEscolhidas.size)
  const btn = document.getElementById('chatBtnEliminarEscolhidas')
  if (btn) btn.disabled = _chatEscolhidas.size === 0
}

function chatAlternarEscolha(id) {
  if (!id) return
  if (_chatEscolhidas.has(id)) _chatEscolhidas.delete(id)
  else _chatEscolhidas.add(id)
  const linha = document.querySelector('.chat-linha[data-msg-id="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]')
  if (linha) linha.classList.toggle('escolhida', _chatEscolhidas.has(id))
  chatAtualizarBarraSelecao()
}

function chatSelecionarTodas() {
  const todas = chatCarregar().map(function(m) { return m.id })
  if (_chatEscolhidas.size === todas.length) _chatEscolhidas = new Set()
  else _chatEscolhidas = new Set(todas)
  chatAtualizarBarraSelecao()
  chatRenderizar()
}

function chatEliminarEscolhidas() {
  const n = _chatEscolhidas.size
  if (!n) return
  if (!confirm('Eliminar ' + n + ' mensagem(ns) deste dispositivo?\n\nNota: as mensagens continuam visíveis no dispositivo do colega.')) return

  const ids = Array.from(_chatEscolhidas)
  _chatMsgs = chatCarregar().filter(function(m) { return !_chatEscolhidas.has(m.id) })
  chatMarcarApagadas(ids)
  chatGuardar()
  chatSelecionarModo(false)
  chatAtualizarBadge()
  chatDefinirEstado('')
}

function chatLimparConversa() {
  const total = chatCarregar().length
  if (!total) {
    alert('A conversa já está vazia neste dispositivo.')
    return
  }
  if (!confirm('Limpar toda a conversa deste dispositivo?\n\n' + total + ' mensagem(ns) serão apagadas aqui.\n\n' +
    'As mensagens continuam no dispositivo do colega e não podem ser recuperadas neste depois de apagadas.')) return

  const ids = chatCarregar().map(function(m) { return m.id })
  _chatMsgs = []
  chatMarcarApagadas(ids)
  chatGuardar()

  // Impede que as mensagens antigas voltem a ser descarregadas do servidor
  const agora = Math.floor(Date.now() / 1000)
  chatGuardarSince(Math.max(1, agora - 5))

  chatSelecionarModo(false)
  chatAtualizarBadge()
  chatRenderizar()
  chatDefinirEstado('Conversa limpa neste dispositivo')
  setTimeout(function() { chatDefinirEstado('') }, 4000)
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
window.chatDescarregar = chatDescarregar
window.chatImportarPartilha = chatImportarPartilha
window.chatEnviarFicheiro = chatEnviarFicheiro
window.chatSelecionarModo = chatSelecionarModo
window.chatSelecionarTodas = chatSelecionarTodas
window.chatAlternarEscolha = chatAlternarEscolha
window.chatEliminarEscolhidas = chatEliminarEscolhidas
window.chatLimparConversa = chatLimparConversa

// ------------------------------------------------- envio de ficheiros (UI)
window.chatFicheiroEscolhido = function(input) {
  const file = input && input.files && input.files[0]
  if (!file) return
  input.value = ''

  if (file.size > CHAT_LIMITE_FICHEIRO) {
    alert('Ficheiro demasiado grande (' + chatFormatarTamanho(file.size) + '). Máximo ' +
      chatFormatarTamanho(CHAT_LIMITE_FICHEIRO) + '.')
    return
  }

  const botao = document.getElementById('chatAnexo')
  if (botao) botao.disabled = true
  chatDefinirEstado('A enviar ' + file.name + '…')

  chatEnviarFicheiro(file, { texto: 'Enviou o ficheiro ' + file.name })
    .then(function() {
      chatMarcarLido()
      chatDefinirEstado('')
    })
    .catch(function(erro) {
      chatDefinirEstado(erro && erro.message ? erro.message : 'Falha ao enviar o ficheiro.', true)
      alert('Não foi possível enviar o ficheiro: ' + (erro && erro.message ? erro.message : 'erro desconhecido'))
    })
    .then(function() {
      if (botao) botao.disabled = false
    })
}

// Cliques no chat: selecao de mensagens e acoes dos cartoes de ficheiro
document.addEventListener('click', function(ev) {
  const alvo = ev.target

  // Modo de selecao: clicar numa mensagem marca/desmarca
  if (typeof _chatSelecionando !== 'undefined' && _chatSelecionando) {
    const linha = alvo && alvo.closest ? alvo.closest('.chat-linha[data-msg-id]') : null
    if (linha) {
      ev.preventDefault()
      chatAlternarEscolha(linha.getAttribute('data-msg-id'))
      return
    }
    const botaoFicheiro = alvo && alvo.closest ? alvo.closest('[data-chat-acao]') : null
    if (botaoFicheiro) { ev.preventDefault(); return }
  }

  const botao = alvo && alvo.closest ? alvo.closest('[data-chat-acao]') : null
  if (!botao) return
  ev.preventDefault()
  const acao = botao.getAttribute('data-chat-acao')
  const id = botao.getAttribute('data-chat-id')
  if (acao === 'importar') chatImportarPartilha(id)
  else chatDescarregar(id)
})

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', chatIniciar)
} else {
  chatIniciar()
}
