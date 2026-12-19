import { useState } from 'react'
import { ChoreographyStudio } from './ChoreographyStudio.tsx'
import { CharacterChoreographyStudio } from './CharacterChoreographyStudio.tsx'
import './choreography.css'

export function ChoreographyWorkspace({ onStatus, onExport }: { onStatus: (text: string) => void; onExport: () => void }) {
  const [mode, setMode] = useState<'effects' | 'characters'>('characters')
  return <div className="choreography-workspace">
    <div className="workspace-tabs" role="tablist" aria-label="Choreography tools">
      <button role="tab" aria-selected={mode === 'characters'} onClick={() => setMode('characters')}>Character choreography</button>
      <button role="tab" aria-selected={mode === 'effects'} onClick={() => setMode('effects')}>Camera & effect presets</button>
    </div>
    <div hidden={mode !== 'characters'} className="workspace-page"><CharacterChoreographyStudio active={mode === 'characters'} /></div>
    <div hidden={mode !== 'effects'} className="workspace-page"><ChoreographyStudio onStatus={onStatus} onExport={onExport} /></div>
  </div>
}
