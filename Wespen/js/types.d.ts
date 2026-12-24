// Shared types, imported in JSDoc with `@import`.
export type Language = "de" | "en";

export interface Settings {
  /** null = language of the device */
  language: Language | null;
}

export interface Rng {
  next(): number;
  int(n: number): number;
  shuffle<T>(array: T[]): T[];
  getState(): number;
}
