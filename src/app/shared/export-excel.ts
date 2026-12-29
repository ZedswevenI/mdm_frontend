import writeExcelFile from 'write-excel-file/browser';

/** Downloads rows as an .xlsx file. Column titles are the keys of the first row. */
export async function exportExcel(rows: Record<string, string | number>[], sheet: string, widths: number[], fileName: string): Promise<void> {
  const titles = Object.keys(rows[0] ?? {});
  const header = titles.map((value) => ({ value, fontWeight: 'bold' as const }));
  const data = rows.map((row) => titles.map((t) => ({ value: row[t] })));
  await writeExcelFile([header, ...data], { sheet, columns: widths.map((width) => ({ width })) }).toFile(fileName);
}
