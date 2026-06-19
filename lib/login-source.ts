/** Mapeia o valor bruto de `?source=` para o rótulo exibido na UI */
const SOURCE_LABELS: Record<string, string> = {
  HMMG: "HMMG",
  CHPEO: "CHPEO",
  RMG: "Rede Mário Gatti",
  REDE_MARIO_GATTI: "Rede Mário Gatti",
  GLPI: "GLPI (banco interno)",
  GLPI_INTERNAL: "GLPI (banco interno)",
};

export function resolveSourceLabel(source: string): string {
  const normalized = source.trim().toUpperCase();
  return SOURCE_LABELS[normalized] ?? source.trim();
}
