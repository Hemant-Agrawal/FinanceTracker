import { describe, expect, it } from 'vitest';
import { readBalance } from '@/core/bank-balance';

// All made up, in the shapes that Indian banks are believed to use.

const read = (text: string) => readBalance(text, '2026-12-28');

describe('reading the balance in a bank message', () => {
  it.each([
    ['Rs 2,000 withdrawn from A/c XX4321 at ATM on 26-12-2026. Avl Bal Rs 12,345.67', 12_345_67],
    [
      'Dear Customer, Your A/C XXXXX654321 has a debit by transfer of Rs 1,500.00 on 26/12/26. Avl Bal Rs 8,500.00.-SBI',
      8_500_00,
    ],
    [
      'UPDATE: INR 5,000.00 debited from HDFC Bank XX4321 on 26-DEC-26. Info: ACH D- EXAMPLE FUND-ABC123. Avl bal:INR 10,000.00',
      10_000_00,
    ],
    ['ICICI Bank Acc XX4321 debited Rs. 5,000.00 on 26-Dec-26. Available Balance is Rs. 60,000.00', 60_000_00],
    [
      'Rs.120 Dr. from A/C XXXXXX4321 and Cr. to shop@okaxis. Ref:635200000001. AvlBal:Rs900.10(2026:12:26 19:05:10)',
      900_10,
    ],
    ['A/c XX4321 credited with Rs.500.00 on 26-12-26. Total Bal:Rs.1500.00CR. Avlbl Amt:Rs.1200.00', 1_500_00],
    ['A/c XX4321 credited with Rs.500.00 on 26-12-26. Avl Bal Rs.1200.00 Total Bal Rs.1500.00', 1_500_00],
    [
      'A/c *4321 Debited for Rs:120.00 on 26-12-2026 19:05:10 by Mob Bk ref no 635200000001 Avl Bal Rs:900.10.If not you, Call 18001234',
      900_10,
    ],
    ['INR 500.00 debited from A/c XX4321 on 26-12-26. Total Avail.bal INR 1,500.00', 1_500_00],
    ['Avl Bal INR 10,000. INR 75.00 debited from A/c 4321 to VPA 9876543210@ybl on 26-12-26', 10_000_00],
    ['Avl Bal in A/c XX4321 as of 26-12-26 is Rs 12,345.67', 12_345_67],
    ['Rs 100 debited from A/c XX4321 on 26-12-26. Bal: 1234.50', 1_234_50],
    ['Rs 100 debited from A/c XX4321 on 26-12-26. Bal Rs 250.00 DR', -250_00],
    ['Rs 100 spent with Debit Card 1111 from A/c XX4321 on 26-12-26. Avl Bal Rs 50', 50_00],
  ])('%s', (text, balance) => {
    expect(read(text)).toMatchObject({ balance, date: '2026-12-26' });
  });

  it('names the account', () => {
    expect(read('Avl Bal in A/c XX4321 is Rs 5.00')).toEqual({ balance: 5_00, ending: '4321', date: '2026-12-28' });
  });

  it.each([
    'Rs.450.00 debited from A/c XX4321 on 26-12-26 to VPA shop@icici',
    'INR 750 spent on Card XX5678 on 26-12-26 at SHOP. Avl Limit: INR 99,250.00',
    'Rs.750 spent on Credit Card XX5678 on 26-12-26 at SHOP. Avl bal: Rs.10000',
    'Maintain a minimum balance of Rs 10,000 in A/c XX4321 to avoid charges',
    'Your A/c XX4321 balance is below Rs 5,000.00',
    'Avl Bal 900. Rs 50.00 debited from A/c XX4321 on 26-12-26',
    'Avl Bal Rs 900.00 in A/c XX4321, Avl Bal Rs 100.00 in A/c XX9999',
    'Rs 100 debited on 26-12-26. Avl Bal Rs 900.00',
    '123456 is your OTP. A/c XX4321 Avl Bal Rs 900.00',
    '',
  ])('says nothing for: %s', text => {
    expect(read(text)).toBeNull();
  });
});
