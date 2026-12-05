import { readApiKey } from '../../api-key/storage';

import { parseGeneration, type GenerationResult } from './configuration';
import { responseSchema, systemInstruction } from './prompt';

export async function generateConfiguration(conversation: string, signal: AbortSignal): Promise<GenerationResult> {
  let key: string | null;

  try {
    key = await readApiKey();
  } catch {
    return { ok: false, reason: 'api-unavailable', diagnostic: { stage: 'key-storage' } };
  }

  if (!key) return { ok: false, reason: 'key-missing' };
  signal.throwIfAborted();

  let response: Response;

  try {
    response = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST', signal,
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key, 'Api-Revision': '2026-05-20' },
      body: JSON.stringify({
        model: 'gemini-3.5-flash-lite',
        system_instruction: systemInstruction,
        input: conversation,
        store: false,
        generation_config: { thinking_level: 'low' },
        response_format: { type: 'text', mime_type: 'application/json', schema: responseSchema },
      }),
    });
  } catch {
    signal.throwIfAborted();
    return { ok: false, reason: 'api-unavailable', diagnostic: { stage: 'network' } };
  }

  if (!response.ok) {
    const diagnostic = { stage: 'api-response' as const, httpStatus: response.status };
    // 오류 원문이나 요청 헤더를 로그·채팅 메시지로 전달하지 않는다.
    if (response.status === 401) return { ok: false, reason: 'key-invalid', diagnostic };
    if (response.status === 403) return { ok: false, reason: 'api-forbidden', diagnostic };
    if (response.status === 429) return { ok: false, reason: 'api-limited', diagnostic };
    if (response.status === 503) return { ok: false, reason: 'api-overloaded', diagnostic };

    if (response.status === 400) {
      const error: unknown = await response.json().catch(() => null);
      if (isInvalidKey(error)) return { ok: false, reason: 'key-invalid', diagnostic };
    }

    return { ok: false, reason: 'api-unavailable', diagnostic };
  }

  try {
    const interaction: unknown = await response.json();
    const text = readOutputText(interaction);
    if (text === null) return { ok: false, reason: 'invalid-configuration' };

    return parseGeneration(JSON.parse(text));
  } catch {
    signal.throwIfAborted();
    return { ok: false, reason: 'invalid-configuration' };
  }
}

function isInvalidKey(value: unknown): boolean {
  if (!value || typeof value !== 'object' || !('error' in value)) return false;

  const error = value.error;
  if (!error || typeof error !== 'object' || !('details' in error) || !Array.isArray(error.details)) return false;

  return error.details.some(detail => detail && typeof detail === 'object' && detail.reason === 'API_KEY_INVALID');
}

function readOutputText(value: unknown): string | null {
  if (!value || typeof value !== 'object' || !('status' in value) || value.status !== 'completed'
    || !('steps' in value) || !Array.isArray(value.steps)) return null;

  const text: string[] = [];

  for (const step of value.steps) {
    if (!step || typeof step !== 'object' || step.type !== 'model_output' || !Array.isArray(step.content)) continue;

    for (const content of step.content) {
      if (content && content.type === 'text' && typeof content.text === 'string') text.push(content.text);
    }
  }

  return text.length ? text.join('') : null;
}
