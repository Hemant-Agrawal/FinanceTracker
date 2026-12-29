import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';
import { CoreError } from '@/core/errors';
import { answerShape, type AskModel, type Question } from '@/core/file-reader';

// The only place that talks to an AI model. Errors say what to do, and never hold what was sent or a key.

/** A model on a small computer of someone's own takes its time. */
const PATIENCE_MS = 280_000;
const MAX_ANSWER = 2_000_000;
const MAX_TOKENS = 16_000;

const TOO_LONG = 'The answer was too long. Remove some lines, or choose a shorter period.';
const UNUSABLE = 'The model gave no usable answer. Try again, or choose another model.';

export const askModel: AskModel = (reader, question) =>
  reader.provider === 'claude'
    ? askClaude(reader.model, reader.key!, question)
    : askCompatible(reader.address, reader.model, reader.key, question);

function explain(status: number | undefined): CoreError {
  if (status === 401 || status === 403)
    return new CoreError('invalid', 'The API key was refused. An admin has to check it.');
  if (status === 404) return new CoreError('invalid', 'This model or address was not found. An admin has to check it.');
  if (status === 402 || status === 429) {
    return new CoreError('conflict', 'The AI service has reached its limit. Try again later, or check its credit.');
  }
  if (status === 400 || status === 413 || status === 422) {
    return new CoreError(
      'invalid',
      'The model did not accept this. It may not read pictures, or the part was too long.'
    );
  }
  return new CoreError('conflict', 'The AI model cannot be reached right now. Try again later.');
}

async function askClaude(model: string, apiKey: string, { instructions, text, picture }: Question): Promise<unknown> {
  // Everything is given here, so nothing is picked up from the server's surroundings.
  const client = new Anthropic({
    apiKey,
    authToken: null,
    baseURL: 'https://api.anthropic.com',
    maxRetries: 1,
    timeout: PATIENCE_MS / 2,
    logLevel: 'off',
  });
  try {
    const answer = await client.messages.create({
      model,
      max_tokens: MAX_TOKENS,
      system: instructions,
      messages: [
        {
          role: 'user',
          content: picture
            ? [
                { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: picture } },
                { type: 'text', text: 'Copy the transactions from this picture.' },
              ]
            : `<document>\n${text}\n</document>`,
        },
      ],
      output_config: { format: zodOutputFormat(answerShape) },
    });
    if (answer.stop_reason === 'max_tokens') throw new CoreError('invalid', TOO_LONG);
    if (answer.stop_reason === 'refusal') throw new CoreError('invalid', 'The model refused to read this.');
    if (answer.stop_reason !== 'end_turn') throw new CoreError('invalid', UNUSABLE);
    return jsonIn(answer.content.flatMap(block => (block.type === 'text' ? block.text : [])).join(''));
  } catch (error) {
    if (error instanceof CoreError) throw error;
    throw explain(error instanceof Anthropic.APIError ? error.status : undefined);
  }
}

const reply = z.object({
  choices: z
    .array(z.object({ message: z.object({ content: z.string() }), finish_reason: z.string().nullish() }))
    .min(1),
});

async function askCompatible(
  address: string,
  model: string,
  key: string | null,
  { instructions, text, picture }: Question
): Promise<unknown> {
  const schema = z.toJSONSchema(answerShape);
  const send = (withSchema: boolean) =>
    fetch(`${address}/chat/completions`, {
      method: 'POST',
      // The address was checked. Where it would send us was not.
      redirect: 'error',
      signal: AbortSignal.timeout(PATIENCE_MS),
      headers: { 'content-type': 'application/json', ...(key && { authorization: `Bearer ${key}` }) },
      body: JSON.stringify({
        model,
        stream: false,
        messages: [
          {
            role: 'system',
            // Also in words, because not every program keeps to the schema.
            content: `${instructions}\n\nAnswer only with JSON that fits this schema:\n${JSON.stringify(schema)}`,
          },
          {
            role: 'user',
            content: picture
              ? [
                  { type: 'text', text: 'Copy the transactions from this picture.' },
                  { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${picture}` } },
                ]
              : `<document>\n${text}\n</document>`,
          },
        ],
        ...(withSchema && {
          response_format: { type: 'json_schema', json_schema: { name: 'transactions', strict: true, schema } },
        }),
      }),
    });
  let status: number | undefined;
  let body = '';
  try {
    let response = await send(true);
    if (response.status === 400 || response.status === 422) {
      await response.body?.cancel();
      response = await send(false);
    }
    status = response.status;
    if (response.ok) body = await readLimited(response);
    else await response.body?.cancel();
  } catch {
    throw explain(undefined);
  }
  if (status !== 200) throw explain(status);
  const parsed = reply.safeParse(jsonIn(body));
  if (!parsed.success) throw new CoreError('invalid', 'This address does not answer like an AI model. Check it.');
  const [choice] = parsed.data.choices;
  if (choice!.finish_reason === 'length') throw new CoreError('invalid', TOO_LONG);
  return jsonIn(choice!.message.content);
}

async function readLimited(response: Response): Promise<string> {
  const parts: Uint8Array[] = [];
  let size = 0;
  for await (const part of response.body ?? []) {
    size += part.length;
    if (size > MAX_ANSWER) throw new Error('The answer is too large');
    parts.push(part);
  }
  return Buffer.concat(parts).toString('utf8');
}

/** Some models think aloud first, or put their answer into a code block. */
function jsonIn(text: string): unknown {
  const plain = text.replace(/<think>[\s\S]*?<\/think>/g, '');
  const [from, to] = [plain.indexOf('{'), plain.lastIndexOf('}')];
  try {
    return JSON.parse(plain.slice(from, to + 1));
  } catch {
    throw new CoreError('invalid', UNUSABLE);
  }
}
