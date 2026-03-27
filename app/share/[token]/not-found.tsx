import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#0f0f0f] flex flex-col items-center justify-center text-center px-6">
      <div className="w-14 h-14 rounded-2xl bg-[#161616] border border-white/7 flex items-center justify-center text-2xl mb-4">🔗</div>
      <h1 className="font-serif text-[20px] text-[#f0ede8] mb-2">Link inválido ou expirado</h1>
      <p className="text-[12px] text-[#9e9b96] mb-6">Este roteiro não está mais disponível.</p>
      <Link href="/" className="px-4 py-2 bg-[#c8a96e] text-[#1a1209] rounded-xl text-[12px] font-medium hover:bg-[#e8c98e] transition-colors">
        Criar minha conta
      </Link>
    </div>
  )
}
