'use client';

import { useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import ShapePreview from './ShapePreview';
import { SelectorModal, SelectorTile, SelectorSection } from './SelectorModal';
import { PALETTE } from '../common/design';
import { useTranslator } from '../common/LocaleProvider';

interface ObstacleSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (obstacle: any) => void;
}

export const BASIC_OBSTACLES = [
  { id: 'block', name: 'Block', color: '#EF4444', size: 60, description: 'Solid impassable cube' },
  { id: 'pillar', name: 'Pillar', color: '#6B7280', size: 70, description: 'Tall stone pillar' },
  { id: 'boulder', name: 'Boulder', color: '#9CA3AF', size: 55, description: 'Rolling boulder' },
  { id: 'pyramid', name: 'Pyramid', color: '#D97706', size: 60, description: 'Sharp pyramid' },
];

export const HAZARD_OBSTACLES = [
  { id: 'road-cone', name: 'Road Cone', color: '#FF631F', size: 65, description: 'Striped traffic cone' },
  { id: 'cloud', name: 'Cloud', color: '#D1EAFF', size: 85, description: 'Puffy cloud' },
  { id: 'cone-spike', name: 'Spike', color: '#374151', size: 60, description: 'Pointy spike' },
  { id: 'ring-spike', name: 'Ring Trap', color: '#F59E0B', size: 50, description: 'Hazard ring' },
  { id: 'capsule-bumper', name: 'Bumper', color: '#10B981', size: 60, description: 'Bouncy bumper' },
];

export default function ObstacleSelector({
  isOpen,
  onClose,
  onSelect,
}: ObstacleSelectorProps) {
  const t = useTranslator();
  const [tab, setTab] = useState<'basics' | 'hazards'>('basics');
  const current = tab === 'basics' ? BASIC_OBSTACLES : HAZARD_OBSTACLES;

  return (
    <SelectorModal
      isOpen={isOpen}
      onClose={onClose}
      title={t('editor.obstaclePicker.title')}
      eyebrow={t('editor.obstaclePicker.eyebrow')}
      icon={<ShieldAlert className="w-5 h-5" />}
      accent={PALETTE.lists}
      tabs={[
        { id: 'basics', label: t('editor.obstaclePicker.tab.solid') },
        { id: 'hazards', label: t('editor.obstaclePicker.tab.hazards') },
      ]}
      activeTab={tab}
      onTabChange={(id) => setTab(id as typeof tab)}
    >
      <SelectorSection
        title={tab === 'basics' ? t('editor.obstaclePicker.solid.title') : t('editor.obstaclePicker.hazards.title')}
        description={
          tab === 'basics'
            ? t('editor.obstaclePicker.solid.description')
            : t('editor.obstaclePicker.hazards.description')
        }
        accent={PALETTE.lists}
      >
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {current.map((item) => (
            <SelectorTile
              key={item.id}
              title={item.name}
              description={item.description}
              onClick={() => {
                onSelect({
                  id: item.id,
                  name: item.name,
                  color: item.color,
                  shape: 'model',
                  model_url: `/models/props/${item.id}.glb`,
                  size: item.size,
                  description: item.description,
                });
                onClose();
              }}
            >
              <ShapePreview shape="model" color={item.color} modelUrl={`/models/props/${item.id}.glb`}
                modelBounds={{ min: { x: -0.5, y: 0, z: -0.5 }, max: { x: 0.5, y: 1, z: 0.5 } }} />
            </SelectorTile>
          ))}
        </div>
      </SelectorSection>
    </SelectorModal>
  );
}
