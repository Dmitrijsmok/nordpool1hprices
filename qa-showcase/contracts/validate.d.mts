export function slotProblems(body: { prices: { start: string; end: string }[] }): string[];
export function contractProblems(contract: 'prices' | 'error', body: unknown): string[];
