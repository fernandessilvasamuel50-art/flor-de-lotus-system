'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { registerCustomer } from '@/services/customer-auth';

function getRedirectPath(fallback: string) {
  if (typeof window === 'undefined') return fallback;

  const redirect = new URLSearchParams(window.location.search).get('redirect');

  if (
    !redirect ||
    !['/agendamento', '/cliente/painel', '/cliente/painel/mensagens'].includes(
      redirect.split('?')[0],
    )
  ) {
    return fallback;
  }

  return redirect;
}

export default function CadastroClientePage() {
  const router = useRouter();

  const [name, setName] = useState('');
  const [website, setWebsite] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage('');

    if (!name.trim() || !email.trim() || !phone.trim() || !password.trim()) {
      setErrorMessage('Preencha todos os campos.');
      return;
    }

    if (password.length < 8) {
      setErrorMessage('A palavra-passe precisa ter pelo menos 8 caracteres.');
      return;
    }

    try {
      setLoading(true);

      const data = await registerCustomer({
        name,
        email,
        phone,
        password,
        website,
      });

      localStorage.setItem('customer_token', data.accessToken);
      localStorage.setItem('customer_data', JSON.stringify(data.customer));

      router.push(getRedirectPath('/cliente/painel'));
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Não foi possível criar a conta.';
      setErrorMessage(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth bg-[#F8F5F1] px-6 py-16 text-[#7A624D]">
      <div className="mx-auto max-w-lg rounded-[28px] border border-[#E8DDD1] bg-white p-8 shadow-sm">
        <p className="mb-2 text-sm uppercase tracking-[0.3em] text-[#A98C72]">
          Área do cliente
        </p>
        <h1 className="text-3xl font-semibold">Criar conta</h1>

        <p className="mt-3 text-sm leading-7 text-[#8B735C]">
          Crie sua conta para agilizar seus próximos agendamentos.
        </p>

        {errorMessage ? (
          <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {errorMessage}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <input
            name="website"
            value={website}
            onChange={(event) => setWebsite(event.target.value)}
            autoComplete="off"
            tabIndex={-1}
            aria-hidden="true"
            className="absolute -left-[10000px] h-px w-px"
          />
          <label className="block">
            Nome
            <input
              type="text"
              autoComplete="name"
              required
              placeholder="Seu nome"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-2xl border border-[#DCCDBE] bg-white px-4 py-3"
            />
          </label>

          <label className="block">
            E-mail
            <input
              type="email"
              autoComplete="email"
              required
              placeholder="Seu email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-2xl border border-[#DCCDBE] bg-white px-4 py-3"
            />
          </label>

          <label className="block">
            Telefone
            <input
              type="text"
              autoComplete="tel"
              required
              placeholder="Seu telefone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-2xl border border-[#DCCDBE] bg-white px-4 py-3"
            />
          </label>

          <label className="block">
            Palavra-passe
            <input
              type="password"
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
              required
              placeholder="Palavra-passe (mínimo de 8 caracteres)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-2xl border border-[#DCCDBE] bg-white px-4 py-3"
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-[#BFA58A] px-6 py-3 text-white transition hover:opacity-90 disabled:opacity-60"
          >
            {loading ? 'A criar conta…' : 'Criar conta'}
          </button>
        </form>
        <button
          type="button"
          className="underline mt-6 text-sm"
          onClick={() => router.push('/cliente/login' + window.location.search)}
        >
          Já tem conta? Entrar
        </button>
      </div>
    </main>
  );
}
