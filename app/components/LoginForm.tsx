"use client";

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

  // Fonte de login definida exclusivamente pela query string (?source=...)
  const sourceParam = searchParams.get("source");
  const hasValidSource = Boolean(sourceParam?.trim());
  const sourceLabel = useMemo(
    () => (sourceParam ? resolveSourceLabel(sourceParam) : ""),
    [sourceParam],
  );

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [telegramUserId, setTelegramUserId] = useState<number | null>(null);

  // Tenta obter o ID do Telegram quando disponível (opcional)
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
      <div className="w-full max-w-sm">
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
          <header className="mb-6 text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-sky-600">
              Bot GLPI
            </p>
            <h1 className="mt-2 text-2xl font-semibold text-zinc-900">
              Autenticação de Acesso
            </h1>
            <p className="mt-2 text-sm text-zinc-500">
              Informe suas credenciais para continuar.
            </p>
          </header>

          {/* Badge somente leitura com a fonte de login identificada na URL */}
          <div className="mb-6">
            <span className="mb-2 block text-xs font-medium uppercase tracking-wide text-zinc-500">
              Fonte de login
            </span>
            {hasValidSource ? (
              <span className="inline-flex items-center rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-sm font-medium text-sky-800">
                {sourceLabel}
              </span>
            ) : (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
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
                className="mb-1.5 block text-sm font-medium text-zinc-700"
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
                className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 disabled:cursor-not-allowed disabled:bg-zinc-100 disabled:text-zinc-400"
                placeholder="Digite seu usuário"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-sm font-medium text-zinc-700"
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
                className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 disabled:cursor-not-allowed disabled:bg-zinc-100 disabled:text-zinc-400"
                placeholder="Digite sua senha"
              />
            </div>

            <button
              type="submit"
              disabled={!canSubmit}
              className="mt-2 w-full rounded-xl bg-sky-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-500"
            >
              Entrar
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function LoginFormFallback() {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-8">
      <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-500 shadow-sm">
        Carregando...
      </div>
    </div>
  );
}
