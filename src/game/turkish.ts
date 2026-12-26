export function toTurkishUpper(value: string): string {
  return value.toLocaleUpperCase('tr-TR');
}

export function toTurkishLower(value: string): string {
  return value.toLocaleLowerCase('tr-TR');
}

export function normalizeTurkishAnswer(value: string): string {
  return toTurkishUpper(value)
    .replace(/\s+/g, '')
    .trim();
}

export function splitTurkishLetters(word: string): string[] {
  return Array.from(normalizeTurkishAnswer(word));
}
