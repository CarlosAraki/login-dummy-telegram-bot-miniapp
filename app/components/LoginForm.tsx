"use client";

import Image from "next/image";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { resolveSourceLabel } from "@/lib/login-source";
import {
  extractTelegramUserId,
  waitForTelegramWebApp,
} from "@/lib/telegram-webapp";

const IS_DEV = process.env.NODE_ENV !== "production";

export function LoginForm() {
  const searchParams = useSearchParams();

  const sourceParam = searchParams.get("source");
  const hasValidSource = Boolean(sourceParam?.trim());
  const sourceLabel = useMemo(
    () => (sourceParam ? resolveSourceLabel(sourceParam) : ""),
    [sourceParam],
  );

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [telegramUserId, setTelegramUserId] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    void waitForTelegramWebApp().then((webApp) => {
      if (cancelled || !webApp) return;

      webApp.ready();
      webApp.expand();

      const userId = extractTelegramUserId(webApp);
      if (userId !== null) {
        setTelegramUserId(userId);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const isFormBlocked = !hasValidSource;
  const canSubmit =
    hasValidSource && username.trim().length > 0 && password.length > 0;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!canSubmit || !sourceParam) {
      return;
    }

    const payload = {
      username: username.trim(),
      password,
      source: sourceParam.trim(),
      telegramUserId,
    };

    const payloadJson = JSON.stringify(payload);

    if (window.Telegram?.WebApp?.sendData) {
      window.Telegram.WebApp.sendData(payloadJson);
      window.Telegram.WebApp.close();
    } else if (IS_DEV) {
      alert(payloadJson);
    }
  };

  return (
    <div className="flex flex-1 items-center justify-center px-4 py-8">
      <div className="w-full max-w-md">
        <div className="overflow-hidden rounded-3xl bg-white shadow-xl shadow-brand-dark/10 ring-1 ring-brand-dark/5">
          {/* Faixa decorativa com as cores do símbolo TIC RMG */}
          <div className="flex h-1.5">
            <span className="flex-1 bg-brand-accent-yellow" />
            <span className="flex-1 bg-brand-accent-green" />
            <span className="flex-1 bg-brand-accent-blue" />
            <span className="flex-1 bg-brand-accent-red" />
          </div>

          <div className="p-6 sm:p-8">
            <header className="mb-8 flex flex-col items-center text-center">
              <div className="mb-4 rounded-full bg-brand-green p-2 ring-4 ring-brand-green/60">
                <Image
                  src="/tic-rmg-logo.png"
                  alt="Logo TIC RMG"
                  width={128}
                  height={128}
                  priority
                  className="h-28 w-28 object-contain sm:h-32 sm:w-32"
                />
              </div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-blue">
                TIC RMG
              </p>
              <h1 className="mt-2 text-2xl font-bold text-brand-dark">
                Autenticação de Acesso
              </h1>
              <p className="mt-2 max-w-xs text-sm text-brand-dark/70">
                Informe suas credenciais para continuar.
              </p>
            </header>

            <div className="mb-6">
              <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-brand-dark/60">
                Fonte de login
              </span>
              {hasValidSource ? (
                <span className="inline-flex items-center rounded-full border border-brand-blue/25 bg-brand-blue/10 px-3 py-1.5 text-sm font-semibold text-brand-blue">
                  {sourceLabel}
                </span>
              ) : (
                <div
                  role="alert"
                  className="rounded-xl border border-brand-accent-red/30 bg-brand-accent-red/10 px-3 py-2.5 text-sm text-brand-dark"
                >
                  Parâmetro <code className="font-mono text-xs">source</code>{" "}
                  ausente na URL. O formulário está bloqueado.
                </div>
              )}
            </div>

            <form className="space-y-4" onSubmit={handleSubmit} noValidate>
              <div>
                <label
                  htmlFor="username"
                  className="mb-1.5 block text-sm font-semibold text-brand-dark"
                >
                  Usuário
                </label>
                <input
                  id="username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  required
                  disabled={isFormBlocked}
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  className="w-full rounded-xl border border-brand-dark/15 bg-white px-3.5 py-2.5 text-sm text-brand-dark outline-none transition placeholder:text-brand-dark/35 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 disabled:cursor-not-allowed disabled:bg-brand-green/40 disabled:text-brand-dark/40"
                  placeholder="Digite seu usuário"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-sm font-semibold text-brand-dark"
                >
                  Senha
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  disabled={isFormBlocked}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full rounded-xl border border-brand-dark/15 bg-white px-3.5 py-2.5 text-sm text-brand-dark outline-none transition placeholder:text-brand-dark/35 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 disabled:cursor-not-allowed disabled:bg-brand-green/40 disabled:text-brand-dark/40"
                  placeholder="Digite sua senha"
                />
              </div>

              <button
                type="submit"
                disabled={!canSubmit}
                className="mt-2 w-full rounded-xl bg-brand-dark px-4 py-3 text-sm font-bold text-white transition hover:bg-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-blue focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-brand-dark/25 disabled:text-white/70"
              >
                Entrar
              </button>
            </form>
          </div>
        </div>

        <p className="mt-4 text-center text-xs text-brand-dark/55">
          Tecnologia da Informação e Comunicação — Rede Mário Gatti
        </p>
      </div>
    </div>
  );
}

export function LoginFormFallback() {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-8">
      <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-xl shadow-brand-dark/10 ring-1 ring-brand-dark/5">
        <div className="flex h-1.5">
          <span className="flex-1 bg-brand-accent-yellow" />
          <span className="flex-1 bg-brand-accent-green" />
          <span className="flex-1 bg-brand-accent-blue" />
          <span className="flex-1 bg-brand-accent-red" />
        </div>
        <div className="flex flex-col items-center p-10 text-center">
          <div className="mb-4 h-28 w-28 animate-pulse rounded-full bg-brand-green" />
          <p className="text-sm font-medium text-brand-dark/60">Carregando...</p>
        </div>
      </div>
    </div>
  );
}
