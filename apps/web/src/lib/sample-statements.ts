import PDFDocument from 'pdfkit';

// Made-up statements in the shapes that Indian banks and cards use, for tests. No person, account or amount is real.

type Cell = [edge: number, text: string, align?: 'right'];
export type Line = Cell[] | number | null;

/** Draws lines of text. A number instead of cells leaves that much room. `null` starts a new page. */
export function drawPdf(lines: Line[], password?: string): Promise<Uint8Array> {
  const doc = new PDFDocument({
    size: 'A4',
    margin: 20,
    ...(password && { userPassword: password, pdfVersion: '1.7' }),
  });
  const chunks: Buffer[] = [];
  doc.on('data', (chunk: Buffer) => chunks.push(chunk));
  const done = new Promise<Uint8Array>(resolve => doc.on('end', () => resolve(new Uint8Array(Buffer.concat(chunks)))));
  doc.fontSize(7);
  let y = 40;
  for (const line of lines) {
    if (line === null) {
      doc.addPage();
      y = 40;
    } else if (typeof line === 'number') y += line;
    else {
      for (const [edge, text, align] of line) {
        doc.text(text, align ? edge - doc.widthOfString(text) : edge, y, { lineBreak: false });
      }
      y += 10;
    }
  }
  doc.end();
  return done;
}

const r = (edge: number, text: string): Cell => [edge, text, 'right'];

/** Two columns for money, a value date before them, long descriptions, and a new page in between. */
export const TWO_COLUMNS: Line[] = [
  [
    [30, 'EXAMPLE BANK'],
    [300, 'Account No : 00000000001234'],
  ],
  [
    [30, 'MR TEST PERSON'],
    [300, 'Statement From : 01/04/2026 To : 30/04/2026'],
  ],
  20,
  [
    [30, 'Date'],
    [80, 'Narration'],
    [260, 'Chq./Ref.No.'],
    [330, 'Value Dt'],
    r(430, 'Withdrawal Amt.'),
    r(500, 'Deposit Amt.'),
    r(570, 'Closing Balance'),
  ],
  12,
  [
    [30, '01/04/26'],
    [80, 'UPI-KUMAR STORES-KUMAR@OKAXIS-'],
    [260, '0000609100001'],
    [330, '01/04/26'],
    r(430, '450.50'),
    r(570, '9,549.50'),
  ],
  [[80, 'HDFC0000001-609100001-VEGETABLES']],
  [
    [30, '02/04/26'],
    [80, 'NEFT CR-ACME TOOLS LTD-SALARY'],
    [260, 'N0920001'],
    [330, '02/04/26'],
    r(500, '50,000.00'),
    r(570, '59,549.50'),
  ],
  30,
  [
    [30, 'Page No .: 1'],
    [300, 'Registered Office Address: Example House, 500.00 Example Road'],
  ],
  null,
  [[30, 'MR TEST PERSON']],
  [
    [30, 'Date'],
    [80, 'Narration'],
    [260, 'Chq./Ref.No.'],
    [330, 'Value Dt'],
    r(430, 'Withdrawal Amt.'),
    r(500, 'Deposit Amt.'),
    r(570, 'Closing Balance'),
  ],
  12,
  [
    [30, '03/04/26'],
    [80, 'POS 416021XXXXXX1234 FOREX 12.50 USD'],
    [260, '0000000000'],
    [330, '03/04/26'],
    r(430, '1,050.00'),
    r(570, '58,499.50'),
  ],
  [[80, 'EXAMPLE SHOP']],
  [[30, '30/04/26'], [80, 'INTEREST PAID TILL 30-APR-2026'], [330, '30/04/26'], r(500, '120.00'), r(570, '58,619.50')],
  20,
  [[30, 'STATEMENT SUMMARY :-']],
  [
    [30, 'Opening Balance'],
    [150, 'Dr Count'],
    [250, 'Debits'],
    [350, 'Credits'],
    [450, 'Closing Bal'],
  ],
  [
    [30, '10,000.00'],
    [150, '2'],
    [250, '1,500.50'],
    [350, '50,120.00'],
    [450, '58,619.50'],
  ],
];

/** Narrow date columns that push the year to the next line, and dashes in empty columns. */
export const BROKEN_DATES: Line[] = [
  [
    [30, 'Txn Date'],
    [70, 'Value'],
    [110, 'Description'],
    [300, 'Ref No./Cheque'],
    r(430, 'Debit'),
    r(500, 'Credit'),
    r(570, 'Balance'),
  ],
  [
    [70, 'Date'],
    [300, 'No.'],
  ],
  [
    [30, '1 Apr'],
    [70, '1 Apr'],
    [110, 'TO TRANSFER-UPI/DR/609200001/'],
    [300, 'TRANSFER TO'],
    r(430, '200.00'),
    r(500, '-'),
    r(570, '4,800.00'),
  ],
  [
    [30, '2026'],
    [70, '2026'],
    [110, 'RAVI KUMAR/SBIN/ravi@ybl'],
    [300, '4897'],
  ],
  8,
  [
    [30, '5 Apr'],
    [70, '5 Apr'],
    [110, 'BY TRANSFER-NEFT*EXAMPLE LTD'],
    r(430, '-'),
    r(500, '1,000.00'),
    r(570, '5,800.00'),
  ],
  [
    [30, '2026'],
    [70, '2026'],
  ],
];

/** The newest first, numbered rows, one description column, and a branch code after the balance. */
export const NEWEST_FIRST: Line[] = [
  [
    [30, 'S No.'],
    [60, 'Transaction Date'],
    [140, 'Remarks'],
    r(400, 'Withdrawal (INR)'),
    r(470, 'Deposit (INR)'),
    r(540, 'Balance (INR)'),
    [555, 'Branch'],
  ],
  [
    [30, '1'],
    [60, '05-04-2026'],
    [140, 'BIL/ONL/ELECTRICITY'],
    r(400, '700.00'),
    r(470, '0.00'),
    r(540, '1,300.00'),
    [555, '248'],
  ],
  [
    [30, '2'],
    [60, '05-04-2026'],
    [140, 'UPI/ASHA/LUNCH'],
    r(400, '0.00'),
    r(470, '500.00'),
    r(540, '2,000.00'),
    [555, '248'],
  ],
  [
    [30, '3'],
    [60, '04-04-2026'],
    [140, 'ATM CASH'],
    r(400, '500.00'),
    r(470, '0.00'),
    r(540, '1,500.00'),
    [555, '248'],
  ],
];

/** Money in stands before money out, the balance before has no amount, and the sums follow without a gap. */
export const DEPOSITS_FIRST: Line[] = [
  [[30, 'DATE'], [80, 'MODE'], [130, 'PARTICULARS'], r(430, 'DEPOSITS'), r(500, 'WITHDRAWALS'), r(570, 'BALANCE')],
  [[30, '01-04-2026'], [130, 'B/F'], r(570, '10,000.00')],
  [[30, '02-04-2026'], [130, 'UPI/609200001/Payment/ravi@ybl/'], r(500, '200.00'), r(570, '9,800.00')],
  [[130, 'Example Bank/EXB000']],
  [[30, '03-04-2026'], [130, 'NEFT-ACME TOOLS'], r(430, '5,000.00'), r(570, '14,800.00')],
  [[130, 'TRANSACTION TOTAL'], r(430, '5,000.00'), r(500, '200.00')],
];

/** One column for money, with Dr and Cr behind each amount. */
export const MARKED: Line[] = [
  [[30, 'Date'], [90, 'Narration'], r(430, 'Withdrawal(Dr)/Deposit(Cr)'), r(560, 'Balance')],
  [[90, 'Opening Balance'], r(560, '300.00(Dr)')],
  [[30, '01 Apr 2026'], [90, 'UPI/MILK'], r(430, '100.00(Dr)'), r(560, '400.00(Dr)')],
  [[30, '02 Apr 2026'], [90, 'CASH DEPOSIT'], r(430, '1,000.00(Cr)'), r(560, '600.00(Cr)')],
];

/** A card: no balance, a time beside the date, and only payments are marked. */
export const CARD: Line[] = [
  [
    [30, 'Payment Due Date'],
    [150, 'Total Dues'],
    [250, 'Minimum Amount Due'],
  ],
  [
    [30, '20/05/2026'],
    [150, '2,650.00'],
    [250, '200.00'],
  ],
  [
    [30, 'Credit Limit'],
    [150, 'Available Credit Limit'],
  ],
  [
    [30, '1,00,000.00'],
    [150, '97,350.00'],
  ],
  20,
  [[30, 'Date'], [120, 'Transaction Description'], r(560, 'Amount (in Rs.)')],
  [[30, '03/04/2026 12:33:11'], [120, 'SWIGGY BANGALORE'], r(560, '450.00')],
  [[30, '09/04/2026 08:01:59'], [120, 'EXAMPLE.COM SEATTLE'], r(480, 'USD 24.00'), r(560, '2,200.00')],
  [[30, '15/04/2026'], [120, 'PAYMENT RECEIVED'], r(560, '5,000.00 Cr')],
];

/** A card that writes a plus before what comes back, and has a rupee sign that the font turns into a C. */
export const CARD_PLUS: Line[] = [
  [
    [30, 'DATE & TIME'],
    [120, 'TRANSACTION DESCRIPTION'],
    [500, 'AMOUNT'],
    [550, 'PI'],
  ],
  [
    [30, '03/04/2026| 12:33'],
    [120, 'METRO CARD'],
    [500, 'C 300.00'],
    [550, 'l'],
  ],
  [
    [30, '04/04/2026| 09:10'],
    [120, 'REFUND SHOP'],
    [492, '+'],
    [500, 'C 80.00'],
    [550, 'l'],
  ],
];

/**
 * A savings account whose heading has the opening balance next to another amount. It is overdrawn for a moment, and long
 * descriptions put the value date at the start of a line.
 */
export const OVERDRAWN: Line[] = [
  [
    [30, 'Opening Balance'],
    [120, ': 1,000.00'],
    [220, 'Limit'],
    [260, ': 0.00'],
  ],
  [[30, 'Txn Date'], [100, 'Narration'], r(400, 'Withdrawals'), r(470, 'Deposits'), r(560, 'Closing Balance')],
  [[30, '02/04/2026'], [100, 'ACH D- EXAMPLE CLEARING'], r(400, '5,000.00'), r(470, '0.00'), r(560, '-4,000.00')],
  [[100, 'CORP-0001 Value Dt 02/04/2026']],
  [[30, '02/04/2026'], [100, 'ACH D- EXAMPLE CLEARING'], r(400, '0.00'), r(470, '5,000.00'), r(560, '1,000.00')],
  [[100, 'CORP-0001 Value Dt']],
  [[100, '02/04/2026 Ref 0002']],
  [[30, '05/04/2026'], [100, 'NEFT CR-EXAMPLE LTD Value Dt'], r(400, '0.00'), r(470, '250.00'), r(560, '1,250.00')],
  [[100, '05/04/2026 Ref 0003']],
];

/** A card with a dot between day and time, and the points after the amount. */
export const CARD_POINTS: Line[] = [
  [
    [30, '03-04-2026 · 12:33'],
    [150, 'CORNER SHOP'],
    [450, 'Rs.1,200.00'],
    [530, '60'],
  ],
  [
    [30, '04-04-2026 · 09:10'],
    [150, 'Bill payment'],
    [300, 'Payment'],
    [450, '+Rs.80.00'],
  ],
];

/** A card with a panel on the left, whose text can share a line with a transaction. */
export const CARD_PANEL: Line[] = [
  [
    [200, 'Date'],
    [250, 'SerNo.'],
    [310, 'Transaction Details'],
    [440, 'Reward'],
    [480, 'Intl.#'],
    [520, 'Amount (in`)'],
  ],
  [
    [30, 'CREDIT SUMMARY'],
    [440, 'Points'],
    [480, 'amount'],
  ],
  [[200, '4000XXXXXXXX0001']],
  [
    [200, '05/04/2026'],
    [250, '10000000001'],
    [310, 'GROCER EXAMPLETOWN IN'],
    [450, '2'],
    [520, '111.00'],
  ],
  [
    [30, '50,000.00'],
    [200, '09/04/2026'],
    [250, '10000000002'],
    [310, 'BBPS Payment received'],
    [450, '0'],
    [520, '2,222.22 CR'],
  ],
  [
    [200, '08/04/2026'],
    [250, '10000000003'],
    [310, 'VIDEO SI EXAMPLETOWN IN'],
    [450, '0'],
    [520, '333.00'],
  ],
];

/** What NSDL sends: its own demat accounts, those at CDSL in another layout, and fund folios. */
export const DEMAT_CAS: Line[] = [
  [
    [30, 'NSDL Consolidated Account Statement (CAS)'],
    [300, 'CAS ID: NSDL000000000'],
  ],
  [[30, 'Statement for the period from 01-Nov-2026 to 30-Nov-2026']],
  [[30, 'TEST PERSON (PAN: AAAPA0000A)']],
  [[30, '12 EXAMPLE STREET, BENGALURU 560001']],
  20,
  [
    [30, 'NSDL Demat Account'],
    [150, 'EXAMPLE BROKER LIMITED'],
  ],
  [[30, 'DP ID: IN300000 Client ID: 10005678']],
  [
    [30, 'ACCOUNT HOLDER'],
    [150, 'TEST PERSON (PAN: AAAPA0000A)'],
  ],
  [
    [30, 'ISIN'],
    [110, 'Company Name'],
    r(330, 'Face Value'),
    r(400, 'No. of Shares'),
    r(480, 'Market Price'),
    r(560, 'Value'),
  ],
  [
    [30, 'INE000X01AA1'],
    [110, 'DEMO BANK LIMITED'],
    r(330, '1.00'),
    r(400, '50'),
    r(480, '410.50'),
    r(560, '20,525.00'),
  ],
  [[30, 'DEMOBANK.NSE']],
  [
    [30, 'INE000X01AC7'],
    [110, 'TRIAL TECHNOLOGIES'],
    r(330, '10.00'),
    r(400, '3'),
    r(480, '1,000.00'),
    r(560, '3,000.00'),
  ],
  [
    [30, 'TRIALTECH.NSE'],
    [110, 'LIMITED'],
  ],
  [[30, 'Nominee: TEST NOMINEE']],
  20,
  [
    [30, 'CDSL Demat Account'],
    [150, 'SAMPLE SECURITIES'],
  ],
  [[30, 'BO ID: 1200000000004321']],
  [
    [30, 'ISIN'],
    [110, 'Security'],
    r(280, 'Current Bal'),
    r(330, 'Frozen'),
    r(380, 'Pledged'),
    r(430, 'Free Bal'),
    r(490, 'Price'),
    r(560, 'Value'),
  ],
  [
    [30, 'INF000X01AD8'],
    [110, 'EXAMPLE GOLD ETF'],
    r(280, '20.000'),
    r(330, '--'),
    r(380, '5.000'),
    r(430, '15.000'),
    r(490, '62.1500'),
    r(560, '1,243.00'),
  ],
  [
    [30, 'INE000X01AE3'],
    [110, 'SUSPENDED LIMITED'],
    r(280, '100.000'),
    r(330, '--'),
    r(380, '--'),
    r(430, '100.000'),
    r(490, '0.0000'),
    r(560, '0.00'),
  ],
  null,
  [[30, 'Mutual Fund Folios (F)']],
  [
    [30, 'ISIN'],
    [110, 'Scheme'],
    [240, 'Folio No.'],
    r(330, 'Units'),
    r(380, 'Avg Cost'),
    r(430, 'Total Cost'),
    r(480, 'NAV'),
    r(530, 'Value'),
    r(575, 'Gain'),
  ],
  [
    [30, 'INF000X01AA1'],
    [110, 'EXAMPLE FLEXI CAP FUND'],
    [240, '10000001'],
    r(330, '759.077'),
    r(380, '52.5945'),
    r(430, '39,923.25'),
    r(480, '58.2500'),
    r(530, '44,216.24'),
    r(575, '4,292.99'),
  ],
  [[110, 'DIRECT PLAN GROWTH']],
  20,
  [[30, 'Transactions']],
  [
    [30, 'INE000X01AA1'],
    [110, 'DEMO BANK LIMITED'],
  ],
  [[30, '05-Nov-2026'], [110, 'Purchase'], r(280, '40.000'), r(330, '10.000'), r(380, '0.000'), r(430, '50.000')],
];
