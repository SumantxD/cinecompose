import { createContext } from 'react'
import type { FacePerformanceSettings } from '../characters/performance.ts'

/** Director renders share story state but never emit sound or overwrite the film world's light registry. */
export const StageModeContext = createContext({ director: false })
export const ActingContext = createContext<Readonly<Record<string, FacePerformanceSettings>>>({})
