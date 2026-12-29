import PDFDocument from 'pdfkit';

/**
 * Draws a made-up Consolidated Account Statement in the usual CAMS and KFintech layout, for tests and for trying the
 * import. The person, PAN, folios and amounts are invented. The fund names and ISINs are invented too.
 */
export function drawSampleCas(password?: string): Promise<Uint8Array> {
  const doc = new PDFDocument({
    size: 'A4',
    margin: 30,
    ...(password && { userPassword: password, pdfVersion: '1.7' }),
  });
  const chunks: Buffer[] = [];
  doc.on('data', (chunk: Buffer) => chunks.push(chunk));
  const done = new Promise<Uint8Array>(resolve => doc.on('end', () => resolve(new Uint8Array(Buffer.concat(chunks)))));

  let y = 40;
  const at = (x: number, text: string, size = 7) => doc.fontSize(size).text(text, x, y, { lineBreak: false });
  const right = (edge: number, text: string) => {
    doc.fontSize(7);
    doc.text(text, edge - doc.widthOfString(text), y, { lineBreak: false });
  };
  const next = (height = 11) => {
    y += height;
    if (y < 780) return;
    at(500, `Page ${doc.bufferedPageRange().count}`);
    doc.addPage();
    y = 40;
    at(30, 'CAMSCASWS-00000000-1.0');
    y += 14;
  };
  /** Date, description, amount, units, price and balance, each in its own column. */
  const row = (date: string, text: string, ...numbers: string[]) => {
    at(30, date);
    at(90, text);
    [390, 440, 490, 560].forEach((edge, index) => numbers[index] && right(edge, numbers[index]));
    next();
  };

  at(200, 'Consolidated Account Statement', 12);
  next(18);
  at(240, '01-Apr-2026 To 24-Dec-2026');
  next(16);
  at(30, 'Email Id: test.person@example.test');
  next();
  at(30, 'Test Person');
  next(20);
  ['Date', 'Transaction'].forEach((text, index) => at([30, 90][index]!, text));
  ['Amount', 'Units', 'Price', 'Unit'].forEach((text, index) => right([390, 440, 490, 560][index]!, text));
  next();
  ['(INR)', '', '(INR)', 'Balance'].forEach((text, index) => right([390, 440, 490, 560][index]!, text));
  next(16);

  at(30, 'Example Mutual Fund', 9);
  next(14);
  at(30, 'Folio No: 10000001 / 23');
  at(250, 'PAN: AAAPA0000A');
  at(400, 'KYC: OK  PAN: OK');
  next();
  at(30, 'Test Person');
  next();
  at(30, 'EX01-Example Flexi Cap Fund - Direct Plan - Growth (Advisor: DIRECT) - ISIN: INF000X01AA1');
  at(480, 'Registrar : CAMS');
  next();
  at(30, 'Nominee 1: Test Nominee  Nominee 2:  Nominee 3:');
  next();
  at(90, 'Opening Unit Balance: 0.000');
  next();
  row('05-Apr-2026', 'Purchase - Systematic Instalment (1/36)', '14,999.25', '299.985', '50.0000', '299.985');
  row('05-Apr-2026', '*** Stamp Duty ***', '0.75');
  row('05-May-2026', 'Purchase - Systematic Instalment (2/36)', '14,999.25', '291.248', '51.5000', '591.233');
  row('05-May-2026', '*** Stamp Duty ***', '0.75');
  row('10-Sep-2026', 'Redemption less TDS, STT', '(5,500.00)', '(100.000)', '55.0000', '491.233');
  row('10-Sep-2026', '*** STT Paid ***', '0.06');
  row('05-Oct-2026', 'Purchase - Systematic Instalment (7/36) - via', '14,999.25', '267.844', '56.0000', '759.077');
  at(90, 'Internet');
  next();
  row('05-Oct-2026', '*** Stamp Duty ***', '0.75');
  at(30, 'Closing Unit Balance: 759.077');
  at(150, 'NAV on 24-Dec-2026: INR 58.2500');
  at(290, 'Total Cost Value: 39,923.25');
  at(410, 'Market Value on 24-Dec-2026: INR 44,216.24');
  next(18);

  at(30, 'EX02-Example Liquid Fund - Direct Plan - Daily IDCW Reinvestment (Advisor: DIRECT) - ISIN: INF000X01AB9');
  at(480, 'Registrar : CAMS');
  next();
  at(90, 'Opening Unit Balance: 10.500');
  next();
  row('01-Jun-2026', 'Switch In - From Example Overnight Fund', '1,000.00', '1.000', '1,000.0000', '11.500');
  row('02-Jun-2026', 'IDCW Reinvestment @ Rs.1.50 per unit', '17.25', '0.017', '1,000.1000', '11.517');
  at(30, 'Closing Unit Balance: 11.517');
  at(150, 'NAV on 24-Dec-2026: INR 1,012.3400');
  at(290, 'Total Cost Value: 11,517.25');
  at(410, 'Market Value on 24-Dec-2026: INR 11,659.12');
  next(18);

  at(30, 'Sample Mutual Fund', 9);
  next(14);
  at(30, 'Folio No: 99887766');
  at(250, 'PAN: AAAPA0000A');
  next();
  at(30, 'Test Person');
  next();
  at(30, 'SMGDP-Sample ELSS Tax Saver Fund - Direct Plan - IDCW Payout (Non Demat) - ISIN: INF000Y01CD7(Advisor:');
  at(480, 'Registrar : KFINTECH');
  next();
  at(30, 'INA000000000)');
  next();
  at(90, 'Opening Unit Balance: 0.000');
  next();
  for (let month = 4; month <= 12; month++) {
    const name = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][month - 4];
    row(
      `10-${name}-2026`,
      `Systematic Investment Purchase (${month})`,
      '1,999.90',
      '99.995',
      '20.0000',
      (99.995 * (month - 3)).toFixed(3)
    );
    row(`10-${name}-2026`, '*** Stamp Duty ***', '0.10');
  }
  row('15-Dec-2026', 'IDCW Paid @ Rs.0.50 per unit', '449.98');
  at(30, 'Closing Unit Balance: 899.955');
  at(150, 'NAV on 24-Dec-2026: INR 21.0000');
  at(290, 'Total Cost Value: 17,999.10');
  at(410, 'Market Value on 24-Dec-2026: INR 18,899.06');
  next();
  doc.end();
  return done;
}
