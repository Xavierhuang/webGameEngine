/** Index child rows once while retaining database order within each parent. */
export function groupRows<Row>(rows: readonly Row[], parentId: (row: Row) => string | null) {
  const groups = new Map<string, Row[]>();
  for (const row of rows) {
    const id = parentId(row);
    if (id == null) continue;
    const current = groups.get(id);
    if (current) current.push(row);
    else groups.set(id, [row]);
  }
  return groups;
}
