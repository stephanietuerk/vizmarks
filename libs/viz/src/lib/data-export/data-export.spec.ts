import { TestBed } from '@angular/core/testing';
import saveAs from 'file-saver';

import { VicDataExport } from './data-export';
import { VicDataExportConfig } from './data-export-config';

describe('DataExport', () => {
  let service: VicDataExport;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [VicDataExport],
    });
    service = TestBed.inject(VicDataExport);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('saveCSV()', () => {
    const data = [
      { fruit: 'fig, dried', count: 1 },
      { fruit: 'kiwi', count: 2 },
    ];
    let saveAsSpy: jasmine.Spy;

    beforeEach(() => {
      saveAsSpy = spyOn(saveAs, 'saveAs');
    });

    function getSavedText(): Promise<string> {
      const [blob, name] = saveAsSpy.calls.mostRecent().args;
      expect(name).toBe('fruits.csv');
      return blob.text();
    }

    it('should save a header line and a line for each datum', async () => {
      service.saveCSV('fruits', [
        new VicDataExportConfig({ data, includeAllKeysAsDefault: true }),
      ]);
      expect(await getSavedText()).toBe(
        'Fruit,Count\r\n"fig, dried",1\r\nkiwi,2'
      );
    });

    it('should accept the read-only data of a chart config', async () => {
      const readonlyData: readonly { fruit: string; count: number }[] =
        Object.freeze([...data]);
      service.saveCSV('fruits', [
        new VicDataExportConfig({
          data: readonlyData,
          includeAllKeysAsDefault: true,
        }),
      ]);
      expect(await getSavedText()).toBe(
        'Fruit,Count\r\n"fig, dried",1\r\nkiwi,2'
      );
    });

    it('should save a line for each column if flipped', async () => {
      service.saveCSV('fruits', [
        new VicDataExportConfig({
          data,
          includeAllKeysAsDefault: true,
          flipped: true,
        }),
      ]);
      expect(await getSavedText()).toBe(
        'Fruit,"fig, dried","kiwi"\r\nCount,1,2'
      );
    });

    it('should use the values of flippedHeaderKey as the header if flipped', async () => {
      service.saveCSV('fruits', [
        new VicDataExportConfig({
          data: [
            { fruit: 'fig', count: 1 },
            { fruit: 'kiwi', count: 2 },
          ],
          includeAllKeysAsDefault: true,
          flipped: true,
          flippedHeaderKey: 'fruit',
        }),
      ]);
      expect(await getSavedText()).toBe(',fig,kiwi\r\nCount,1,2');
    });

    it('should replace the minus sign of d3 formats and add the margin between tables', async () => {
      const config = new VicDataExportConfig({
        data: [{ change: '\u22125' }],
        includeAllKeysAsDefault: true,
        marginBottom: 2,
      });
      service.saveCSV('fruits', [config, config]);
      expect(await getSavedText()).toBe(
        'Change\r\n-5\r\n\r\nChange\r\n-5\r\n\r\n'
      );
    });
  });

  describe('convertToTitle function', () => {
    it('should convert camel case to title', () => {
      const dataExportConfig = new VicDataExportConfig();
      expect(dataExportConfig.convertToTitle('thisString')).toBe('This String');
      expect(dataExportConfig.convertToTitle('123String')).toBe('123 String');
      expect(dataExportConfig.convertToTitle('123string')).toBe('123 string');
      expect(dataExportConfig.convertToTitle('string123')).toBe('String 123');
      expect(dataExportConfig.convertToTitle('thisSTRING')).toBe('This STRING');
      expect(dataExportConfig.convertToTitle('thisSTRiNG')).toBe(
        'This STRi NG'
      );
    });
  });
});
