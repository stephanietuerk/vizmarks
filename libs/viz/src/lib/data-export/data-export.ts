import { Injectable } from '@angular/core';
import saveAs from 'file-saver';
import { cloneDeep } from 'lodash-es';
import Papa from 'papaparse';
import { VicDataExportConfig } from './data-export-config';

/** A row of the CSV: a value for each column title. */
type CsvRow = Record<string, unknown>;

@Injectable({ providedIn: 'root' })
export class VicDataExport {
  saveCSV(name: string, dataConfigs: VicDataExportConfig[]): void {
    const blobParts: string[] = [];
    for (const dataConfig of dataConfigs) {
      const rows = this.getRows(dataConfig);
      const csv = dataConfig.flipped
        ? this.getFlippedCsv(rows, dataConfig.flippedHeaderKey)
        : Papa.unparse(rows);
      blobParts.push(csv + '\r\n'.repeat(dataConfig.marginBottom));
    }
    const blob = new Blob(blobParts, { type: 'text/csv;charset=utf-8' });
    saveAs.saveAs(blob, `${name}.csv`);
  }

  private getRows(dataConfig: VicDataExportConfig): CsvRow[] {
    return cloneDeep(dataConfig.data).map((datum) => {
      const row: CsvRow = {};
      for (const column of dataConfig.columns) {
        const value: unknown = column.valueAccessor(datum);
        // handle common unicode character replacements
        // d3 format's strange default minus character https://observablehq.com/@d3/d3-format
        row[column.title] =
          typeof value === 'string' ? value.replace(/\u2212/g, '-') : value;
      }
      return row;
    });
  }

  /** Returns a CSV with a line for each column and a value for each row. */
  private getFlippedCsv(rows: CsvRow[], headerKey?: string): string {
    const valuesByTitle = new Map<string, string[]>();
    for (const row of rows) {
      for (const [title, value] of Object.entries(row)) {
        if (headerKey && title === headerKey) continue;
        const values = valuesByTitle.get(title) ?? [];
        values.push(typeof value === 'string' ? `"${value}"` : `${value}`);
        valuesByTitle.set(title, values);
      }
    }
    const lines = [...valuesByTitle].map(([title, values]) =>
      [title, ...values].join(',')
    );
    if (headerKey) {
      lines.unshift(['', ...rows.map((row) => `${row[headerKey]}`)].join(','));
    }
    return lines.join('\r\n');
  }
}
