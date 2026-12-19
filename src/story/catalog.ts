import kaaliEpisode from './episode-001.ink'
import rollCall from './roll-call.ink'
import houseEpisode from './house-in-rain.ink'
import extraPeriod from './extra-period.ink'

// Each series owns its Ink and presentation; environments, cameras and playback stay shared.
const requested = new URLSearchParams(location.search).get('episode')
export const EPISODE = requested === 'roll-call'
  ? { id: 'roll-call', story: rollCall, start: 'roll_01', title: 'ROLL CALL', subtitle: 'After the Last Bell', gateLabel: 'Ten parts · Interactive school horror', deathSound: 'tube_tick', replay: 'Return to roll call', startWithSound: true, hookStorageKey: null }
  : requested === 'extra-period'
  ? { id: 'extra-period', story: extraPeriod, start: 'ep01', title: 'EXTRA PERIOD', subtitle: 'Part 1', gateLabel: 'Interactive school horror · Headphones', deathSound: 'tube_tick', replay: 'Watch again', startWithSound: true, hookStorageKey: null, captionStyle: 'reel' as const }
  : requested === 'house-in-rain'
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
