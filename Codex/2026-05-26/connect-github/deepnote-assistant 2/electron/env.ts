import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_OPENAI_MODEL = 'gpt-4.1-mini';
const DEFAULT_WEB_SEARCH_PROVIDER = 'tavily';

let dotEnvLoaded = false;

export type ElectronOpenAiEnv = {
  apiKey?: string;
  model: string;
};

export type ElectronWebSearchEnv = {
  apiKey?: string;
  provider: string;
};

export function getElectronOpenAiEnv(): ElectronOpenAiEnv {
  loadDotEnv();

  return {
    apiKey: process.env.OPENAI_API_KEY,
    model: process.env.OPENAI_MODEL?.trim() || DEFAULT_OPENAI_MODEL
  };
}

export function getElectronWebSearchEnv(): ElectronWebSearchEnv {
  loadDotEnv();

  return {
    apiKey: process.env.WEB_SEARCH_API_KEY,
    provider: process.env.WEB_SEARCH_PROVIDER?.trim() || DEFAULT_WEB_SEARCH_PROVIDER
  };
}

function loadDotEnv(): void {
  if (dotEnvLoaded) {
    return;
  }

  dotEnvLoaded = true;
  const envPath = path.resolve(process.cwd(), '.env');

  if (!fs.existsSync(envPath)) {
    return;
  }

  const envFile = fs.readFileSync(envPath, 'utf-8');
  for (const line of envFile.split(/\r?\n/)) {
    const trimmedLine = line.trim();
    if (!trimmedLine || trimmedLine.startsWith('#')) {
      continue;
    }

    const separatorIndex = trimmedLine.indexOf('=');
    if (separatorIndex === -1) {
      continue;
    }

    const key = trimmedLine.slice(0, separatorIndex).trim();
    const value = trimmedLine.slice(separatorIndex + 1).trim();

    if (!process.env[key]) {
      process.env[key] = stripOptionalQuotes(value);
    }
  }
}

function stripOptionalQuotes(value: string): string {
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1);
  }

  return value;
}
