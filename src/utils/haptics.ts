function canUseWebVibration(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

function vibratePattern(pattern: number | number[]): void {
  if (!canUseWebVibration()) return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // Ignore unsupported or blocked vibration calls (e.g. desktop browsers)
  }
}

/**
 * Subtle tactile tap for button/tile selection (word bank, match pairs, options).
 */
export function triggerLightTapHaptic(enabled: boolean): void {
  if (!enabled) return;
  vibratePattern(14);
}

/**
 * Crisp positive haptic feedback when the user answers correctly.
 */
export function triggerSuccessHaptic(enabled: boolean): void {
  if (!enabled) return;
  vibratePattern([35]);
}

/**
 * Distinct double-pulse error feedback when the user answers incorrectly.
 */
export function triggerErrorHaptic(enabled: boolean): void {
  if (!enabled) return;
  vibratePattern([70, 50, 95]);
}

/**
 * Celebratory haptic pattern when finishing a practice session or mini-quiz.
 */
export function triggerCelebrationHaptic(enabled: boolean): void {
  if (!enabled) return;
  vibratePattern([40, 60, 40, 60, 110]);
}
