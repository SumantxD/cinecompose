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
