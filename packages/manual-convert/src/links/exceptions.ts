/** Mentions the rules get wrong, put right by hand. Each says why; one that no longer matches anything stops the build. */
export interface Exception {
  section: string;
  /** The linked words, as the reader sees them: every mention of them in that section. */
  text: string;
  action: 'suppress' | { to: string };
  reason: string;
}

export const EXCEPTIONS: Exception[] = [
  {
    section: 'operating-manual/installation-connections', text: 'FM', action: 'suppress',
    reason: '“TV/FM antennas” means broadcast FM, not the transceiver’s mode.',
  },
];
