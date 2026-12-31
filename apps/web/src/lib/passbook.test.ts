import { describe, expect, it } from 'vitest';
import { readPassbook } from '@/lib/passbook';

// Made up, in the layouts of EPFO and the NPS record keepers.

const EPF = [
  'Member Passbook [ 2025-2026 ]',
  'Member ID / Name BGBNG00000000000000000 / TEST PERSON',
  'OB Int. Updated upto 31/03/2025 1,00,000 50,000 20,000',
  'Apr-2025 15/05/2025 CR Cont. For Due-Month 052025 15,000 15,000 1,800 550 1,250',
  'Mar-2026 14/04/2026 CR Cont. For Due-Month 042026 15,000 15,000 1,800 550 1,250',
  'Total Contributions for the year [ 2025-2026 ] 21,600 6,600 15,000',
  'Total Transfer-Ins/VDRs for the year [ 2025-2026 ] 0 0 0',
  'Total Withdrawals for the year [ 2025-2026 ] 10,000 0 0',
  'Int. Updated upto 31/03/2026 8,250 4,125 0',
  'Closing Balance as on 31/03/2026 1,19,850 60,725 35,000',
];

describe('reading an EPF passbook', () => {
  it('adds both shares, without the pension part', () => {
    expect(readPassbook(EPF, 'epf')).toEqual({ day: '2026-03-31', value: 1_80_575_00, invested: null });
  });

  it('works out the running year, which has no closing balance yet', () => {
    const running = EPF.filter(row => !/^(Closing|Int\.)/.test(row));
    expect(readPassbook(running, 'epf')).toEqual({ day: '2026-04-14', value: 1_68_200_00, invested: null });
  });

  it('counts money that came from an earlier employer', () => {
    const moved = EPF.map(row =>
      row
        .replace(/^(Total Transfer-Ins.*\]) 0 0 0$/, '$1 30,000 10,000 0')
        .replace('1,19,850 60,725', '1,49,850 70,725')
    );
    expect(readPassbook(moved, 'epf')).toEqual({ day: '2026-03-31', value: 2_20_575_00, invested: null });
  });

  it('reads rows with a Hindi name before the English one', () => {
    const running = EPF.filter(row => !/^(Closing|Int\.)/.test(row)).map(row => row.replace(/^(OB|Total)/, 'कुल $1'));
    expect(readPassbook(running, 'epf').value).toBe(1_68_200_00);
  });

  it('stops when the sums do not fit', () => {
    const wrong = EPF.map(row => row.replace('1,19,850', '1,91,850'));
    expect(() => readPassbook(wrong, 'epf')).toThrow('do not add up');
    expect(() => readPassbook(['Dear member'], 'epf')).toThrow('by hand');
  });
});

describe('reading an NPS statement', () => {
  const heading = ['Statement Period: From April 01, 2025 to March 31, 2026', 'Investment Summary'];
  it('finds the value by its sum', () => {
    const rows = [
      ...heading,
      'Value of your Holdings (Investments) as on March 31, 2026 (in Rs) No of Contributions Total Contribution',
      '₹ 5,12,345.67 60 ₹ 4,20,000.00 ₹ 10,000.00 ₹ 1,02,345.67 0.00 10.21%',
    ];
    expect(readPassbook(rows, 'nps')).toEqual({ day: '2026-03-31', value: 5_12_345_67, invested: 4_10_000_00 });
  });

  it('understands a loss, and numbers on two lines', () => {
    const rows = [...heading, 'Holdings as on 31-Mar-2026', '95,000.00 12 1,00,000.00', '0.00 (5,000.00) 0.00'];
    expect(readPassbook(rows, 'nps')).toEqual({ day: '2026-03-31', value: 95_000_00, invested: 1_00_000_00 });
    expect(() => readPassbook([...heading, '1.00 2.00 3.00 4.50'], 'nps')).toThrow('by hand');
  });
});
