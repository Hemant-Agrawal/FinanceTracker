import { createWriteStream, openAsBlob } from 'node:fs';
import { readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { ReadableStream } from 'node:stream/web';
import { AwsClient } from 'aws4fetch';
import { FILE_NAME, FILE_PREFIXES, timeOf } from '@/backup/format';
import type { Config } from '@/config';

/** Newest first. Anything that is not one of our backups is ignored, and so never deleted. */
const onlyBackups = (names: string[]) =>
  names
    .filter(name => FILE_NAME.test(name))
    // By time, because older ones have another name.
    .sort((a, b) => timeOf(b)!.getTime() - timeOf(a)!.getTime());

export async function listLocal(folder: string): Promise<string[]> {
  try {
    return onlyBackups(await readdir(folder));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
}

export const deleteLocal = (folder: string, name: string) => rm(join(folder, name), { force: true });

/** S3-compatible storage. Works with a bucket used only for these backups. */
export class RemoteStorage {
  private readonly client: AwsClient;

  private constructor(
    private readonly bucketUrl: string,
    region: string,
    accessKeyId: string,
    secretAccessKey: string
  ) {
    this.client = new AwsClient({ accessKeyId, secretAccessKey, region, service: 's3', retries: 3 });
  }

  static from(config: Config): RemoteStorage | null {
    const { BACKUP_S3_ENDPOINT, BACKUP_S3_BUCKET, BACKUP_S3_REGION, BACKUP_S3_KEY_ID, BACKUP_S3_SECRET } = config;
    if (!BACKUP_S3_ENDPOINT || !BACKUP_S3_BUCKET || !BACKUP_S3_KEY_ID || !BACKUP_S3_SECRET) return null;
    const bucketUrl = `${BACKUP_S3_ENDPOINT.replace(/\/+$/, '')}/${encodeURIComponent(BACKUP_S3_BUCKET)}`;
    return new RemoteStorage(bucketUrl, BACKUP_S3_REGION, BACKUP_S3_KEY_ID, BACKUP_S3_SECRET);
  }

  private async send(path: string, init: RequestInit = {}, minutes = 1): Promise<Response> {
    // Signed first, so the body is sent as it is and never read into memory.
    const { body, ...unsigned } = init;
    const signed = await this.client.sign(`${this.bucketUrl}${path}`, unsigned);
    const response = await fetch(signed.url, {
      method: signed.method,
      headers: signed.headers,
      body,
      signal: AbortSignal.timeout(minutes * 60_000),
    });
    if (!response.ok) throw new Error(`Off-server storage answered with status ${response.status}`);
    return response;
  }

  async upload(folder: string, name: string): Promise<void> {
    await this.send(`/${name}`, { method: 'PUT', body: await openAsBlob(join(folder, name)) }, 60);
  }

  async download(name: string, targetPath: string): Promise<void> {
    const response = await this.send(`/${name}`, {}, 60);
    await pipeline(Readable.fromWeb(response.body as ReadableStream), createWriteStream(targetPath, { mode: 0o600 }));
  }

  async list(): Promise<string[]> {
    // Far fewer files than the 1,000 that fit in one answer, because old ones are removed.
    const names = new Set<string>();
    for (const prefix of FILE_PREFIXES) {
      const response = await this.send(`?list-type=2&prefix=${prefix}`);
      for (const [, name] of (await response.text()).matchAll(/<Key>([^<]+)<\/Key>/g)) names.add(name!);
    }
    return onlyBackups([...names]);
  }

  async delete(name: string): Promise<void> {
    await this.send(`/${name}`, { method: 'DELETE' });
  }
}
