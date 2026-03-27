'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

export default function CadastroPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const supabase = createClient()

  async function handleCadastro(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: name } },
    })
    if (error) setError(error.message)
    else setSuccess(true)
    setLoading(false)
  }

  async function handleGoogleLogin() {
    setLoading(true)
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    })
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0f0f0f] px-4">
        <div className="w-full max-w-sm text-center">
          <div className="w-12 h-12 rounded-full bg-[#4ecf8a]/10 border border-[#4ecf8a]/25 flex items-center justify-center mx-auto mb-4">
            <span className="text-[#4ecf8a] text-xl">✓</span>
          </div>
          <h2 className="text-[15px] font-medium text-[#f0ede8] mb-2">Confirme seu e-mail</h2>
          <p className="text-[12px] text-[#9e9b96]">
            Enviamos um link de confirmação para <strong className="text-[#f0ede8]">{email}</strong>.
            Acesse o e-mail e clique no link para ativar sua conta.
          </p>
          <Link href="/login" className="block mt-6 text-[12px] text-[#c8a96e] hover:underline">
            Voltar para o login
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0f0f0f] px-4">
      <div className="w-full max-w-sm">

        {/* Logo */}
        <div className="flex items-center gap-3 justify-center mb-8">
          <div className="w-9 h-9 rounded-xl bg-[#c8a96e] flex items-center justify-center font-serif text-[#1a1209] text-lg font-bold">
            R
          </div>
          <span className="font-serif text-xl text-[#f0ede8]">
            Rota<span className="text-[#c8a96e]">Certa</span>
          </span>
        </div>

        <div className="bg-[#161616] border border-white/7 rounded-2xl p-7">
          <h1 className="text-[15px] font-medium text-[#f0ede8] mb-1">Criar sua conta</h1>
          <p className="text-[12px] text-[#9e9b96] mb-6">Comece a planejar sua próxima viagem.</p>

          {/* Google */}
          <button
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-white/10 bg-white/5 text-[13px] text-[#f0ede8] hover:bg-white/10 transition-colors mb-4 disabled:opacity-50"
          >
            <GoogleIcon />
            Continuar com Google
          </button>

          <div className="flex items-center gap-3 mb-4">
            <div className="flex-1 h-px bg-white/7" />
            <span className="text-[11px] text-[#5e5c58]">ou</span>
            <div className="flex-1 h-px bg-white/7" />
          </div>

          <form onSubmit={handleCadastro} className="flex flex-col gap-3">
            <div>
              <label className="block text-[11px] text-[#9e9b96] mb-1.5">Nome</label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Seu nome"
                required
                className="w-full bg-[#1e1e1e] border border-white/7 rounded-xl px-3 py-2.5 text-[13px] text-[#f0ede8] placeholder-[#5e5c58] outline-none focus:border-[#c8a96e]/50 transition-colors"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#9e9b96] mb-1.5">E-mail</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="seu@email.com"
                required
                className="w-full bg-[#1e1e1e] border border-white/7 rounded-xl px-3 py-2.5 text-[13px] text-[#f0ede8] placeholder-[#5e5c58] outline-none focus:border-[#c8a96e]/50 transition-colors"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#9e9b96] mb-1.5">Senha</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                minLength={6}
                required
                className="w-full bg-[#1e1e1e] border border-white/7 rounded-xl px-3 py-2.5 text-[13px] text-[#f0ede8] placeholder-[#5e5c58] outline-none focus:border-[#c8a96e]/50 transition-colors"
              />
            </div>

            {error && (
              <p className="text-[12px] text-[#ff6b6b]">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-[#c8a96e] text-[#1a1209] rounded-xl text-[13px] font-medium hover:bg-[#e8c98e] transition-colors disabled:opacity-50 mt-1"
            >
              {loading ? 'Criando conta…' : 'Criar conta'}
            </button>
          </form>
        </div>

        <p className="text-center text-[12px] text-[#5e5c58] mt-4">
          Já tem conta?{' '}
          <Link href="/login" className="text-[#c8a96e] hover:underline">
            Entrar
          </Link>
        </p>
      </div>
    </div>
  )
}

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
    </svg>
  )
}
