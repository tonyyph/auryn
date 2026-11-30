/**
 * When Home's merge intro plays. It plays on a real arrival on Home, once per hero value
 * (a new record replays it), and never because Home re-rendered.
 */
export const homeIntro = {
  /** Dev / store captures: always show the resting layout. */
  still: false,
  /** The hero input the intro last played for. */
  playedFor: null as number | null,
  /**
   * Cold launch has been routed: a saved run was resumed, or the app opened somewhere else
   * (a challenge link). Home only jumps into a saved run while this is false.
   */
  launched: false,
};
