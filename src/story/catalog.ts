import kaaliEpisode from './episode-001.ink'
import houseEpisode from './house-in-rain.ink'

// Each series owns its Ink and presentation; environments, cameras and playback stay shared.
export const EPISODE = new URLSearchParams(location.search).get('episode') === 'house-in-rain'
  ? {
      id: 'house-in-rain', story: houseEpisode, start: 'arrival',
      title: 'THE HOUSE THAT CHOOSES', subtitle: 'Episode 1 · The House in the Rain',
      gateLabel: 'Episode 1 · Interactive horror. Headphones recommended.',
      deathSound: 'capture_hit', replay: 'Replay episode', startWithSound: true, hookStorageKey: 'cine-compose:house-in-rain:episode-2-hook',
    }
  : {
      id: 'kaali-raat-episode-1', story: kaaliEpisode, start: undefined as string | undefined,
      title: 'KAALI RAAT', subtitle: 'The Road That Remembers',
      gateLabel: 'Headphones. Lights off.', deathSound: 'anklets', replay: 'Watch again', startWithSound: false, hookStorageKey: null,
    }
