import { Bot, Clapperboard, Coins, Languages, Mic, Move, Music, Palette, PenLine, Share2, type LucideIcon } from 'lucide-react';

const icons: Record<string, LucideIcon> = {
  'first-game': Move, 'collect-coins': Coins, 'talk-to-ai': Bot, 'make-music': Music,
  'draw-with-pen': PenLine, 'draw-your-own': Palette, 'record-a-sound': Mic,
  'animate-it': Clapperboard, 'speak-any-language': Languages, 'share-it': Share2,
};
const accents = ['bg-violet-100 text-violet-700', 'bg-amber-100 text-amber-700', 'bg-blue-100 text-blue-700', 'bg-teal-100 text-teal-700', 'bg-pink-100 text-pink-700'];

export function LessonIcon({ id, compact = false }: { id: string; compact?: boolean }) {
  const Icon = icons[id] ?? Move;
  const color = accents[Math.max(0, Object.keys(icons).indexOf(id)) % accents.length];
  return (
    <span aria-hidden="true" className={`inline-flex shrink-0 items-center justify-center ${color} ${compact ? 'size-9 rounded-xl' : 'size-12 rounded-2xl'}`}>
      <Icon size={compact ? 18 : 24} strokeWidth={2.5} />
    </span>
  );
}
