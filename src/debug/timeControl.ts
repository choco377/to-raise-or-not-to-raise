/**
 * DEVELOPMENT ONLY (admin panel): pause and change the speed of everything that moves.
 * The clock itself is the game clock (src/utils/gameClock.ts), which the published
 * game also uses to pause while the tab is hidden; the panel only adds its pause
 * button and speed control on top.
 */
export { getSpeed, isPaused, onTimeChange, setPaused, setSpeed } from '../utils/gameClock';
