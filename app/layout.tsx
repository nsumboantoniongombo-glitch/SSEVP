import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "SSEVP - Painel Administrativo",
  description: "Sistema de Sinalização de Emergência para Viaturas com Privilégio - TFC Universidade Kimpa Vita",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="pt-AO" className="h-full">
      <body className={`h-full ${inter.className}`}>
        {children}
      </body>
    </html>
  )
}
