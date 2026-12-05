// Quartermaster entry point. The UI calls askQuartermaster() and always gets an AgentMessage
// back (see schema.js), whichever backend answered.
import { runLocalAgent } from './localAgent';
import { isLlmReady, runLlmAgent } from './llmAgent';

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
  if (config && config.mode === 'llm') reply.note = 'AI mode is on but no model is set, so I used my built-in rules. Add a model in settings.';
  return reply;
}

export { PROVIDERS, apiKeyStore, isLlmReady } from './llmAgent';
export { runLocalAgent } from './localAgent';
