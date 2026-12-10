# SSEVP - Sistema de Sinalização de Emergência para Viaturas com Privilégio

Painel administrativo web para informatizar os formulários de entrevistas e inquéritos do Trabalho de Fim de Curso (TFC) - Licenciatura em Engenharia Informática, Universidade Kimpa Vita, Uíge, Angola.

## Estrutura do Projeto

```
SSEVP_SISTEMA/
├── app/
│   ├── login/                 # Tela de login
│   ├── dashboard/             # Painel administrativo (protegido)
│   │   ├── page.tsx           # Resumo estatístico
│   │   ├── layout.tsx         # Layout com sidebar + navbar
│   │   ├── instituicoes/      # Gestão de instituições
│   │   ├── formularios/       # Entrevistas C1-C4
│   │   ├── cidadaos/          # Inquérito aos cidadãos C5
│   │   ├── relatorios/        # Relatórios PDF/CSV
│   │   └── cadastro/          # Cadastro de contas admin
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx               # Redirect para login
├── components/
│   ├── Sidebar.tsx
│   ├── Navbar.tsx
│   └── InterviewForm.tsx      # Formulário dinâmico C1-C4
├── lib/
│   ├── auth.ts                # Autenticação (localStorage)
│   └── data.ts                # Instituições, entrevistas, inquéritos
├── middleware.ts              # Proteção de rotas
├── vercel.json                # Configuração Vercel
├── package.json
├── tailwind.config.ts
├── tsconfig.json
└── README.md
```

## Funcionalidades

1. **Tela de Login** (`/login`) - Acesso com duas contas admin pré-cadastradas
2. **Cadastro de Contas** (`/dashboard/cadastro`) - Criar novas contas de administrador
3. **Dashboard** (`/dashboard`) - Resumo com estatísticas (instituições, entrevistas, cidadãos)
4. **Instituições** - Cadastro de Hospital, Bombeiros, Polícia Nacional, Viação e Trânsito
5. **Entrevistas (C1-C4)** - Formulários oficiais do dossiê SSEVP:
   - C1: Directores, Comandantes e Responsáveis Institucionais (15 questões)
   - C2: Motoristas de Viaturas Prioritárias (14 questões)
   - C3: Responsáveis Técnicos (13 questões)
   - C4: Responsáveis do Serviço de Viação e Trânsito (12 questões)
6. **Inquérito aos Cidadãos (C5)** - 24 questões do dossiê, anónimo e para maiores de 18 anos
7. **Relatórios** - Geração de PDF e CSV com dados estatísticos e gráficos (Recharts)
8. **Responsivo** - Funciona em desktop, tablet e mobile

## Contas Pré-Cadastradas

| Nome | E-mail | Senha |
|------|--------|-------|
| Nsumbo António Ngombo | nsumbo@kimpa vita.ao | ssevp2026 |
| Clemente Manuel Dinis José | clemente@kimpa vita.ao | ssevp2026 |

## Instalação Local

```bash
# Entrar na pasta do projeto
cd SSEVP_SISTEMA

# Instalar dependências
npm install

# Executar em desenvolvimento
npm run dev

# Build para produção
npm run build

# Iniciar servidor de produção
npm start
```

A aplicação estará disponível em `http://localhost:3000`.

## Deploy na Vercel

1. Faça push do código para o repositório GitHub:
   ```bash
   git init
   git add .
   git commit -m "Sistema SSEVP - Painel administrativo TFC"
   git remote add origin https://github.com/nsumboantoniongombo-glitch/SSEVP.git
   git branch -M main
   git push -u origin main
   ```

2. Acesse [vercel.com](https://vercel.com), importe o repositório `SSEVP` e faça o deploy.

3. O projeto já inclui `vercel.json` configurado para Next.js.

## Tecnologias

- **Next.js 14** (App Router)
- **TypeScript**
- **Tailwind CSS**
- **Lucide React** (ícones)
- **Recharts** (gráficos)
- **jsPDF + jspdf-autotable** (exportação PDF)
- **PapaParse** (exportação CSV)
- **localStorage** (persistência local dos dados)

## Notas sobre os Formulários

Todas as perguntas dos formulários (C1-C5) foram extraídas fielmente do documento "Dossiê SSEVP documento único consolidado.docx" (versão de 10 de dezembro de 2026) e reproduzidas no sistema. Os dados coletados podem ser exportados em PDF e CSV para uso no capítulo de análise e interpretação de dados do TFC.

## Licença

Académico - Trabalho de Fim de Curso, Universidade Kimpa Vita.
