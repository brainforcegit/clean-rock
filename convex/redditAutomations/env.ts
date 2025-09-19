import { encodeBase64 } from "./utils";

const ensureEnv = (name: string, value: string | undefined) => {
  if (!value) throw new Error(`${name} is not configured`);
  return value;
};

export const DATAFORSEO_USERNAME = ensureEnv(
  "DATAFORSEO_USERNAME",
  process.env.DATAFORSEO_USERNAME,
);

export const DATAFORSEO_PASSWORD = ensureEnv(
  "DATAFORSEO_PASSWORD",
  process.env.DATAFORSEO_PASSWORD,
);

export const OPENROUTER_API_KEY = ensureEnv(
  "OPENROUTER_API_KEY",
  process.env.OPENROUTER_API_KEY,
);

export const REDDIT_CLIENT_ID = ensureEnv(
  "REDDIT_CLIENT_ID",
  process.env.REDDIT_CLIENT_ID,
);

export const REDDIT_CLIENT_SECRET = ensureEnv(
  "REDDIT_CLIENT_SECRET",
  process.env.REDDIT_CLIENT_SECRET,
);

export const REDDIT_USER_AGENT = ensureEnv(
  "REDDIT_USER_AGENT",
  process.env.REDDIT_USER_AGENT,
);

export const dataForSeoBasicAuthHeader = () =>
  encodeBase64(`${DATAFORSEO_USERNAME}:${DATAFORSEO_PASSWORD}`);

export const redditBasicAuthHeader = () =>
  encodeBase64(`${REDDIT_CLIENT_ID}:${REDDIT_CLIENT_SECRET}`);
