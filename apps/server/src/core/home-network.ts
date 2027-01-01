import { createHmac, hkdfSync } from 'node:crypto';
import { BlockList, isIP } from 'node:net';

// At home, the mobile app may go straight to the server, often without https. Any other computer could answer at the
// same address in another network, so the server proves who it is before the app sends the login there.

/**
 * What a phone keeps to recognise this server. It opens nothing. Each person has their own, so nobody can pretend to
 * be the server for someone else in the same home.
 */
export function homeKey(secret: string, userId: string): string {
  return Buffer.from(hkdfSync('sha256', secret, userId, 'home network v1', 32)).toString('base64url');
}

/** Shows that this server knows the key, without showing the key. The address is included, so nobody can change it. */
export function homeProof(secret: string, userId: string, nonce: string, origin: string): string {
  return createHmac('sha256', homeKey(secret, userId)).update(`${nonce}\n${origin}`).digest('base64url');
}

const home = new BlockList();
home.addSubnet('127.0.0.0', 8);
home.addSubnet('10.0.0.0', 8);
home.addSubnet('172.16.0.0', 12);
home.addSubnet('192.168.0.0', 16);
home.addSubnet('169.254.0.0', 16);
home.addAddress('::1', 'ipv6');
home.addSubnet('fc00::', 7, 'ipv6');
home.addSubnet('fe80::', 10, 'ipv6');

/**
 * Whether a request stayed inside a private network, given every address it passed. Without this, a stranger's computer
 * could pass the question on to the server over the internet, and show the answer as its own.
 */
export function isFromHome(addresses: string[]): boolean {
  return addresses.every(address => {
    const plain = address
      .trim()
      .replace(/^::ffff:(?=\d+\.)/i, '')
      .replace(/%.*$/, '');
    const family = isIP(plain);
    return family !== 0 && home.check(plain, family === 6 ? 'ipv6' : 'ipv4');
  });
}
