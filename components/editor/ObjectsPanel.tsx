'use client';

import { useState, type ReactNode } from 'react';
import { Box, Circle, Star, User, Image, Copy, ChevronUp, ChevronDown } from 'lucide-react';
import { useTranslator } from '../common/LocaleProvider';

interface ObjectsPanelProps {
  scene: any;
  selectedObject?: any;
  onSelect: (obj: any) => void;
  onDuplicate?: (obj: any) => void;
  /** Move a sprite up or down in the list. */
  onReorder?: (obj: any, direction: -1 | 1) => void;
  missionPanel?: ReactNode;
}

const typeToIcon: Record<string, any> = {
  character: User,
  obstacle: Box,
  platform: Box,
  collectible: Star,
  sprite: Image,
  sound: Circle,
};

export default function ObjectsPanel({ scene, selectedObject, onSelect, onDuplicate, onReorder, missionPanel }: ObjectsPanelProps) {
  const t = useTranslator();
  const objects = scene?.game_objects || [];
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  return (
    <div className="border-t border-violet-100 p-3">
      <h3 className="mb-3 flex items-center justify-between text-sm font-black">
        {t('editor.sceneObjects')}
        <span className="rounded-full bg-violet-50 px-2 text-xs text-violet-700">{objects.length}</span>
      </h3>
      {(objects.length >= 5 || search) && (
        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)}
          className="studio-input mb-2 !p-2 text-sm" aria-label={t('editor.objectsPanel.search')} placeholder={t('editor.objectsPanel.search')} />
      )}
      {query && !objects.some((obj: {name:string;type:string}) => (obj.name + ' ' + obj.type).toLowerCase().includes(query)) && (
        <button type="button" onClick={() => setSearch('')} className="mb-2 text-sm font-bold text-violet-700">{t('explore.clear')}</button>
      )}
      {objects.length === 0 ? (
        <div className="text-gray-500 text-sm">{t('editor.noObjects')}</div>
      ) : (
        <ul className="space-y-2">
          {objects.map((obj: any, index: number) => {
            if (query && !(obj.name + ' ' + obj.type).toLowerCase().includes(query)) return null;
            const Icon = typeToIcon[obj.type] || Box;
            const isSelected = selectedObject?.id === obj.id;
            return (
              <li key={obj.id}>
                <div
                  className={`group flex items-center gap-1 rounded-lg border ${
                    isSelected ? 'border-purple-500 bg-purple-50' : 'border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <button
                    onClick={() => onSelect(obj)} aria-pressed={isSelected}
                    className="flex min-w-0 flex-1 items-center gap-2 px-2 py-2"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-gray-600" />
                    <div className="min-w-0 flex-1 text-left">
                      <div className="truncate text-sm font-bold text-slate-800">{obj.name || 'Object'}</div>
                      <div className="text-xs text-gray-500">{obj.type}</div>
                    </div>
                  </button>
                  {onReorder && (
                    <span className="flex shrink-0 flex-col opacity-0 transition group-hover:opacity-100 focus-within:opacity-100 [@media(hover:none)]:opacity-100">
                      <button
                        onClick={() => onReorder(obj, -1)}
                        disabled={index === 0}
                        className="rounded p-0.5 text-gray-400 hover:bg-white hover:text-gray-700 disabled:opacity-30"
                        title={t('editor.objectsPanel.moveUp')}
                      >
                        <ChevronUp className="h-3 w-3" />
                      </button>
                      <button
                        onClick={() => onReorder(obj, 1)}
                        disabled={index === objects.length - 1}
                        className="rounded p-0.5 text-gray-400 hover:bg-white hover:text-gray-700 disabled:opacity-30"
                        title={t('editor.objectsPanel.moveDown')}
                      >
                        <ChevronDown className="h-3 w-3" />
                      </button>
                    </span>
                  )}
                  {onDuplicate && (
                    <button
                      onClick={() => onDuplicate(obj)}
                      className="mr-2 shrink-0 rounded p-1 text-gray-400 opacity-0 transition hover:bg-white hover:text-gray-700 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
                      title={`Duplicate ${obj.name || 'object'}`}
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {missionPanel}
    </div>
  );
}

