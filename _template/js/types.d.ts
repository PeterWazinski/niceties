// Shared types, imported in JSDoc with `@import`.
export type Theme = "navy" | "darkgreen";
export type Language = "de" | "en";

export interface Settings {
  theme: Theme;
  /** null = language of the device */
  language: Language | null;
}

export interface Rng {
  next(): number;
  int(n: number): number;
  shuffle<T>(array: T[]): T[];
  getState(): number;
}
