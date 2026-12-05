import { readMockMode } from '../../../integrations/extension/mockMode';

import type { GenerationResult } from './configuration';
import { requestMockConfiguration } from './mockConfiguration';
import { requestConfiguration } from './requestConfiguration';

type ConfigurationSource = {
  requiresApiKey: boolean;
  requiresConversation: boolean;
  request: (conversation: string, signal: AbortSignal) => Promise<GenerationResult>;
};

const gemini: ConfigurationSource = {
  requiresApiKey: true,
  requiresConversation: true,
  request: requestConfiguration,
};

const mock: ConfigurationSource = {
  requiresApiKey: false,
  requiresConversation: false,
  request: requestMockConfiguration,
};

export async function getConfigurationSource(): Promise<ConfigurationSource> {
  // 설정이 없거나 읽지 못하면 실제 API 경로를 사용한다.
  const useMock = await readMockMode().catch(() => false);
  return useMock ? mock : gemini;
}
