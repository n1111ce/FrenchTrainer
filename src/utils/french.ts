export function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function normalizeFrench(input: string, accentTolerant: boolean): string {
  let s = input
    .trim()
    .toLowerCase()
    .replace(/[’'`]/g, "'")
    .replace(/[.,!?;:«»"()]/g, '')
    .replace(/\s+/g, ' ');

  if (accentTolerant) {
    s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  return s;
}

export function isFrenchAnswerMatch(
  userInput: string,
  expected: string,
  accentTolerant: boolean
): boolean {
  const normUser = normalizeFrench(userInput, accentTolerant);
  const normExpected = normalizeFrench(expected, accentTolerant);
  if (!normUser || !normExpected) return false;
  if (normUser === normExpected) return true;

  // Also allow omitting leading indefinite/definite article if user typed core word
  const stripArticle = (str: string) =>
    str.replace(/^(un |une |des |le |la |les |l')/i, '').trim();

  if (stripArticle(normUser) && stripArticle(normUser) === stripArticle(normExpected)) {
    return true;
  }
  return false;
}

export function tokenizeFrenchPhrase(phrase: string): string[] {
  return phrase
    .replace(/[’`]/g, "'")
    .replace(/[.,!?;:«»"()]/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function blankTargetInSentence(sentence: string, target: string): string {
  if (!sentence) return '_____';
  if (!target) return sentence;

  const cleanTarget = target.replace(/[’`]/g, "'").trim();
  const normalizedSentence = sentence.replace(/[’`]/g, "'");

  const directRegex = new RegExp(escapeRegExp(cleanTarget), 'i');
  if (directRegex.test(normalizedSentence)) {
    return normalizedSentence.replace(directRegex, '_____');
  }

  // Fallback: try matching without leading article or reflexive "se "
  const core = cleanTarget.replace(/^(un |une |des |le |la |les |l'|se |s')/i, '').trim();
  if (core.length >= 3) {
    const coreRegex = new RegExp(escapeRegExp(core), 'i');
    if (coreRegex.test(normalizedSentence)) {
      return normalizedSentence.replace(coreRegex, '_____');
    }
  }

  return `${normalizedSentence} (_____)`;
}
