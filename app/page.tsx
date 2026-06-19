"use client";

import { FormEvent, Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";

// Tipagem mínima da API exposta pelo script telegram-web-app.js
declare global {
  interface Window {
    Telegram?: {
      WebApp: TelegramWebApp;
    };
  }
}

interface TelegramWebApp {
  ready: () => void;
  expand: () => void;
  sendData: (data: string) => void;
  initData: string;
  initDataUnsafe: {
    user?: {
      id: number | string;
    };
  };
}

/** Extrai o ID do usuário a partir de initDataUnsafe ou, em fallback, do initData assinado */
function extractTelegramUserId(webApp: TelegramWebApp): number | null {
  const unsafeId = webApp.initDataUnsafe?.user?.id;

  if (typeof unsafeId === "number" && Number.isFinite(unsafeId)) {
    return unsafeId;
  }

  if (typeof unsafeId === "string" && unsafeId.trim()) {
    const parsed = Number(unsafeId);
    if (Number.isFinite(parsed)) return parsed;
  }

  if (!webApp.initData) {
    return null;
  }

  try {
    const userJson = new URLSearchParams(webApp.initData).get("user");
    if (!userJson) return null;

    const user = JSON.parse(userJson) as { id?: number | string };
    if (typeof user.id === "number" && Number.isFinite(user.id)) {
      return user.id;
    }
    if (typeof user.id === "string" && user.id.trim()) {
      const parsed = Number(user.id);
      if (Number.isFinite(parsed)) return parsed;
    }
  } catch {
    return null;
  }

  return null;
}

/** Aguarda o script do Telegram ficar disponível (evita falha por timing no carregamento) */
function waitForTelegramWebApp(timeoutMs = 8000): Promise<TelegramWebApp | null> {
  return new Promise((resolve) => {
    const existing = window.Telegram?.WebApp;
    if (existing) {
      resolve(existing);
      return;
    }

    const startedAt = Date.now();

    const intervalId = window.setInterval(() => {
      const webApp = window.Telegram?.WebApp;
      if (webApp || Date.now() - startedAt >= timeoutMs) {
        window.clearInterval(intervalId);
        resolve(webApp ?? null);
      }
    }, 50);
  });
}

/** Mapeia o valor do parâmetro `source` da URL para o rótulo exibido na interface */
const SOURCE_LABELS: Record<string, string> = {
  HMMG: "HMMG",
  CHPEO: "CHPEO",
  REDE_MARIO_GATTI: "Rede Mário Gatti",
  RMG: "Rede Mário Gatti",
  GLPI: "GLPI internal database",
  GLPI_INTERNAL: "GLPI internal database",
};

function resolveSourceLabel(source: string): string {
  const normalized = source.trim().toUpperCase();
  return SOURCE_LABELS[normalized] ?? source.trim();
}

function LoginForm() {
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
  const [telegramReady, setTelegramReady] = useState(false);

  // Inicializa o Telegram WebApp e extrai o ID do usuário via initDataUnsafe / initData
  useEffect(() => {
    let cancelled = false;

    void waitForTelegramWebApp().then((webApp) => {
      if (cancelled) return;

      if (!webApp) {
        setTelegramReady(true);
        return;
      }

      webApp.ready();
      webApp.expand();

      const userId = extractTelegramUserId(webApp);
      if (userId !== null) {
        setTelegramUserId(userId);
      }

      setTelegramReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const isFormBlocked = !hasValidSource;
  const canSubmit =
    hasValidSource &&
    username.trim().length > 0 &&
    password.length > 0 &&
    telegramUserId !== null;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!canSubmit || !sourceParam || telegramUserId === null) {
      return;
    }

    const payload = {
      username: username.trim(),
      password,
      source: sourceParam.trim(),
      telegramUserId,
    };

    // Envia os dados ao bot e fecha a Mini App automaticamente
    window.Telegram?.WebApp?.sendData(JSON.stringify(payload));
  };

  return (
    <div className="flex flex-1 items-center justify-center px-4 py-8">
      <div className="w-full max-w-sm">
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
          <header className="mb-6 text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-sky-600">
              Bot interno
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

            {telegramReady && telegramUserId === null && hasValidSource && (
              <p className="text-xs text-amber-700">
                Não foi possível identificar o usuário do Telegram. Abra esta
                tela pelo bot para continuar.
              </p>
            )}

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

function LoginFormFallback() {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-8">
      <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-500 shadow-sm">
        Carregando...
      </div>
    </div>
  );
}

// Suspense é exigido pelo Next.js ao usar useSearchParams() em Client Components
export default function Home() {
  return (
    <Suspense fallback={<LoginFormFallback />}>
      <LoginForm />
    </Suspense>
  );
}
