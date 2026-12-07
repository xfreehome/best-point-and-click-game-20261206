// Keyboard + mouse input: key events become action bits, one bit per action.
// Control actions live on bits 0–6; the number keys 1–7 live on bits 7–13,
// their own range, clean of the control bits — a digit can never silently
// fire a control action (and Tab can never silently use a hotspot).

export const BIT = {
  RESTART: 1 << 0, // R
  MUTE: 1 << 1, // M
  LABELS: 1 << 2, // H
  CANCEL: 1 << 3, // Escape
  TAB_NEXT: 1 << 4, // Tab
  TAB_PREV: 1 << 5, // Shift+Tab
  ACTIVATE: 1 << 6, // Enter / Space: use the focused hotspot
  DIGIT_BASE: 7, // Digit n (1–7) -> bit 7 + (n - 1): bits 7–13
};

export const CONTROL_MASK = (1 << 7) - 1; // bits 0–6
export const DIGIT_MASK = 0x3f80; // bits 7–13

/** One key event -> its action bit(s). `code` is the KeyboardEvent.code. */
export function keyEventToBits(code, shiftKey = false) {
  switch (code) {
    case 'KeyR': return BIT.RESTART;
    case 'KeyM': return BIT.MUTE;
    case 'KeyH': return BIT.LABELS;
    case 'Escape': return BIT.CANCEL;
    case 'Tab': return shiftKey ? BIT.TAB_PREV : BIT.TAB_NEXT;
    case 'Enter':
    case 'Space': return BIT.ACTIVATE;
    default: break;
  }
  const digit = /^Digit([1-7])$/.exec(code) || /^Numpad([1-7])$/.exec(code);
  if (digit) return 1 << (BIT.DIGIT_BASE + Number(digit[1]) - 1);
  return 0;
}

/** Which hotspot (0–6) a digit bit names, or -1 when the bits hold no digit. */
export function digitBitToHotspot(bits) {
  for (let n = 0; n < 7; n++) {
    if (bits & (1 << (BIT.DIGIT_BASE + n))) return n;
  }
  return -1;
}

/** Map a pointer event's client position onto the 1280x720 game view. */
export function clientToGame(clientX, clientY, rect) {
  return {
    x: ((clientX - rect.left) / rect.width) * 1280,
    y: ((clientY - rect.top) / rect.height) * 720,
  };
}
