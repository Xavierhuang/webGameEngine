'use client';

import { useState } from 'react';
import { Gift } from 'lucide-react';
import ShapePreview from './ShapePreview';
import { SelectorModal, SelectorTile, SelectorSection } from './SelectorModal';
import { PALETTE } from '../common/design';
import { useTranslator } from '../common/LocaleProvider';

interface CollectibleSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (collectible: any) => void;
}

export const BASIC_COLLECTIBLES = [
  { id: 'coin', name: 'Coin', color: '#FBBF24', size: 40, description: 'Classic gold coin' },
  { id: 'orb', name: 'Orb', color: '#60A5FA', size: 35, description: 'Glowing orb' },
  { id: 'gem', name: 'Gem', color: '#A78BFA', size: 30, description: 'Precious gem' },
  { id: 'ring', name: 'Ring', color: '#F59E0B', size: 35, description: 'Treasure ring' },
];

export const FANCY_COLLECTIBLES = [
  { id: 'treat', name: 'Pet Treat', color: '#FFBB59', size: 45, description: 'Paw-print biscuit' },
  { id: 'sparkle-ball', name: 'Sparkle Ball', color: '#FF515C', size: 45, description: 'Starry fetch ball' },
  { id: 'finish-flag', name: 'Finish Flag', color: '#19203F', size: 85, description: 'Checkered race flag' },
  { id: 'star', name: 'Star', color: '#FCD34D', size: 30, description: 'Bonus star' },
  { id: 'ruby', name: 'Ruby', color: '#EF4444', size: 32, description: 'Rare ruby' },
  { id: 'capsule', name: 'Potion', color: '#10B981', size: 35, description: 'Healing potion' },
];

export default function CollectibleSelector({
  isOpen,
  onClose,
  onSelect,
}: CollectibleSelectorProps) {
  const t = useTranslator();
  const [tab, setTab] = useState<'basics' | 'fancy'>('basics');
  const current = tab === 'basics' ? BASIC_COLLECTIBLES : FANCY_COLLECTIBLES;

  return (
    <SelectorModal
      isOpen={isOpen}
      onClose={onClose}
      title={t('editor.collectiblePicker.title')}
      eyebrow={t('editor.collectiblePicker.eyebrow')}
      icon={<Gift className="w-5 h-5" />}
      accent={PALETTE.events}
      tabs={[
        { id: 'basics', label: t('editor.collectiblePicker.tab.basics') },
        { id: 'fancy', label: t('editor.collectiblePicker.tab.fancy') },
      ]}
      activeTab={tab}
      onTabChange={(id) => setTab(id as typeof tab)}
    >
      <SelectorSection
        title={tab === 'basics' ? t('editor.collectiblePicker.basics.title') : t('editor.collectiblePicker.fancy.title')}
        description={t('editor.collectiblePicker.description')}
        accent={PALETTE.events}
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
                modelBounds={{ min: { x: -0.5, y: -0.5, z: -0.5 }, max: { x: 0.5, y: 0.5, z: 0.5 } }} />
            </SelectorTile>
          ))}
        </div>
      </SelectorSection>
    </SelectorModal>
  );
}
