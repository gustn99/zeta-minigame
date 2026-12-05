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

// true: 맥락·키 없이 시연. false: 기존 Gemini 경로. 변경 후 다시 빌드한다.
const useMock = false;

export const configurationSource = useMock ? mock : gemini;
