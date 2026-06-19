/** ID Telegram do admin master — bypass visual apenas em desenvolvimento */
export const TEST_ADMIN_TELEGRAM_ID = 972379984;

export function isTestAdmin(telegramUserId: number | null): boolean {
  return telegramUserId === TEST_ADMIN_TELEGRAM_ID;
}

/** Em produção nunca usa fallback; em dev permite ID fixo quando initData está ausente */
export function resolveTelegramUserId(
  detectedUserId: number | null,
  isDev: boolean,
): { effectiveUserId: number | null; isTestMode: boolean } {
  if (detectedUserId !== null) {
    return { effectiveUserId: detectedUserId, isTestMode: false };
  }

  if (isDev) {
    return {
      effectiveUserId: TEST_ADMIN_TELEGRAM_ID,
      isTestMode: true,
    };
  }

  return { effectiveUserId: null, isTestMode: false };
}
