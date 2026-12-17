/** Keep prompts on the selected provider even on failure. */
export type AiTurn = { role: 'user' | 'assistant'; content: string };

export async function requestAstra(
  apiKey: string,
  instructions: string,
  input: AiTurn[],
  maxOutputTokens: number,
): Promise<string> {
  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-6.3-astra',
      input,
      instructions,
      max_output_tokens: maxOutputTokens,
      store: false,
    }),
    signal: AbortSignal.timeout(45_000),
    cache: 'no-store',
  });
  // Error bodies may echo prompts and credential fragments.
  if (!response.ok) throw new Error(`Astra HTTP ${response.status}`);

  const data = await response.json();
  if (data?.status !== 'completed' || !Array.isArray(data.output)) {
    throw new Error('Astra response incomplete');
  }
  const parts: string[] = [];
  for (const item of data.output) {
    if (item?.type !== 'message' || !Array.isArray(item.content)) continue;
    for (const part of item.content) {
      if (part?.type === 'refusal') throw new Error('Astra declined request');
      if (part?.type === 'output_text' && typeof part.text === 'string') parts.push(part.text);
    }
  }
  const text = parts.join('').trim();
  if (!text) throw new Error('Astra returned no answer');
  return text;
}
