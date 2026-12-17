'use client';

import { Line } from '@react-three/drei';

/** A screen-width line per stroke on platforms where WebGL caps native lines at 1px. */
export function PenTrail({
  strokes,
  color,
  size,
}: {
  strokes: number[][][];
  color: string;
  size: number;
}) {
  if (!strokes || strokes.length === 0) return null;
  return (
    <>
      {strokes.map((stroke, i) => {
        // A line needs at least two points.
        if (!stroke || stroke.length < 2) return null;
        return (
          <Line key={i} points={stroke as [number, number, number][]}
            color={color} lineWidth={size} />
        );
      })}
    </>
  );
}
