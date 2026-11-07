import React from 'react';
import { ClassProject } from '../types';

interface CampusMapViewProps {
  projects?: ClassProject[];
  onSelectProject?: (projectId: string) => void;
}

export const CampusMapView: React.FC<CampusMapViewProps> = () => {
  return (
    <div className="h-[calc(100dvh-var(--app-header-height)-6rem)] w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs sm:h-[calc(100dvh-var(--app-header-height)-8rem)]">
      <iframe
        src="/map/index.html"
        title="校内マップ"
        className="h-full w-full border-0"
        allow="fullscreen"
      />
    </div>
  );
};
