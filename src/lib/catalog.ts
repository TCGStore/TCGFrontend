import type { CardCondition, CardSupertype, ProductType } from "@/graphql/generated";

export const PRODUCT_TYPES: { value: ProductType; label: string; plural: string }[] = [
  { value: "CARD", label: "Carta", plural: "Cartas" },
  { value: "BOOSTER_PACK", label: "Sobre", plural: "Sobres" },
  { value: "BOOSTER_BOX", label: "Booster box", plural: "Booster boxes" },
  { value: "ELITE_TRAINER_BOX", label: "Elite Trainer Box", plural: "Elite Trainer Box" },
];

export const CONDITIONS: { value: CardCondition; short: string; label: string }[] = [
  { value: "NEAR_MINT", short: "NM", label: "Near Mint" },
  { value: "LIGHTLY_PLAYED", short: "LP", label: "Lightly Played" },
  { value: "MODERATELY_PLAYED", short: "MP", label: "Moderately Played" },
  { value: "HEAVILY_PLAYED", short: "HP", label: "Heavily Played" },
  { value: "DAMAGED", short: "DMG", label: "Damaged" },
];

export const SUPERTYPES: { value: CardSupertype; label: string }[] = [
  { value: "POKEMON", label: "Pokémon" },
  { value: "TRAINER", label: "Entrenador" },
  { value: "ENERGY", label: "Energía" },
];

/** Valores tal como vienen de pokemontcg.io (filtro energyType). */
export const ENERGY_TYPES: { value: string; label: string; color: string }[] = [
  { value: "Grass", label: "Planta", color: "#3f9a46" },
  { value: "Fire", label: "Fuego", color: "#d9482b" },
  { value: "Water", label: "Agua", color: "#2b7fd4" },
  { value: "Lightning", label: "Rayo", color: "#e3b40f" },
  { value: "Psychic", label: "Psíquico", color: "#8b4fb3" },
  { value: "Fighting", label: "Lucha", color: "#b0632d" },
  { value: "Darkness", label: "Oscuridad", color: "#2f3a48" },
  { value: "Metal", label: "Metal", color: "#8592a3" },
  { value: "Dragon", label: "Dragón", color: "#a78a2a" },
  { value: "Fairy", label: "Hada", color: "#d468a3" },
  { value: "Colorless", label: "Incoloro", color: "#a7a29a" },
];

export const LANGUAGES: { value: string; short: string; label: string }[] = [
  { value: "en", short: "EN", label: "Inglés" },
  { value: "ja", short: "JP", label: "Japonés" },
  { value: "es", short: "ES", label: "Español" },
];

/**
 * Sets que carga hoy el catálogo: los del import por defecto de catalog-service
 * (sv3pt5, sv3, sv1) y el sellado japonés del seed. El BFF no expone una lista de
 * sets, así que si se importan otros hay que agregarlos aquí.
 */
export const SETS: { code: string; name: string; era: string }[] = [
  { code: "MEW", name: "Scarlet & Violet—151", era: "Scarlet & Violet" },
  { code: "OBF", name: "Obsidian Flames", era: "Scarlet & Violet" },
  { code: "SVI", name: "Scarlet & Violet", era: "Scarlet & Violet" },
  { code: "SV2a", name: "Pokémon Card 151", era: "Japón" },
];

export function productTypeLabel(type: ProductType): string {
  return PRODUCT_TYPES.find((t) => t.value === type)?.label ?? type;
}

export function conditionShort(condition: CardCondition): string {
  return CONDITIONS.find((c) => c.value === condition)?.short ?? condition;
}

export function conditionLabel(condition: CardCondition): string {
  return CONDITIONS.find((c) => c.value === condition)?.label ?? condition;
}

export function supertypeLabel(supertype: CardSupertype): string {
  return SUPERTYPES.find((s) => s.value === supertype)?.label ?? supertype;
}

export function languageShort(code: string): string {
  return LANGUAGES.find((l) => l.value === code)?.short ?? code.toUpperCase();
}

export function languageLabel(code: string): string {
  return LANGUAGES.find((l) => l.value === code)?.label ?? code;
}

export function energy(value: string) {
  return ENERGY_TYPES.find((e) => e.value === value) ?? { value, label: value, color: "#a7a29a" };
}

export function setName(code: string): string {
  return SETS.find((s) => s.code === code)?.name ?? code;
}
