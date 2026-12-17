'use client';

import { Play } from 'lucide-react';
import Image from 'next/image';

export interface WorldTemplateCardData {
  id: string;
  version: number;
  title: string;
  description: string;
  genre: string;
  cardArt: string;
  missions: Array<{ id: string }>;
}

export default function WorldTemplateCard({
  template,
  selected,
  onSelect,
  onPreview,
  selectLabel = 'Choose',
  previewLabel = 'Preview',
  missionLabel = '{count} missions',
}: {
  template: WorldTemplateCardData;
  selected: boolean;
  onSelect: (template: WorldTemplateCardData) => void;
  onPreview?: (template: WorldTemplateCardData, trigger: HTMLButtonElement) => void;
  selectLabel?: string;
  previewLabel?: string;
  missionLabel?: string;
}) {
  const descriptionId = `${template.id}-description`;
  const missionCount = missionLabel.replace('{count}', String(template.missions.length));

  return (
    <article className={`relative min-h-56 overflow-hidden rounded-2xl border-2 text-start transition ${
        selected
          ? 'border-violet-600 bg-violet-50 shadow-lg shadow-violet-900/10'
          : 'border-slate-100 bg-white hover:border-violet-300 hover:shadow-md'
      }`}>
      <Image src={template.cardArt} alt="" width={832} height={468} unoptimized className="aspect-[2.3] w-full object-cover" />
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-black text-slate-900">{template.title}</h2>
          {selected && <span className="rounded-full bg-violet-600 px-2 py-0.5 text-xs font-bold text-white">✓</span>}
        </div>
        <p className="mt-1 text-sm leading-5 text-slate-600">{template.description}</p>
        <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold text-slate-600">
          <span className="rounded-full bg-slate-100 px-2.5 py-1">{template.genre}</span>
          <span className="rounded-full bg-slate-100 px-2.5 py-1">
            {missionCount}
          </span>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            aria-label={`${selectLabel} ${template.title}`}
            aria-describedby={descriptionId}
            aria-pressed={selected}
            onClick={() => onSelect(template)}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-violet-700 focus:outline-none focus:ring-4 focus:ring-violet-300"
          >
            {selectLabel}
          </button>
          {onPreview && (
            <button
              type="button"
              aria-label={`${previewLabel} ${template.title}`}
              onClick={(event) => onPreview(template, event.currentTarget)}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-violet-200 bg-white px-4 py-2 text-sm font-bold text-violet-700 transition hover:bg-violet-50 focus:outline-none focus:ring-4 focus:ring-violet-200"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              {previewLabel}
            </button>
          )}
        </div>
      </div>
      <p id={descriptionId} className="sr-only">
        {template.title}. {template.description}. {template.genre}. {missionCount}.
      </p>
    </article>
  );
}
