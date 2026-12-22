/* Distribui N itens em linhas de até 3, as mais cheias primeiro, para a última linha nunca deixar vazio:
   cada item ocupa uma fração de uma grade de 6 colunas (3 por linha = 2 colunas, 2 por linha = 3, 1 por linha = 6). */
export function rowSpans(count: number): number[] {
  const rows = Math.ceil(count / 3);
  const spans: number[] = [];
  let left = count;
  for (let row = 0; row < rows; row += 1) {
    const size = Math.ceil(left / (rows - row));
    for (let index = 0; index < size; index += 1) spans.push(6 / size);
    left -= size;
  }
  return spans;
}
