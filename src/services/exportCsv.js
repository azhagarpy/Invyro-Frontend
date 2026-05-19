function escapeCsvValue(value) {
  if (value === null || value === undefined) return '';
  const s = String(value);
  // Quote if it contains commas, quotes, or newlines
  if (/[",\n\r]/.test(s)) return `"${s.replaceAll('"', '""')}"`;
  return s;
}

export function toCsv({ columns, rows }) {
  const headerLine = columns.map((c) => escapeCsvValue(c.header)).join(',');
  const lines = rows.map((row) =>
    columns.map((c) => escapeCsvValue(typeof c.accessor === 'function' ? c.accessor(row) : row?.[c.accessor])).join(',')
  );
  return [headerLine, ...lines].join('\n');
}

export function downloadTextFile({ filename, content, mimeType = 'text/plain;charset=utf-8' }) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function downloadCsv({ filename, columns, rows }) {
  const csv = toCsv({ columns, rows });
  downloadTextFile({ filename, content: csv, mimeType: 'text/csv;charset=utf-8' });
}

