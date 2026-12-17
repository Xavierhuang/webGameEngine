import { listActiveWorldTemplates } from '@/lib/worlds/templates';
import StarterWorlds from './StarterWorlds';

// Keep the scenes, scripts and mission definitions on the server until preview.
export default function FeaturedWorldTemplates({ expanded = false }: { expanded?: boolean }) {
  const worlds = listActiveWorldTemplates().map(({ id, version, title, genre, cardArt, description, missions }) => ({
    id, version, title, genre, cardArt,
    details: expanded ? { description, missionCount: missions.length } : undefined,
  }));
  if (!worlds.length) return null;
  return <StarterWorlds worlds={worlds} expanded={expanded} />;
}
