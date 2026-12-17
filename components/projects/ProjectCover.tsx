import Image from 'next/image';

// Covers are illustrations. The project keeps its own thumbnail when available.
const COVERS = new Map([
  ['platformer', 'platformer'], ['puzzle', 'obby'], ['adventure', 'story'],
  ['racing', 'racing'], ['arcade', 'pet'], ['obby', 'obby'], ['story', 'story'], ['pet', 'pet'],
]);

export function ProjectCover({ genre, thumbnail }: { genre?: string | null; thumbnail?: string | null }) {
  const cover = COVERS.get(genre?.toLowerCase() ?? '');
  const source = thumbnail || (cover ? `/backdrops/worlds/${cover}.webp` : '/worlds/fox.webp');
  return (
    <Image
      unoptimized src={source} alt="" fill
      className={`bg-violet-100 transition-transform duration-300 motion-safe:group-hover:scale-105 ${thumbnail || cover ? 'object-cover' : 'object-contain p-2'}`}
    />
  );
}
