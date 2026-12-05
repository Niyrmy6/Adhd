// Quartermaster entry point. The UI calls askQuartermaster() and always gets an AgentMessage
// back (see schema.js), whichever backend answered.
import { runLocalAgent } from './localAgent';
import { isLlmReady, llmMissing, runLlmAgent } from './llmAgent';

const MISSING_NOTE = {
  key: 'AI mode needs your free API key. Tap the gear icon to add it. Until then I used my built-in rules.',
  model: 'AI mode is on but no model is set, so I used my built-in rules. Add a model in settings.',
  provider: 'AI mode is on but no provider is set, so I used my built-in rules.',
};

/**
 * @param {string} input   what the user typed
 * @param {object} ctx     { tasks, level, gold, hp }
 * @param {object} config  advisor config from the save ({ mode, provider, endpoint, model })
 * @param {object[]} history previous chat messages
 */
export async function askQuartermaster(input, ctx, config, history) {
  if (isLlmReady(config)) {
    try {
      return await runLlmAgent(input, ctx, config, history);
    } catch (e) {
      const fallback = runLocalAgent(input, ctx);
      fallback.note = `The AI advisor couldn't answer (${e.message}). I used my built-in rules instead.`;
      return fallback;
    }
  }
  // Small delay so the reply doesn't flash in; feels like a considered answer.
  await new Promise((r) => setTimeout(r, 450));
  const reply = runLocalAgent(input, ctx);
  const missing = llmMissing(config);
  if (MISSING_NOTE[missing]) reply.note = MISSING_NOTE[missing];
  return reply;
}

export { DEFAULT_PROVIDER, PROVIDERS, apiKeyStore, isLlmReady, llmMissing, modelFor } from './llmAgent';
export { runLocalAgent } from './localAgent';
