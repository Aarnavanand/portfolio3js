'use client';

import { SpaceCanvas } from '@/components/three/SpaceCanvas';
import { ScrollChoreography } from '@/components/ScrollChoreography';
import { ChapterTimeline } from '@/components/ChapterTimeline';

export default function SpaceLayer() {
  return (
    <>
      <SpaceCanvas />
      <ScrollChoreography />
      <ChapterTimeline />
    </>
  );
}
