import type { Project } from '@/types/game';
import type { WorldTemplateCardData } from './WorldTemplateCard';

export async function loadWorldPreview(template: Pick<WorldTemplateCardData, 'id' | 'version'>, errorLabel: string) {
  const url = `/api/world-templates/${encodeURIComponent(template.id)}/preview?version=${template.version}`;
  const response = await fetch(url);
  const data = await response.json() as { preview?: Project; error?: string };
  if (!response.ok || !data.preview) throw new Error(data.error || errorLabel);
  return data.preview;
}
