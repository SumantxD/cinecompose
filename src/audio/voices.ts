import rollDurations from './roll-call-durations.json' with { type: 'json' }

export interface VoiceClip {
  id: string
  src: string
  duration: number
  volume?: number
  /** Supplied by the story timeline; the WAV registry itself does not assign casting. */
  speaker?: string
}

// Provisional House in the Rain casting also lives in public/audio/house/provenance.json.
export const VOICES: Record<string, VoiceClip> = {
  ...Object.fromEntries(Object.entries(rollDurations).map(([id, duration]) => [id, { id, duration, src: `/audio/roll-call/${id}.mp3`, volume: .92 }])),
  "ep01_01": {
    "id": "ep01_01",
    "src": "/audio/extra-period/ep01_01.wav",
    "duration": 2.41,
    "volume": 0.95
  },
  "ep01_02": {
    "id": "ep01_02",
    "src": "/audio/extra-period/ep01_02.wav",
    "duration": 3.32,
    "volume": 0.95
  },
  "ep01_03": {
    "id": "ep01_03",
    "src": "/audio/extra-period/ep01_03.wav",
    "duration": 3.03,
    "volume": 0.95
  },
  "ep01_04": {
    "id": "ep01_04",
    "src": "/audio/extra-period/ep01_04.wav",
    "duration": 4.21,
    "volume": 0.95
  },
  "ep01_05": {
    "id": "ep01_05",
    "src": "/audio/extra-period/ep01_05.wav",
    "duration": 2.39,
    "volume": 0.95
  },
  "ep01_06": {
    "id": "ep01_06",
    "src": "/audio/extra-period/ep01_06.wav",
    "duration": 3.02,
    "volume": 0.95
  },
  "ep01_07": {
    "id": "ep01_07",
    "src": "/audio/extra-period/ep01_07.wav",
    "duration": 3.94,
    "volume": 0.95
  },
  "ep01_08": {
    "id": "ep01_08",
    "src": "/audio/extra-period/ep01_08.wav",
    "duration": 6.84,
    "volume": 0.95
  },
  "ep01_09": {
    "id": "ep01_09",
    "src": "/audio/extra-period/ep01_09.wav",
    "duration": 1.52,
    "volume": 0.95
  },
  "ep01_10": {
    "id": "ep01_10",
    "src": "/audio/extra-period/ep01_10.wav",
    "duration": 2.09,
    "volume": 0.95
  },
  "ep01_11": {
    "id": "ep01_11",
    "src": "/audio/extra-period/ep01_11.wav",
    "duration": 2.66,
    "volume": 0.95
  },
  "ep01_12": {
    "id": "ep01_12",
    "src": "/audio/extra-period/ep01_12.wav",
    "duration": 4.86,
    "volume": 0.95
  },
  "ep01_13": {
    "id": "ep01_13",
    "src": "/audio/extra-period/ep01_13.wav",
    "duration": 2.08,
    "volume": 0.95
  },
  "ep01_14": {
    "id": "ep01_14",
    "src": "/audio/extra-period/ep01_14.wav",
    "duration": 3.3,
    "volume": 0.95
  },
  "ep01_15": {
    "id": "ep01_15",
    "src": "/audio/extra-period/ep01_15.wav",
    "duration": 2.94,
    "volume": 0.95
  },
  "ep01_16": {
    "id": "ep01_16",
    "src": "/audio/extra-period/ep01_16.wav",
    "duration": 2.94,
    "volume": 0.95
  },
  "ep01_17": {
    "id": "ep01_17",
    "src": "/audio/extra-period/ep01_17.wav",
    "duration": 3.14,
    "volume": 0.95
  },
  "ep01_18": {
    "id": "ep01_18",
    "src": "/audio/extra-period/ep01_18.wav",
    "duration": 3.42,
    "volume": 0.95
  },
  "ep01_19": {
    "id": "ep01_19",
    "src": "/audio/extra-period/ep01_19.wav",
    "duration": 3.97,
    "volume": 0.95
  },
  "ep01_20": {
    "id": "ep01_20",
    "src": "/audio/extra-period/ep01_20.wav",
    "duration": 1.51,
    "volume": 0.95
  },
  "ep01_21": {
    "id": "ep01_21",
    "src": "/audio/extra-period/ep01_21.wav",
    "duration": 1.11,
    "volume": 0.95
  },
  "ep01_22": {
    "id": "ep01_22",
    "src": "/audio/extra-period/ep01_22.wav",
    "duration": 1.2,
    "volume": 0.95
  },
  "ep01_23": {
    "id": "ep01_23",
    "src": "/audio/extra-period/ep01_23.wav",
    "duration": 3.5,
    "volume": 0.95
  },
  "ep01_24": {
    "id": "ep01_24",
    "src": "/audio/extra-period/ep01_24.wav",
    "duration": 2.58,
    "volume": 0.95
  },
  "ep01_25": {
    "id": "ep01_25",
    "src": "/audio/extra-period/ep01_25.wav",
    "duration": 5.35,
    "volume": 0.95
  },
  "ep01_26": {
    "id": "ep01_26",
    "src": "/audio/extra-period/ep01_26.wav",
    "duration": 1.47,
    "volume": 0.95
  },
  "ep04_01": {
    "id": "ep04_01",
    "src": "/audio/extra-period/ep04_01.wav",
    "duration": 5.96,
    "volume": 0.95
  },
  "ep04_02": {
    "id": "ep04_02",
    "src": "/audio/extra-period/ep04_02.wav",
    "duration": 3.33,
    "volume": 0.95
  },
  "ep04_03": {
    "id": "ep04_03",
    "src": "/audio/extra-period/ep04_03.wav",
    "duration": 3.92,
    "volume": 0.95
  },
  "ep04_04": {
    "id": "ep04_04",
    "src": "/audio/extra-period/ep04_04.wav",
    "duration": 2.44,
    "volume": 0.95
  },
  "ep04_05": {
    "id": "ep04_05",
    "src": "/audio/extra-period/ep04_05.wav",
    "duration": 4.5,
    "volume": 0.95
  },
  "ep04_06": {
    "id": "ep04_06",
    "src": "/audio/extra-period/ep04_06.wav",
    "duration": 3.32,
    "volume": 0.95
  },
  "ep04_07": {
    "id": "ep04_07",
    "src": "/audio/extra-period/ep04_07.wav",
    "duration": 1.94,
    "volume": 0.95
  },
  "ep04_08": {
    "id": "ep04_08",
    "src": "/audio/extra-period/ep04_08.wav",
    "duration": 0.51,
    "volume": 0.95
  },
  "ep04_09": {
    "id": "ep04_09",
    "src": "/audio/extra-period/ep04_09.wav",
    "duration": 0.86,
    "volume": 0.95
  },
  "ep04_10": {
    "id": "ep04_10",
    "src": "/audio/extra-period/ep04_10.wav",
    "duration": 5.09,
    "volume": 0.95
  },
  "ep04_11": {
    "id": "ep04_11",
    "src": "/audio/extra-period/ep04_11.wav",
    "duration": 2.25,
    "volume": 0.95
  },
  "ep04_12": {
    "id": "ep04_12",
    "src": "/audio/extra-period/ep04_12.wav",
    "duration": 4.49,
    "volume": 0.95
  },
  "ep04_13": {
    "id": "ep04_13",
    "src": "/audio/extra-period/ep04_13.wav",
    "duration": 4.34,
    "volume": 0.95
  },
  "ep04_14": {
    "id": "ep04_14",
    "src": "/audio/extra-period/ep04_14.wav",
    "duration": 3.8,
    "volume": 0.95
  },
  "ep04_15": {
    "id": "ep04_15",
    "src": "/audio/extra-period/ep04_15.wav",
    "duration": 3.52,
    "volume": 0.95
  },
  "ep04_16": {
    "id": "ep04_16",
    "src": "/audio/extra-period/ep04_16.wav",
    "duration": 4.37,
    "volume": 0.95
  },
  "ep04_17": {
    "id": "ep04_17",
    "src": "/audio/extra-period/ep04_17.wav",
    "duration": 3.92,
    "volume": 0.95
  },
  "ep04_18": {
    "id": "ep04_18",
    "src": "/audio/extra-period/ep04_18.wav",
    "duration": 2.66,
    "volume": 0.95
  },
  "ep04_19": {
    "id": "ep04_19",
    "src": "/audio/extra-period/ep04_19.wav",
    "duration": 1.94,
    "volume": 0.95
  },
  "ep04_20": {
    "id": "ep04_20",
    "src": "/audio/extra-period/ep04_20.wav",
    "duration": 2.85,
    "volume": 0.95
  },
  "ep04_21": {
    "id": "ep04_21",
    "src": "/audio/extra-period/ep04_21.wav",
    "duration": 1.74,
    "volume": 0.95
  },
  "ep04_22": {
    "id": "ep04_22",
    "src": "/audio/extra-period/ep04_22.wav",
    "duration": 4.35,
    "volume": 0.95
  },
  "ep04_23": {
    "id": "ep04_23",
    "src": "/audio/extra-period/ep04_23.wav",
    "duration": 3.14,
    "volume": 0.95
  },
  "ep04_24": {
    "id": "ep04_24",
    "src": "/audio/extra-period/ep04_24.wav",
    "duration": 4.17,
    "volume": 0.95
  },
  "ep04_25": {
    "id": "ep04_25",
    "src": "/audio/extra-period/ep04_25.wav",
    "duration": 2.03,
    "volume": 0.95
  },
  "ep04_26": {
    "id": "ep04_26",
    "src": "/audio/extra-period/ep04_26.wav",
    "duration": 4.25,
    "volume": 0.95
  },
  "ep04_27": {
    "id": "ep04_27",
    "src": "/audio/extra-period/ep04_27.wav",
    "duration": 1.46,
    "volume": 0.95
  },
  "ep07_01": {
    "id": "ep07_01",
    "src": "/audio/extra-period/ep07_01.wav",
    "duration": 5.07,
    "volume": 0.95
  },
  "ep07_02": {
    "id": "ep07_02",
    "src": "/audio/extra-period/ep07_02.wav",
    "duration": 3.61,
    "volume": 0.95
  },
  "ep07_03": {
    "id": "ep07_03",
    "src": "/audio/extra-period/ep07_03.wav",
    "duration": 3.62,
    "volume": 0.95
  },
  "ep07_04": {
    "id": "ep07_04",
    "src": "/audio/extra-period/ep07_04.wav",
    "duration": 3.03,
    "volume": 0.95
  },
  "ep07_05": {
    "id": "ep07_05",
    "src": "/audio/extra-period/ep07_05.wav",
    "duration": 2.74,
    "volume": 0.95
  },
  "ep07_06": {
    "id": "ep07_06",
    "src": "/audio/extra-period/ep07_06.wav",
    "duration": 3.33,
    "volume": 0.95
  },
  "ep07_07": {
    "id": "ep07_07",
    "src": "/audio/extra-period/ep07_07.wav",
    "duration": 0.84,
    "volume": 0.95
  },
  "ep07_08": {
    "id": "ep07_08",
    "src": "/audio/extra-period/ep07_08.wav",
    "duration": 2.19,
    "volume": 0.95
  },
  "ep07_09": {
    "id": "ep07_09",
    "src": "/audio/extra-period/ep07_09.wav",
    "duration": 0.87,
    "volume": 0.95
  },
  "ep07_10": {
    "id": "ep07_10",
    "src": "/audio/extra-period/ep07_10.wav",
    "duration": 4.21,
    "volume": 0.95
  },
  "ep07_11": {
    "id": "ep07_11",
    "src": "/audio/extra-period/ep07_11.wav",
    "duration": 0.94,
    "volume": 0.95
  },
  "ep07_12": {
    "id": "ep07_12",
    "src": "/audio/extra-period/ep07_12.wav",
    "duration": 3.19,
    "volume": 0.95
  },
  "ep07_13": {
    "id": "ep07_13",
    "src": "/audio/extra-period/ep07_13.wav",
    "duration": 1.5,
    "volume": 0.95
  },
  "ep07_14": {
    "id": "ep07_14",
    "src": "/audio/extra-period/ep07_14.wav",
    "duration": 1.59,
    "volume": 0.95
  },
  "ep07_15": {
    "id": "ep07_15",
    "src": "/audio/extra-period/ep07_15.wav",
    "duration": 2.09,
    "volume": 0.95
  },
  "ep07_16": {
    "id": "ep07_16",
    "src": "/audio/extra-period/ep07_16.wav",
    "duration": 3.19,
    "volume": 0.95
  },
  "ep07_17": {
    "id": "ep07_17",
    "src": "/audio/extra-period/ep07_17.wav",
    "duration": 1.8,
    "volume": 0.95
  },
  "ep07_18": {
    "id": "ep07_18",
    "src": "/audio/extra-period/ep07_18.wav",
    "duration": 3.8,
    "volume": 0.95
  },
  "ep07_19": {
    "id": "ep07_19",
    "src": "/audio/extra-period/ep07_19.wav",
    "duration": 3.51,
    "volume": 0.95
  },
  "ep07_20": {
    "id": "ep07_20",
    "src": "/audio/extra-period/ep07_20.wav",
    "duration": 3.52,
    "volume": 0.95
  },
  "ep07_21": {
    "id": "ep07_21",
    "src": "/audio/extra-period/ep07_21.wav",
    "duration": 2.65,
    "volume": 0.95
  },
  "ep07_22": {
    "id": "ep07_22",
    "src": "/audio/extra-period/ep07_22.wav",
    "duration": 3.81,
    "volume": 0.95
  },
  "ep07_23": {
    "id": "ep07_23",
    "src": "/audio/extra-period/ep07_23.wav",
    "duration": 2.21,
    "volume": 0.95
  },
  "ep07_24": {
    "id": "ep07_24",
    "src": "/audio/extra-period/ep07_24.wav",
    "duration": 3.14,
    "volume": 0.95
  },
  "ep07_25": {
    "id": "ep07_25",
    "src": "/audio/extra-period/ep07_25.wav",
    "duration": 2.59,
    "volume": 0.95
  },
  "ep07_26": {
    "id": "ep07_26",
    "src": "/audio/extra-period/ep07_26.wav",
    "duration": 3.69,
    "volume": 0.95
  },
  "ep07_27": {
    "id": "ep07_27",
    "src": "/audio/extra-period/ep07_27.wav",
    "duration": 1.75,
    "volume": 0.95
  },
  "ep07_28": {
    "id": "ep07_28",
    "src": "/audio/extra-period/ep07_28.wav",
    "duration": 2.58,
    "volume": 0.95
  },
  "ep07_29": {
    "id": "ep07_29",
    "src": "/audio/extra-period/ep07_29.wav",
    "duration": 2.31,
    "volume": 0.95
  },
  "ep07_30": {
    "id": "ep07_30",
    "src": "/audio/extra-period/ep07_30.wav",
    "duration": 5.35,
    "volume": 0.95
  },
  "ep07_31": {
    "id": "ep07_31",
    "src": "/audio/extra-period/ep07_31.wav",
    "duration": 1.47,
    "volume": 0.95
  },
  "ep05_01": {
    "id": "ep05_01",
    "src": "/audio/extra-period/ep05_01.wav",
    "duration": 6.53,
    "volume": 0.95
  },
  "ep05_02": {
    "id": "ep05_02",
    "src": "/audio/extra-period/ep05_02.wav",
    "duration": 4.21,
    "volume": 0.95
  },
  "ep05_03": {
    "id": "ep05_03",
    "src": "/audio/extra-period/ep05_03.wav",
    "duration": 4.8,
    "volume": 0.95
  },
  "ep05_04": {
    "id": "ep05_04",
    "src": "/audio/extra-period/ep05_04.wav",
    "duration": 2.89,
    "volume": 0.95
  },
  "ep05_05": {
    "id": "ep05_05",
    "src": "/audio/extra-period/ep05_05.wav",
    "duration": 2.14,
    "volume": 0.95
  },
  "ep05_06": {
    "id": "ep05_06",
    "src": "/audio/extra-period/ep05_06.wav",
    "duration": 3.65,
    "volume": 0.95
  },
  "ep05_07": {
    "id": "ep05_07",
    "src": "/audio/extra-period/ep05_07.wav",
    "duration": 3.03,
    "volume": 0.95
  },
  "ep05_08": {
    "id": "ep05_08",
    "src": "/audio/extra-period/ep05_08.wav",
    "duration": 0.75,
    "volume": 0.95
  },
  "ep05_09": {
    "id": "ep05_09",
    "src": "/audio/extra-period/ep05_09.wav",
    "duration": 2.44,
    "volume": 0.95
  },
  "ep05_10": {
    "id": "ep05_10",
    "src": "/audio/extra-period/ep05_10.wav",
    "duration": 0.86,
    "volume": 0.95
  },
  "ep05_11": {
    "id": "ep05_11",
    "src": "/audio/extra-period/ep05_11.wav",
    "duration": 4.81,
    "volume": 0.95
  },
  "ep05_12": {
    "id": "ep05_12",
    "src": "/audio/extra-period/ep05_12.wav",
    "duration": 1.85,
    "volume": 0.95
  },
  "ep05_13": {
    "id": "ep05_13",
    "src": "/audio/extra-period/ep05_13.wav",
    "duration": 2.55,
    "volume": 0.95
  },
  "ep05_14": {
    "id": "ep05_14",
    "src": "/audio/extra-period/ep05_14.wav",
    "duration": 4.07,
    "volume": 0.95
  },
  "ep05_15": {
    "id": "ep05_15",
    "src": "/audio/extra-period/ep05_15.wav",
    "duration": 3.79,
    "volume": 0.95
  },
  "ep05_16": {
    "id": "ep05_16",
    "src": "/audio/extra-period/ep05_16.wav",
    "duration": 1.02,
    "volume": 0.95
  },
  "ep05_17": {
    "id": "ep05_17",
    "src": "/audio/extra-period/ep05_17.wav",
    "duration": 2.66,
    "volume": 0.95
  },
  "ep05_18": {
    "id": "ep05_18",
    "src": "/audio/extra-period/ep05_18.wav",
    "duration": 2.83,
    "volume": 0.95
  },
  "ep05_19": {
    "id": "ep05_19",
    "src": "/audio/extra-period/ep05_19.wav",
    "duration": 2.98,
    "volume": 0.95
  },
  "ep05_20": {
    "id": "ep05_20",
    "src": "/audio/extra-period/ep05_20.wav",
    "duration": 1.23,
    "volume": 0.95
  },
  "ep05_21": {
    "id": "ep05_21",
    "src": "/audio/extra-period/ep05_21.wav",
    "duration": 0.55,
    "volume": 0.95
  },
  "ep05_22": {
    "id": "ep05_22",
    "src": "/audio/extra-period/ep05_22.wav",
    "duration": 2.36,
    "volume": 0.95
  },
  "ep05_23": {
    "id": "ep05_23",
    "src": "/audio/extra-period/ep05_23.wav",
    "duration": 2.66,
    "volume": 0.95
  },
  "ep05_24": {
    "id": "ep05_24",
    "src": "/audio/extra-period/ep05_24.wav",
    "duration": 1.66,
    "volume": 0.95
  },
  "ep05_25": {
    "id": "ep05_25",
    "src": "/audio/extra-period/ep05_25.wav",
    "duration": 0.94,
    "volume": 0.95
  },
  "ep05_26": {
    "id": "ep05_26",
    "src": "/audio/extra-period/ep05_26.wav",
    "duration": 1.23,
    "volume": 0.95
  },
  "ep05_27": {
    "id": "ep05_27",
    "src": "/audio/extra-period/ep05_27.wav",
    "duration": 2.31,
    "volume": 0.95
  },
  "ep05_28": {
    "id": "ep05_28",
    "src": "/audio/extra-period/ep05_28.wav",
    "duration": 3.69,
    "volume": 0.95
  },
  "ep05_29": {
    "id": "ep05_29",
    "src": "/audio/extra-period/ep05_29.wav",
    "duration": 3.98,
    "volume": 0.95
  },
  "ep05_30": {
    "id": "ep05_30",
    "src": "/audio/extra-period/ep05_30.wav",
    "duration": 3.77,
    "volume": 0.95
  },
  "ep05_31": {
    "id": "ep05_31",
    "src": "/audio/extra-period/ep05_31.wav",
    "duration": 0.9,
    "volume": 0.95
  },
  "ep05_32": {
    "id": "ep05_32",
    "src": "/audio/extra-period/ep05_32.wav",
    "duration": 3.68,
    "volume": 0.95
  },
  "ep05_33": {
    "id": "ep05_33",
    "src": "/audio/extra-period/ep05_33.wav",
    "duration": 3.97,
    "volume": 0.95
  },
  "ep05_34": {
    "id": "ep05_34",
    "src": "/audio/extra-period/ep05_34.wav",
    "duration": 1.46,
    "volume": 0.95
  },
  "ep06_01": {
    "id": "ep06_01",
    "src": "/audio/extra-period/ep06_01.wav",
    "duration": 5.96,
    "volume": 0.95
  },
  "ep06_02": {
    "id": "ep06_02",
    "src": "/audio/extra-period/ep06_02.wav",
    "duration": 3.32,
    "volume": 0.95
  },
  "ep06_03": {
    "id": "ep06_03",
    "src": "/audio/extra-period/ep06_03.wav",
    "duration": 4.52,
    "volume": 0.95
  },
  "ep06_04": {
    "id": "ep06_04",
    "src": "/audio/extra-period/ep06_04.wav",
    "duration": 2.74,
    "volume": 0.95
  },
  "ep06_05": {
    "id": "ep06_05",
    "src": "/audio/extra-period/ep06_05.wav",
    "duration": 1.41,
    "volume": 0.95
  },
  "ep06_06": {
    "id": "ep06_06",
    "src": "/audio/extra-period/ep06_06.wav",
    "duration": 3.05,
    "volume": 0.95
  },
  "ep06_07": {
    "id": "ep06_07",
    "src": "/audio/extra-period/ep06_07.wav",
    "duration": 0.41,
    "volume": 0.95
  },
  "ep06_08": {
    "id": "ep06_08",
    "src": "/audio/extra-period/ep06_08.wav",
    "duration": 1.54,
    "volume": 0.95
  },
  "ep06_09": {
    "id": "ep06_09",
    "src": "/audio/extra-period/ep06_09.wav",
    "duration": 0.86,
    "volume": 0.95
  },
  "ep06_10": {
    "id": "ep06_10",
    "src": "/audio/extra-period/ep06_10.wav",
    "duration": 3.91,
    "volume": 0.95
  },
  "ep06_11": {
    "id": "ep06_11",
    "src": "/audio/extra-period/ep06_11.wav",
    "duration": 2.13,
    "volume": 0.95
  },
  "ep06_12": {
    "id": "ep06_12",
    "src": "/audio/extra-period/ep06_12.wav",
    "duration": 3.52,
    "volume": 0.95
  },
  "ep06_13": {
    "id": "ep06_13",
    "src": "/audio/extra-period/ep06_13.wav",
    "duration": 2.37,
    "volume": 0.95
  },
  "ep06_14": {
    "id": "ep06_14",
    "src": "/audio/extra-period/ep06_14.wav",
    "duration": 3.23,
    "volume": 0.95
  },
  "ep06_15": {
    "id": "ep06_15",
    "src": "/audio/extra-period/ep06_15.wav",
    "duration": 3.52,
    "volume": 0.95
  },
  "ep06_16": {
    "id": "ep06_16",
    "src": "/audio/extra-period/ep06_16.wav",
    "duration": 3.8,
    "volume": 0.95
  },
  "ep06_17": {
    "id": "ep06_17",
    "src": "/audio/extra-period/ep06_17.wav",
    "duration": 2.42,
    "volume": 0.95
  },
  "ep06_18": {
    "id": "ep06_18",
    "src": "/audio/extra-period/ep06_18.wav",
    "duration": 1.92,
    "volume": 0.95
  },
  "ep06_19": {
    "id": "ep06_19",
    "src": "/audio/extra-period/ep06_19.wav",
    "duration": 4.08,
    "volume": 0.95
  },
  "ep06_20": {
    "id": "ep06_20",
    "src": "/audio/extra-period/ep06_20.wav",
    "duration": 1.11,
    "volume": 0.95
  },
  "ep06_21": {
    "id": "ep06_21",
    "src": "/audio/extra-period/ep06_21.wav",
    "duration": 3.8,
    "volume": 0.95
  },
  "ep06_22": {
    "id": "ep06_22",
    "src": "/audio/extra-period/ep06_22.wav",
    "duration": 2.03,
    "volume": 0.95
  },
  "ep06_23": {
    "id": "ep06_23",
    "src": "/audio/extra-period/ep06_23.wav",
    "duration": 3.14,
    "volume": 0.95
  },
  "ep06_24": {
    "id": "ep06_24",
    "src": "/audio/extra-period/ep06_24.wav",
    "duration": 1.58,
    "volume": 0.95
  },
  "ep06_25": {
    "id": "ep06_25",
    "src": "/audio/extra-period/ep06_25.wav",
    "duration": 1.75,
    "volume": 0.95
  },
  "ep06_26": {
    "id": "ep06_26",
    "src": "/audio/extra-period/ep06_26.wav",
    "duration": 2.58,
    "volume": 0.95
  },
  "ep06_27": {
    "id": "ep06_27",
    "src": "/audio/extra-period/ep06_27.wav",
    "duration": 0.78,
    "volume": 0.95
  },
  "ep06_28": {
    "id": "ep06_28",
    "src": "/audio/extra-period/ep06_28.wav",
    "duration": 1.48,
    "volume": 0.95
  },
  "ep06_29": {
    "id": "ep06_29",
    "src": "/audio/extra-period/ep06_29.wav",
    "duration": 5.29,
    "volume": 0.95
  },
  "ep06_30": {
    "id": "ep06_30",
    "src": "/audio/extra-period/ep06_30.wav",
    "duration": 1.46,
    "volume": 0.95
  },
  "ep10_01": {
    "id": "ep10_01",
    "src": "/audio/extra-period/ep10_01.wav",
    "duration": 5.96,
    "volume": 0.95
  },
  "ep10_02": {
    "id": "ep10_02",
    "src": "/audio/extra-period/ep10_02.wav",
    "duration": 3.03,
    "volume": 0.95
  },
  "ep10_03": {
    "id": "ep10_03",
    "src": "/audio/extra-period/ep10_03.wav",
    "duration": 4.21,
    "volume": 0.95
  },
  "ep10_04": {
    "id": "ep10_04",
    "src": "/audio/extra-period/ep10_04.wav",
    "duration": 2.75,
    "volume": 0.95
  },
  "ep10_05": {
    "id": "ep10_05",
    "src": "/audio/extra-period/ep10_05.wav",
    "duration": 3.03,
    "volume": 0.95
  },
  "ep10_06": {
    "id": "ep10_06",
    "src": "/audio/extra-period/ep10_06.wav",
    "duration": 3.32,
    "volume": 0.95
  },
  "ep10_07": {
    "id": "ep10_07",
    "src": "/audio/extra-period/ep10_07.wav",
    "duration": 0.87,
    "volume": 0.95
  },
  "ep10_08": {
    "id": "ep10_08",
    "src": "/audio/extra-period/ep10_08.wav",
    "duration": 3.62,
    "volume": 0.95
  },
  "ep10_09": {
    "id": "ep10_09",
    "src": "/audio/extra-period/ep10_09.wav",
    "duration": 3.02,
    "volume": 0.95
  },
  "ep10_10": {
    "id": "ep10_10",
    "src": "/audio/extra-period/ep10_10.wav",
    "duration": 0.97,
    "volume": 0.95
  },
  "ep10_11": {
    "id": "ep10_11",
    "src": "/audio/extra-period/ep10_11.wav",
    "duration": 4.38,
    "volume": 0.95
  },
  "ep10_12": {
    "id": "ep10_12",
    "src": "/audio/extra-period/ep10_12.wav",
    "duration": 2.08,
    "volume": 0.95
  },
  "ep10_13": {
    "id": "ep10_13",
    "src": "/audio/extra-period/ep10_13.wav",
    "duration": 3.23,
    "volume": 0.95
  },
  "ep10_14": {
    "id": "ep10_14",
    "src": "/audio/extra-period/ep10_14.wav",
    "duration": 4.08,
    "volume": 0.95
  },
  "ep10_15": {
    "id": "ep10_15",
    "src": "/audio/extra-period/ep10_15.wav",
    "duration": 4.51,
    "volume": 0.95
  },
  "ep10_16": {
    "id": "ep10_16",
    "src": "/audio/extra-period/ep10_16.wav",
    "duration": 2.38,
    "volume": 0.95
  },
  "ep10_17": {
    "id": "ep10_17",
    "src": "/audio/extra-period/ep10_17.wav",
    "duration": 3.24,
    "volume": 0.95
  },
  "ep10_18": {
    "id": "ep10_18",
    "src": "/audio/extra-period/ep10_18.wav",
    "duration": 1.75,
    "volume": 0.95
  },
  "ep10_19": {
    "id": "ep10_19",
    "src": "/audio/extra-period/ep10_19.wav",
    "duration": 2.87,
    "volume": 0.95
  },
  "ep10_20": {
    "id": "ep10_20",
    "src": "/audio/extra-period/ep10_20.wav",
    "duration": 1.2,
    "volume": 0.95
  },
  "ep10_21": {
    "id": "ep10_21",
    "src": "/audio/extra-period/ep10_21.wav",
    "duration": 3.94,
    "volume": 0.95
  },
  "ep10_22": {
    "id": "ep10_22",
    "src": "/audio/extra-period/ep10_22.wav",
    "duration": 3.31,
    "volume": 0.95
  },
  "ep10_23": {
    "id": "ep10_23",
    "src": "/audio/extra-period/ep10_23.wav",
    "duration": 4.25,
    "volume": 0.95
  },
  "ep10_24": {
    "id": "ep10_24",
    "src": "/audio/extra-period/ep10_24.wav",
    "duration": 1.46,
    "volume": 0.95
  },
  "ep08_01": {
    "id": "ep08_01",
    "src": "/audio/extra-period/ep08_01.wav",
    "duration": 5.07,
    "volume": 0.95
  },
  "ep08_02": {
    "id": "ep08_02",
    "src": "/audio/extra-period/ep08_02.wav",
    "duration": 3.62,
    "volume": 0.95
  },
  "ep08_03": {
    "id": "ep08_03",
    "src": "/audio/extra-period/ep08_03.wav",
    "duration": 3.63,
    "volume": 0.95
  },
  "ep08_04": {
    "id": "ep08_04",
    "src": "/audio/extra-period/ep08_04.wav",
    "duration": 3.32,
    "volume": 0.95
  },
  "ep08_05": {
    "id": "ep08_05",
    "src": "/audio/extra-period/ep08_05.wav",
    "duration": 1.57,
    "volume": 0.95
  },
  "ep08_06": {
    "id": "ep08_06",
    "src": "/audio/extra-period/ep08_06.wav",
    "duration": 1.32,
    "volume": 0.95
  },
  "ep08_07": {
    "id": "ep08_07",
    "src": "/audio/extra-period/ep08_07.wav",
    "duration": 2.44,
    "volume": 0.95
  },
  "ep08_08": {
    "id": "ep08_08",
    "src": "/audio/extra-period/ep08_08.wav",
    "duration": 0.86,
    "volume": 0.95
  },
  "ep08_09": {
    "id": "ep08_09",
    "src": "/audio/extra-period/ep08_09.wav",
    "duration": 4.34,
    "volume": 0.95
  },
  "ep08_10": {
    "id": "ep08_10",
    "src": "/audio/extra-period/ep08_10.wav",
    "duration": 1.29,
    "volume": 0.95
  },
  "ep08_11": {
    "id": "ep08_11",
    "src": "/audio/extra-period/ep08_11.wav",
    "duration": 1.84,
    "volume": 0.95
  },
  "ep08_12": {
    "id": "ep08_12",
    "src": "/audio/extra-period/ep08_12.wav",
    "duration": 1.98,
    "volume": 0.95
  },
  "ep08_13": {
    "id": "ep08_13",
    "src": "/audio/extra-period/ep08_13.wav",
    "duration": 2.37,
    "volume": 0.95
  },
  "ep08_14": {
    "id": "ep08_14",
    "src": "/audio/extra-period/ep08_14.wav",
    "duration": 2.07,
    "volume": 0.95
  },
  "ep08_15": {
    "id": "ep08_15",
    "src": "/audio/extra-period/ep08_15.wav",
    "duration": 2.94,
    "volume": 0.95
  },
  "ep08_16": {
    "id": "ep08_16",
    "src": "/audio/extra-period/ep08_16.wav",
    "duration": 4.38,
    "volume": 0.95
  },
  "ep08_17": {
    "id": "ep08_17",
    "src": "/audio/extra-period/ep08_17.wav",
    "duration": 3.51,
    "volume": 0.95
  },
  "ep08_18": {
    "id": "ep08_18",
    "src": "/audio/extra-period/ep08_18.wav",
    "duration": 3.79,
    "volume": 0.95
  },
  "ep08_19": {
    "id": "ep08_19",
    "src": "/audio/extra-period/ep08_19.wav",
    "duration": 2.94,
    "volume": 0.95
  },
  "ep08_20": {
    "id": "ep08_20",
    "src": "/audio/extra-period/ep08_20.wav",
    "duration": 2.37,
    "volume": 0.95
  },
  "ep08_21": {
    "id": "ep08_21",
    "src": "/audio/extra-period/ep08_21.wav",
    "duration": 1.55,
    "volume": 0.95
  },
  "ep08_22": {
    "id": "ep08_22",
    "src": "/audio/extra-period/ep08_22.wav",
    "duration": 3.13,
    "volume": 0.95
  },
  "ep08_23": {
    "id": "ep08_23",
    "src": "/audio/extra-period/ep08_23.wav",
    "duration": 2.57,
    "volume": 0.95
  },
  "ep08_24": {
    "id": "ep08_24",
    "src": "/audio/extra-period/ep08_24.wav",
    "duration": 2.66,
    "volume": 0.95
  },
  "ep08_25": {
    "id": "ep08_25",
    "src": "/audio/extra-period/ep08_25.wav",
    "duration": 1.3,
    "volume": 0.95
  },
  "ep08_26": {
    "id": "ep08_26",
    "src": "/audio/extra-period/ep08_26.wav",
    "duration": 3.64,
    "volume": 0.95
  },
  "ep08_27": {
    "id": "ep08_27",
    "src": "/audio/extra-period/ep08_27.wav",
    "duration": 2.85,
    "volume": 0.95
  },
  "ep08_28": {
    "id": "ep08_28",
    "src": "/audio/extra-period/ep08_28.wav",
    "duration": 4.06,
    "volume": 0.95
  },
  "ep08_29": {
    "id": "ep08_29",
    "src": "/audio/extra-period/ep08_29.wav",
    "duration": 1.46,
    "volume": 0.95
  },
  "ep09_01": {
    "id": "ep09_01",
    "src": "/audio/extra-period/ep09_01.wav",
    "duration": 5.94,
    "volume": 0.95
  },
  "ep09_02": {
    "id": "ep09_02",
    "src": "/audio/extra-period/ep09_02.wav",
    "duration": 3.61,
    "volume": 0.95
  },
  "ep09_03": {
    "id": "ep09_03",
    "src": "/audio/extra-period/ep09_03.wav",
    "duration": 4.21,
    "volume": 0.95
  },
  "ep09_04": {
    "id": "ep09_04",
    "src": "/audio/extra-period/ep09_04.wav",
    "duration": 4.69,
    "volume": 0.95
  },
  "ep09_05": {
    "id": "ep09_05",
    "src": "/audio/extra-period/ep09_05.wav",
    "duration": 3.62,
    "volume": 0.95
  },
  "ep09_06": {
    "id": "ep09_06",
    "src": "/audio/extra-period/ep09_06.wav",
    "duration": 2.25,
    "volume": 0.95
  },
  "ep09_07": {
    "id": "ep09_07",
    "src": "/audio/extra-period/ep09_07.wav",
    "duration": 0.86,
    "volume": 0.95
  },
  "ep09_08": {
    "id": "ep09_08",
    "src": "/audio/extra-period/ep09_08.wav",
    "duration": 4.82,
    "volume": 0.95
  },
  "ep09_09": {
    "id": "ep09_09",
    "src": "/audio/extra-period/ep09_09.wav",
    "duration": 3.61,
    "volume": 0.95
  },
  "ep09_10": {
    "id": "ep09_10",
    "src": "/audio/extra-period/ep09_10.wav",
    "duration": 0.38,
    "volume": 0.95
  },
  "ep09_11": {
    "id": "ep09_11",
    "src": "/audio/extra-period/ep09_11.wav",
    "duration": 4.37,
    "volume": 0.95
  },
  "ep09_12": {
    "id": "ep09_12",
    "src": "/audio/extra-period/ep09_12.wav",
    "duration": 2.08,
    "volume": 0.95
  },
  "ep09_13": {
    "id": "ep09_13",
    "src": "/audio/extra-period/ep09_13.wav",
    "duration": 4.37,
    "volume": 0.95
  },
  "ep09_14": {
    "id": "ep09_14",
    "src": "/audio/extra-period/ep09_14.wav",
    "duration": 1.51,
    "volume": 0.95
  },
  "ep09_15": {
    "id": "ep09_15",
    "src": "/audio/extra-period/ep09_15.wav",
    "duration": 1.1,
    "volume": 0.95
  },
  "ep09_16": {
    "id": "ep09_16",
    "src": "/audio/extra-period/ep09_16.wav",
    "duration": 3.45,
    "volume": 0.95
  },
  "ep09_17": {
    "id": "ep09_17",
    "src": "/audio/extra-period/ep09_17.wav",
    "duration": 2.64,
    "volume": 0.95
  },
  "ep09_18": {
    "id": "ep09_18",
    "src": "/audio/extra-period/ep09_18.wav",
    "duration": 2.95,
    "volume": 0.95
  },
  "ep09_19": {
    "id": "ep09_19",
    "src": "/audio/extra-period/ep09_19.wav",
    "duration": 4.37,
    "volume": 0.95
  },
  "ep09_20": {
    "id": "ep09_20",
    "src": "/audio/extra-period/ep09_20.wav",
    "duration": 1.8,
    "volume": 0.95
  },
  "ep09_21": {
    "id": "ep09_21",
    "src": "/audio/extra-period/ep09_21.wav",
    "duration": 3.82,
    "volume": 0.95
  },
  "ep09_22": {
    "id": "ep09_22",
    "src": "/audio/extra-period/ep09_22.wav",
    "duration": 0.52,
    "volume": 0.95
  },
  "ep09_23": {
    "id": "ep09_23",
    "src": "/audio/extra-period/ep09_23.wav",
    "duration": 3.42,
    "volume": 0.95
  },
  "ep09_24": {
    "id": "ep09_24",
    "src": "/audio/extra-period/ep09_24.wav",
    "duration": 3.96,
    "volume": 0.95
  },
  "ep09_25": {
    "id": "ep09_25",
    "src": "/audio/extra-period/ep09_25.wav",
    "duration": 2.42,
    "volume": 0.95
  },
  "ep09_26": {
    "id": "ep09_26",
    "src": "/audio/extra-period/ep09_26.wav",
    "duration": 2.59,
    "volume": 0.95
  },
  "ep09_27": {
    "id": "ep09_27",
    "src": "/audio/extra-period/ep09_27.wav",
    "duration": 3.7,
    "volume": 0.95
  },
  "ep09_28": {
    "id": "ep09_28",
    "src": "/audio/extra-period/ep09_28.wav",
    "duration": 1.46,
    "volume": 0.95
  },
  "ep11_01": {
    "id": "ep11_01",
    "src": "/audio/extra-period/ep11_01.wav",
    "duration": 5.95,
    "volume": 0.95
  },
  "ep11_02": {
    "id": "ep11_02",
    "src": "/audio/extra-period/ep11_02.wav",
    "duration": 3.34,
    "volume": 0.95
  },
  "ep11_03": {
    "id": "ep11_03",
    "src": "/audio/extra-period/ep11_03.wav",
    "duration": 2.44,
    "volume": 0.95
  },
  "ep11_04": {
    "id": "ep11_04",
    "src": "/audio/extra-period/ep11_04.wav",
    "duration": 3.62,
    "volume": 0.95
  },
  "ep11_05": {
    "id": "ep11_05",
    "src": "/audio/extra-period/ep11_05.wav",
    "duration": 1.42,
    "volume": 0.95
  },
  "ep11_06": {
    "id": "ep11_06",
    "src": "/audio/extra-period/ep11_06.wav",
    "duration": 1.26,
    "volume": 0.95
  },
  "ep11_07": {
    "id": "ep11_07",
    "src": "/audio/extra-period/ep11_07.wav",
    "duration": 0.97,
    "volume": 0.95
  },
  "ep11_08": {
    "id": "ep11_08",
    "src": "/audio/extra-period/ep11_08.wav",
    "duration": 0.86,
    "volume": 0.95
  },
  "ep11_09": {
    "id": "ep11_09",
    "src": "/audio/extra-period/ep11_09.wav",
    "duration": 5.09,
    "volume": 0.95
  },
  "ep11_10": {
    "id": "ep11_10",
    "src": "/audio/extra-period/ep11_10.wav",
    "duration": 2.73,
    "volume": 0.95
  },
  "ep11_11": {
    "id": "ep11_11",
    "src": "/audio/extra-period/ep11_11.wav",
    "duration": 3.88,
    "volume": 0.95
  },
  "ep11_12": {
    "id": "ep11_12",
    "src": "/audio/extra-period/ep11_12.wav",
    "duration": 2.94,
    "volume": 0.95
  },
  "ep11_13": {
    "id": "ep11_13",
    "src": "/audio/extra-period/ep11_13.wav",
    "duration": 4.09,
    "volume": 0.95
  },
  "ep11_14": {
    "id": "ep11_14",
    "src": "/audio/extra-period/ep11_14.wav",
    "duration": 1.21,
    "volume": 0.95
  },
  "ep11_15": {
    "id": "ep11_15",
    "src": "/audio/extra-period/ep11_15.wav",
    "duration": 2.38,
    "volume": 0.95
  },
  "ep11_16": {
    "id": "ep11_16",
    "src": "/audio/extra-period/ep11_16.wav",
    "duration": 3.8,
    "volume": 0.95
  },
  "ep11_17": {
    "id": "ep11_17",
    "src": "/audio/extra-period/ep11_17.wav",
    "duration": 3.8,
    "volume": 0.95
  },
  "ep11_18": {
    "id": "ep11_18",
    "src": "/audio/extra-period/ep11_18.wav",
    "duration": 1.5,
    "volume": 0.95
  },
  "ep11_19": {
    "id": "ep11_19",
    "src": "/audio/extra-period/ep11_19.wav",
    "duration": 1.12,
    "volume": 0.95
  },
  "ep11_20": {
    "id": "ep11_20",
    "src": "/audio/extra-period/ep11_20.wav",
    "duration": 2.94,
    "volume": 0.95
  },
  "ep11_21": {
    "id": "ep11_21",
    "src": "/audio/extra-period/ep11_21.wav",
    "duration": 2.26,
    "volume": 0.95
  },
  "ep11_22": {
    "id": "ep11_22",
    "src": "/audio/extra-period/ep11_22.wav",
    "duration": 0.64,
    "volume": 0.95
  },
  "ep11_23": {
    "id": "ep11_23",
    "src": "/audio/extra-period/ep11_23.wav",
    "duration": 2.95,
    "volume": 0.95
  },
  "ep11_24": {
    "id": "ep11_24",
    "src": "/audio/extra-period/ep11_24.wav",
    "duration": 3.19,
    "volume": 0.95
  },
  "ep11_25": {
    "id": "ep11_25",
    "src": "/audio/extra-period/ep11_25.wav",
    "duration": 3.42,
    "volume": 0.95
  },
  "ep11_26": {
    "id": "ep11_26",
    "src": "/audio/extra-period/ep11_26.wav",
    "duration": 1.89,
    "volume": 0.95
  },
  "ep11_27": {
    "id": "ep11_27",
    "src": "/audio/extra-period/ep11_27.wav",
    "duration": 1.63,
    "volume": 0.95
  },
  "ep11_28": {
    "id": "ep11_28",
    "src": "/audio/extra-period/ep11_28.wav",
    "duration": 3.42,
    "volume": 0.95
  },
  "ep11_29": {
    "id": "ep11_29",
    "src": "/audio/extra-period/ep11_29.wav",
    "duration": 1.46,
    "volume": 0.95
  },
  "ep03_01": {
    "id": "ep03_01",
    "src": "/audio/extra-period/ep03_01.wav",
    "duration": 5.67,
    "volume": 0.95
  },
  "ep03_02": {
    "id": "ep03_02",
    "src": "/audio/extra-period/ep03_02.wav",
    "duration": 3.62,
    "volume": 0.95
  },
  "ep03_03": {
    "id": "ep03_03",
    "src": "/audio/extra-period/ep03_03.wav",
    "duration": 5.09,
    "volume": 0.95
  },
  "ep03_04": {
    "id": "ep03_04",
    "src": "/audio/extra-period/ep03_04.wav",
    "duration": 3.04,
    "volume": 0.95
  },
  "ep03_05": {
    "id": "ep03_05",
    "src": "/audio/extra-period/ep03_05.wav",
    "duration": 3.03,
    "volume": 0.95
  },
  "ep03_06": {
    "id": "ep03_06",
    "src": "/audio/extra-period/ep03_06.wav",
    "duration": 4.21,
    "volume": 0.95
  },
  "ep03_07": {
    "id": "ep03_07",
    "src": "/audio/extra-period/ep03_07.wav",
    "duration": 0.56,
    "volume": 0.95
  },
  "ep03_08": {
    "id": "ep03_08",
    "src": "/audio/extra-period/ep03_08.wav",
    "duration": 0.86,
    "volume": 0.95
  },
  "ep03_09": {
    "id": "ep03_09",
    "src": "/audio/extra-period/ep03_09.wav",
    "duration": 4.21,
    "volume": 0.95
  },
  "ep03_10": {
    "id": "ep03_10",
    "src": "/audio/extra-period/ep03_10.wav",
    "duration": 4.5,
    "volume": 0.95
  },
  "ep03_11": {
    "id": "ep03_11",
    "src": "/audio/extra-period/ep03_11.wav",
    "duration": 1.79,
    "volume": 0.95
  },
  "ep03_12": {
    "id": "ep03_12",
    "src": "/audio/extra-period/ep03_12.wav",
    "duration": 5.08,
    "volume": 0.95
  },
  "ep03_13": {
    "id": "ep03_13",
    "src": "/audio/extra-period/ep03_13.wav",
    "duration": 2.95,
    "volume": 0.95
  },
  "ep03_14": {
    "id": "ep03_14",
    "src": "/audio/extra-period/ep03_14.wav",
    "duration": 2.95,
    "volume": 0.95
  },
  "ep03_15": {
    "id": "ep03_15",
    "src": "/audio/extra-period/ep03_15.wav",
    "duration": 3.52,
    "volume": 0.95
  },
  "ep03_16": {
    "id": "ep03_16",
    "src": "/audio/extra-period/ep03_16.wav",
    "duration": 2.37,
    "volume": 0.95
  },
  "ep03_17": {
    "id": "ep03_17",
    "src": "/audio/extra-period/ep03_17.wav",
    "duration": 3.23,
    "volume": 0.95
  },
  "ep03_18": {
    "id": "ep03_18",
    "src": "/audio/extra-period/ep03_18.wav",
    "duration": 2.58,
    "volume": 0.95
  },
  "ep03_19": {
    "id": "ep03_19",
    "src": "/audio/extra-period/ep03_19.wav",
    "duration": 2.86,
    "volume": 0.95
  },
  "ep03_20": {
    "id": "ep03_20",
    "src": "/audio/extra-period/ep03_20.wav",
    "duration": 3.41,
    "volume": 0.95
  },
  "ep03_21": {
    "id": "ep03_21",
    "src": "/audio/extra-period/ep03_21.wav",
    "duration": 0.91,
    "volume": 0.95
  },
  "ep03_22": {
    "id": "ep03_22",
    "src": "/audio/extra-period/ep03_22.wav",
    "duration": 1.51,
    "volume": 0.95
  },
  "ep03_23": {
    "id": "ep03_23",
    "src": "/audio/extra-period/ep03_23.wav",
    "duration": 4.33,
    "volume": 0.95
  },
  "ep03_24": {
    "id": "ep03_24",
    "src": "/audio/extra-period/ep03_24.wav",
    "duration": 3.6,
    "volume": 0.95
  },
  "ep03_25": {
    "id": "ep03_25",
    "src": "/audio/extra-period/ep03_25.wav",
    "duration": 3.41,
    "volume": 0.95
  },
  "ep03_26": {
    "id": "ep03_26",
    "src": "/audio/extra-period/ep03_26.wav",
    "duration": 1.46,
    "volume": 0.95
  },
  "ep12_01": {
    "id": "ep12_01",
    "src": "/audio/extra-period/ep12_01.wav",
    "duration": 5.37,
    "volume": 0.95
  },
  "ep12_02": {
    "id": "ep12_02",
    "src": "/audio/extra-period/ep12_02.wav",
    "duration": 3.63,
    "volume": 0.95
  },
  "ep12_03": {
    "id": "ep12_03",
    "src": "/audio/extra-period/ep12_03.wav",
    "duration": 0.51,
    "volume": 0.95
  },
  "ep12_04": {
    "id": "ep12_04",
    "src": "/audio/extra-period/ep12_04.wav",
    "duration": 3.33,
    "volume": 0.95
  },
  "ep12_05": {
    "id": "ep12_05",
    "src": "/audio/extra-period/ep12_05.wav",
    "duration": 3.02,
    "volume": 0.95
  },
  "ep12_06": {
    "id": "ep12_06",
    "src": "/audio/extra-period/ep12_06.wav",
    "duration": 3.91,
    "volume": 0.95
  },
  "ep12_07": {
    "id": "ep12_07",
    "src": "/audio/extra-period/ep12_07.wav",
    "duration": 1.84,
    "volume": 0.95
  },
  "ep12_08": {
    "id": "ep12_08",
    "src": "/audio/extra-period/ep12_08.wav",
    "duration": 0.86,
    "volume": 0.95
  },
  "ep12_09": {
    "id": "ep12_09",
    "src": "/audio/extra-period/ep12_09.wav",
    "duration": 5.09,
    "volume": 0.95
  },
  "ep12_10": {
    "id": "ep12_10",
    "src": "/audio/extra-period/ep12_10.wav",
    "duration": 2.73,
    "volume": 0.95
  },
  "ep12_11": {
    "id": "ep12_11",
    "src": "/audio/extra-period/ep12_11.wav",
    "duration": 2.4,
    "volume": 0.95
  },
  "ep12_12": {
    "id": "ep12_12",
    "src": "/audio/extra-period/ep12_12.wav",
    "duration": 2.74,
    "volume": 0.95
  },
  "ep12_13": {
    "id": "ep12_13",
    "src": "/audio/extra-period/ep12_13.wav",
    "duration": 3.02,
    "volume": 0.95
  },
  "ep12_14": {
    "id": "ep12_14",
    "src": "/audio/extra-period/ep12_14.wav",
    "duration": 3.76,
    "volume": 0.95
  },
  "ep12_15": {
    "id": "ep12_15",
    "src": "/audio/extra-period/ep12_15.wav",
    "duration": 1.06,
    "volume": 0.95
  },
  "ep12_16": {
    "id": "ep12_16",
    "src": "/audio/extra-period/ep12_16.wav",
    "duration": 0.95,
    "volume": 0.95
  },
  "ep12_17": {
    "id": "ep12_17",
    "src": "/audio/extra-period/ep12_17.wav",
    "duration": 0.59,
    "volume": 0.95
  },
  "ep12_18": {
    "id": "ep12_18",
    "src": "/audio/extra-period/ep12_18.wav",
    "duration": 3.22,
    "volume": 0.95
  },
  "ep12_19": {
    "id": "ep12_19",
    "src": "/audio/extra-period/ep12_19.wav",
    "duration": 2.94,
    "volume": 0.95
  },
  "ep12_20": {
    "id": "ep12_20",
    "src": "/audio/extra-period/ep12_20.wav",
    "duration": 3.11,
    "volume": 0.95
  },
  "ep12_21": {
    "id": "ep12_21",
    "src": "/audio/extra-period/ep12_21.wav",
    "duration": 2.65,
    "volume": 0.95
  },
  "ep12_22": {
    "id": "ep12_22",
    "src": "/audio/extra-period/ep12_22.wav",
    "duration": 3.23,
    "volume": 0.95
  },
  "ep12_23": {
    "id": "ep12_23",
    "src": "/audio/extra-period/ep12_23.wav",
    "duration": 1.13,
    "volume": 0.95
  },
  "ep12_24": {
    "id": "ep12_24",
    "src": "/audio/extra-period/ep12_24.wav",
    "duration": 2.38,
    "volume": 0.95
  },
  "ep12_25": {
    "id": "ep12_25",
    "src": "/audio/extra-period/ep12_25.wav",
    "duration": 3.8,
    "volume": 0.95
  },
  "ep12_26": {
    "id": "ep12_26",
    "src": "/audio/extra-period/ep12_26.wav",
    "duration": 3.52,
    "volume": 0.95
  },
  "ep12_27": {
    "id": "ep12_27",
    "src": "/audio/extra-period/ep12_27.wav",
    "duration": 1.02,
    "volume": 0.95
  },
  "ep12_28": {
    "id": "ep12_28",
    "src": "/audio/extra-period/ep12_28.wav",
    "duration": 1.23,
    "volume": 0.95
  },
  "ep12_29": {
    "id": "ep12_29",
    "src": "/audio/extra-period/ep12_29.wav",
    "duration": 3.5,
    "volume": 0.95
  },
  "ep12_30": {
    "id": "ep12_30",
    "src": "/audio/extra-period/ep12_30.wav",
    "duration": 2.95,
    "volume": 0.95
  },
  "ep12_31": {
    "id": "ep12_31",
    "src": "/audio/extra-period/ep12_31.wav",
    "duration": 2.47,
    "volume": 0.95
  },
  "ep12_32": {
    "id": "ep12_32",
    "src": "/audio/extra-period/ep12_32.wav",
    "duration": 4.25,
    "volume": 0.95
  },
  "ep12_33": {
    "id": "ep12_33",
    "src": "/audio/extra-period/ep12_33.wav",
    "duration": 4.36,
    "volume": 0.95
  },
  "ep12_34": {
    "id": "ep12_34",
    "src": "/audio/extra-period/ep12_34.wav",
    "duration": 1.89,
    "volume": 0.95
  },
  "ep12_35": {
    "id": "ep12_35",
    "src": "/audio/extra-period/ep12_35.wav",
    "duration": 2.86,
    "volume": 0.95
  },
  "ep12_36": {
    "id": "ep12_36",
    "src": "/audio/extra-period/ep12_36.wav",
    "duration": 2.86,
    "volume": 0.95
  },
  "ep12_37": {
    "id": "ep12_37",
    "src": "/audio/extra-period/ep12_37.wav",
    "duration": 2.86,
    "volume": 0.95
  },
  "ep12_38": {
    "id": "ep12_38",
    "src": "/audio/extra-period/ep12_38.wav",
    "duration": 2.87,
    "volume": 0.95
  },
  "ep02_01": {
    "id": "ep02_01",
    "src": "/audio/extra-period/ep02_01.wav",
    "duration": 6.55,
    "volume": 0.95
  },
  "ep02_02": {
    "id": "ep02_02",
    "src": "/audio/extra-period/ep02_02.wav",
    "duration": 3.63,
    "volume": 0.95
  },
  "ep02_03": {
    "id": "ep02_03",
    "src": "/audio/extra-period/ep02_03.wav",
    "duration": 4.37,
    "volume": 0.95
  },
  "ep02_04": {
    "id": "ep02_04",
    "src": "/audio/extra-period/ep02_04.wav",
    "duration": 2.53,
    "volume": 0.95
  },
  "ep02_05": {
    "id": "ep02_05",
    "src": "/audio/extra-period/ep02_05.wav",
    "duration": 3.03,
    "volume": 0.95
  },
  "ep02_06": {
    "id": "ep02_06",
    "src": "/audio/extra-period/ep02_06.wav",
    "duration": 2.73,
    "volume": 0.95
  },
  "ep02_07": {
    "id": "ep02_07",
    "src": "/audio/extra-period/ep02_07.wav",
    "duration": 2.4,
    "volume": 0.95
  },
  "ep02_08": {
    "id": "ep02_08",
    "src": "/audio/extra-period/ep02_08.wav",
    "duration": 0.98,
    "volume": 0.95
  },
  "ep02_09": {
    "id": "ep02_09",
    "src": "/audio/extra-period/ep02_09.wav",
    "duration": 0.86,
    "volume": 0.95
  },
  "ep02_10": {
    "id": "ep02_10",
    "src": "/audio/extra-period/ep02_10.wav",
    "duration": 3.91,
    "volume": 0.95
  },
  "ep02_11": {
    "id": "ep02_11",
    "src": "/audio/extra-period/ep02_11.wav",
    "duration": 3.33,
    "volume": 0.95
  },
  "ep02_12": {
    "id": "ep02_12",
    "src": "/audio/extra-period/ep02_12.wav",
    "duration": 3.22,
    "volume": 0.95
  },
  "ep02_13": {
    "id": "ep02_13",
    "src": "/audio/extra-period/ep02_13.wav",
    "duration": 3.81,
    "volume": 0.95
  },
  "ep02_14": {
    "id": "ep02_14",
    "src": "/audio/extra-period/ep02_14.wav",
    "duration": 1.44,
    "volume": 0.95
  },
  "ep02_15": {
    "id": "ep02_15",
    "src": "/audio/extra-period/ep02_15.wav",
    "duration": 1.19,
    "volume": 0.95
  },
  "ep02_16": {
    "id": "ep02_16",
    "src": "/audio/extra-period/ep02_16.wav",
    "duration": 1.22,
    "volume": 0.95
  },
  "ep02_17": {
    "id": "ep02_17",
    "src": "/audio/extra-period/ep02_17.wav",
    "duration": 0.81,
    "volume": 0.95
  },
  "ep02_18": {
    "id": "ep02_18",
    "src": "/audio/extra-period/ep02_18.wav",
    "duration": 4.35,
    "volume": 0.95
  },
  "ep02_19": {
    "id": "ep02_19",
    "src": "/audio/extra-period/ep02_19.wav",
    "duration": 3.8,
    "volume": 0.95
  },
  "ep02_20": {
    "id": "ep02_20",
    "src": "/audio/extra-period/ep02_20.wav",
    "duration": 4.23,
    "volume": 0.95
  },
  "ep02_21": {
    "id": "ep02_21",
    "src": "/audio/extra-period/ep02_21.wav",
    "duration": 3.51,
    "volume": 0.95
  },
  "ep02_22": {
    "id": "ep02_22",
    "src": "/audio/extra-period/ep02_22.wav",
    "duration": 1.74,
    "volume": 0.95
  },
  "ep02_23": {
    "id": "ep02_23",
    "src": "/audio/extra-period/ep02_23.wav",
    "duration": 3.68,
    "volume": 0.95
  },
  "ep02_24": {
    "id": "ep02_24",
    "src": "/audio/extra-period/ep02_24.wav",
    "duration": 2.87,
    "volume": 0.95
  },
  "ep02_25": {
    "id": "ep02_25",
    "src": "/audio/extra-period/ep02_25.wav",
    "duration": 4.63,
    "volume": 0.95
  },
  "ep02_26": {
    "id": "ep02_26",
    "src": "/audio/extra-period/ep02_26.wav",
    "duration": 2.3,
    "volume": 0.95
  },
  "ep02_27": {
    "id": "ep02_27",
    "src": "/audio/extra-period/ep02_27.wav",
    "duration": 5.99,
    "volume": 0.95
  },
  "ep02_28": {
    "id": "ep02_28",
    "src": "/audio/extra-period/ep02_28.wav",
    "duration": 1.47,
    "volume": 0.95
  },
  "part1_opening_hi": {
    "id": "part1_opening_hi",
    "src": "/audio/vo/part1_opening_hi.wav",
    "duration": 3.8613333333333335,
    "volume": 0.75
  },
  "house_001": {
    "id": "house_001",
    "src": "/audio/house/voices/house_001.wav",
    "duration": 3.38925,
    "volume": 0.8
  },
  "house_002": {
    "id": "house_002",
    "src": "/audio/house/voices/house_002.wav",
    "duration": 1.933292,
    "volume": 0.8
  },
  "house_003": {
    "id": "house_003",
    "src": "/audio/house/voices/house_003.wav",
    "duration": 3.26325,
    "volume": 0.8
  },
  "house_004": {
    "id": "house_004",
    "src": "/audio/house/voices/house_004.wav",
    "duration": 2.23,
    "volume": 0.8
  },
  "house_005": {
    "id": "house_005",
    "src": "/audio/house/voices/house_005.wav",
    "duration": 5.014333,
    "volume": 0.8
  },
  "house_006": {
    "id": "house_006",
    "src": "/audio/house/voices/house_006.wav",
    "duration": 6.880958,
    "volume": 0.8
  },
  "house_007": {
    "id": "house_007",
    "src": "/audio/house/voices/house_007.wav",
    "duration": 2.40375,
    "volume": 0.86
  },
  "house_008": {
    "id": "house_008",
    "src": "/audio/house/voices/house_008.wav",
    "duration": 2.660625,
    "volume": 0.8
  },
  "house_009": {
    "id": "house_009",
    "src": "/audio/house/voices/house_009.wav",
    "duration": 5.41625,
    "volume": 0.8
  },
  "house_010": {
    "id": "house_010",
    "src": "/audio/house/voices/house_010.wav",
    "duration": 3.487708,
    "volume": 0.86
  },
  "house_011": {
    "id": "house_011",
    "src": "/audio/house/voices/house_011.wav",
    "duration": 3.409125,
    "volume": 0.8
  },
  "house_012": {
    "id": "house_012",
    "src": "/audio/house/voices/house_012.wav",
    "duration": 1.863542,
    "volume": 0.8
  },
  "house_013": {
    "id": "house_013",
    "src": "/audio/house/voices/house_013.wav",
    "duration": 4.682792,
    "volume": 0.8
  },
  "house_014": {
    "id": "house_014",
    "src": "/audio/house/voices/house_014.wav",
    "duration": 3.239167,
    "volume": 0.8
  },
  "house_015": {
    "id": "house_015",
    "src": "/audio/house/voices/house_015.wav",
    "duration": 3.540292,
    "volume": 0.8
  },
  "house_016": {
    "id": "house_016",
    "src": "/audio/house/voices/house_016.wav",
    "duration": 5.312,
    "volume": 0.8
  },
  "house_017": {
    "id": "house_017",
    "src": "/audio/house/voices/house_017.wav",
    "duration": 3.849542,
    "volume": 0.86
  },
  "house_018": {
    "id": "house_018",
    "src": "/audio/house/voices/house_018.wav",
    "duration": 4.37975,
    "volume": 0.8
  },
  "house_019": {
    "id": "house_019",
    "src": "/audio/house/voices/house_019.wav",
    "duration": 4.281875,
    "volume": 0.8
  },
  "house_020": {
    "id": "house_020",
    "src": "/audio/house/voices/house_020.wav",
    "duration": 1.823375,
    "volume": 0.86
  },
  "house_021": {
    "id": "house_021",
    "src": "/audio/house/voices/house_021.wav",
    "duration": 4.191583,
    "volume": 0.8
  },
  "house_023": {
    "id": "house_023",
    "src": "/audio/house/voices/house_023.wav",
    "duration": 2.339958,
    "volume": 0.8
  },
  "house_025": {
    "id": "house_025",
    "src": "/audio/house/voices/house_025.wav",
    "duration": 4.011417,
    "volume": 0.8
  },
  "house_026": {
    "id": "house_026",
    "src": "/audio/house/voices/house_026.wav",
    "duration": 1.787042,
    "volume": 0.8
  },
  "house_027": {
    "id": "house_027",
    "src": "/audio/house/voices/house_027.wav",
    "duration": 4.206458,
    "volume": 0.8
  },
  "house_028": {
    "id": "house_028",
    "src": "/audio/house/voices/house_028.wav",
    "duration": 6.102833,
    "volume": 0.8
  },
  "house_030": {
    "id": "house_030",
    "src": "/audio/house/voices/house_030.wav",
    "duration": 9.574208,
    "volume": 0.8
  },
  "house_031": {
    "id": "house_031",
    "src": "/audio/house/voices/house_031.wav",
    "duration": 3.465333,
    "volume": 0.8
  },
  "house_022": {
    "id": "house_022",
    "src": "/audio/house/voices/house_022.wav",
    "duration": 1.978667,
    "volume": 0.86
  },
  "house_024": {
    "id": "house_024",
    "src": "/audio/house/voices/house_024.wav",
    "duration": 1.898667,
    "volume": 0.86
  },
  "house_029": {
    "id": "house_029",
    "src": "/audio/house/voices/house_029.wav",
    "duration": 0.777875,
    "volume": 0.86
  },
  "house_032": {
    "id": "house_032",
    "src": "/audio/house/voices/house_032.wav",
    "duration": 1.43475,
    "volume": 0.86
  },
  "house_033": {
    "id": "house_033",
    "src": "/audio/house/voices/house_033.wav",
    "duration": 1.12,
    "volume": 0.86
  }
}
