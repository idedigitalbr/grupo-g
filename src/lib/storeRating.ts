/* Nota e total de avaliações demonstrativos de cada loja.
   Sempre os mesmos para a mesma loja, para o card do diretório e o cabeçalho da loja ficarem iguais. */

export type StoreRating = { score: number; scoreLabel: string; reviews: number };

function hashOf(text: string): number {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function storeRatingOf(storeId: string): StoreRating {
  const hash = hashOf(storeId);
  const score = 4.3 + (hash % 8) / 10; // 4,3 a 5,0
  const reviews = 40 + (Math.floor(hash / 8) % 440); // 40 a 479
  return { score, scoreLabel: score.toFixed(1).replace('.', ','), reviews };
}

export function reviewsLabel(reviews: number): string {
  return `${reviews} ${reviews === 1 ? 'avaliação' : 'avaliações'}`;
}
