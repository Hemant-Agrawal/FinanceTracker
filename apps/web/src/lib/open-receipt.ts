import { scanPicture } from '@/data/api';
import { today } from '@/lib/date';
import { openForAi } from '@/lib/open-for-ai';
import { readReceiptScan } from '@/lib/read-scan';
import type { Receipt } from '@/lib/receipt';

/** Without the start that says it is a picture. */
export const bareData = (dataAddress: string) => dataAddress.slice(dataAddress.indexOf(',') + 1);

/** The total of a long receipt is on its last page. */
const MOST_PAGES = 3;

/** Reads a photo or a PDF of a receipt, on this device and the server. Nothing is kept. */
export async function openReceipt(file: File): Promise<Receipt> {
  const { pictures } = await openForAi(file, '', { asPictures: true });
  const pages = [];
  for (const picture of pictures!.slice(-MOST_PAGES)) pages.push(await scanPicture(bareData(picture)));
  return readReceiptScan(pages, today());
}
