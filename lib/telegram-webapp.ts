/** Tipagem mínima da API exposta pelo script telegram-web-app.js */
export interface TelegramWebApp {
  ready: () => void;
  expand: () => void;
  close: () => void;
  sendData: (data: string) => void;
  initData: string;
  initDataUnsafe: {
    user?: {
      id: number | string;
    };
  };
}

declare global {
  interface Window {
    Telegram?: {
      WebApp: TelegramWebApp;
    };
  }
}

/** Extrai o ID do usuário de initDataUnsafe ou, em fallback, do initData assinado */
export function extractTelegramUserId(webApp: TelegramWebApp): number | null {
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

/** Aguarda window.Telegram.WebApp ficar disponível (poll até timeoutMs) */
export function waitForTelegramWebApp(
  timeoutMs = 8000,
): Promise<TelegramWebApp | null> {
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
