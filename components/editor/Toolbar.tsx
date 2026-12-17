'use client';

import { Box, Circle, Star, User, Music, Sparkles } from 'lucide-react';
import { useTranslator } from '../common/LocaleProvider';
import { PALETTE } from '../common/design';

interface ToolbarProps {
  onAddObject: (type: string) => void;
  onOpenAI?: () => void;
}

type ToolbarItem = {
  type: string;
  name: string;
  icon: typeof Box;
  description: string;
  accent: string;
};

// Accent colors mirror the block palette used elsewhere in the app so a kid
// forming a mental map of "characters are blue, obstacles are red" carries
// that intuition into the block editor.
const GAME_OBJECTS: ToolbarItem[] = [
  { type: 'character', name: 'Character', icon: User, description: 'A hero, enemy, or NPC', accent: PALETTE.motion },
  { type: 'platform', name: 'Platform', icon: Box, description: 'Ground, walls, and terrain', accent: PALETTE.control },
  { type: 'collectible', name: 'Collectible', icon: Star, description: 'Coins, stars, keys', accent: PALETTE.events },
  { type: 'obstacle', name: 'Obstacle', icon: Circle, description: 'Hazards to avoid', accent: PALETTE.lists },
  { type: 'particles', name: 'Effect', icon: Sparkles, description: 'Sparkles, fire, smoke', accent: PALETTE.looks },
  { type: 'sound', name: 'Sound', icon: Music, description: 'Music and sound effects', accent: PALETTE.sound },
];

/**
 * Toolbar labels are translated at render time — GAME_OBJECTS is module-level
 * data, so it can't call a hook itself.
 *
 * The `description` strings above are the English fallback. They were the only
 * part of this panel left untranslated, so a Korean child read 캐릭터 with
 * "A hero, enemy, or NPC" underneath it.
 */
const TOOLBAR_DESCRIPTIONS: Record<string, any> = {
  character: 'toolbar.desc.character',
  platform: 'toolbar.desc.platform',
  collectible: 'toolbar.desc.collectible',
  obstacle: 'toolbar.desc.obstacle',
  particles: 'toolbar.desc.particles',
  sound: 'toolbar.desc.sound',
};

const TOOLBAR_LABELS: Record<string, any> = {
  character: 'toolbar.character',
  platform: 'toolbar.platform',
  collectible: 'toolbar.collectible',
  obstacle: 'toolbar.obstacle',
  particles: 'toolbar.particles',
  sound: 'toolbar.sound',
};

export default function Toolbar({ onAddObject, onOpenAI }: ToolbarProps) {
  const t = useTranslator();
  return (
    <div className="p-3">
      <h2 className="mb-2 ps-1 text-sm font-black">{t('toolbar.addToScene')}</h2>
      <div className="grid grid-cols-2 gap-2">
        {GAME_OBJECTS.map((obj) => {
          const Icon = obj.icon;
          return (
            <button
              key={obj.type}
              onClick={() => onAddObject(obj.type)}
              title={t(TOOLBAR_DESCRIPTIONS[obj.type])}
              className="group flex min-h-[70px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-xl border border-violet-100 bg-white p-1.5 text-center text-xs font-extrabold hover:border-violet-300 hover:bg-violet-50">
              <span className="grid size-8 place-items-center rounded-xl text-white transition-transform motion-safe:group-hover:scale-110" style={{ background: obj.accent }}>
                <Icon size={18} />
              </span>
              <span className="max-w-full break-words">{t(TOOLBAR_LABELS[obj.type])}</span>
            </button>
          );
        })}
      </div>

      {onOpenAI && (
        <div className="mt-3">
          <button
            onClick={onOpenAI} title={t('toolbar.askAIHint')}
            className="w-full inline-flex items-center justify-center gap-2 text-sm font-semibold text-white rounded-xl py-3 shadow-sm transition hover:opacity-95"
            style={{
              background: `linear-gradient(115deg, #6635cf, #8050ef)`,
            }}
          >
            <Sparkles className="w-4 h-4" />
            {t('toolbar.askAI')}
          </button>
        </div>
      )}
    </div>
  );
}
