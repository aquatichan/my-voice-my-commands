/**
 * Simulated demo fixture. Everything in this file is a rule-based UI fixture,
 * NOT TORGO data and NOT output from a live speech model. The UI labels it
 * "Simulated demo" at the point of use. See docs/FACT_CARD.md section 4.
 */
export type CommandId = 'lights_on' | 'lights_off' | 'music_on' | 'music_off';

export type CommandDef = {
  id: CommandId;
  label: string;
};

export const COMMANDS: readonly CommandDef[] = [
  { id: 'lights_on', label: 'Lights on' },
  { id: 'lights_off', label: 'Lights off' },
  { id: 'music_on', label: 'Music on' },
  { id: 'music_off', label: 'Music off' },
];

export const COMMAND_BY_ID: Record<CommandId, CommandDef> = Object.fromEntries(
  COMMANDS.map((c) => [c.id, c]),
) as Record<CommandId, CommandDef>;

export function commandLabel(id: CommandId): string {
  return COMMAND_BY_ID[id].label;
}

export type DemoTake = {
  id: string;
  number: number;
  commandId: CommandId;
  durationSec: number;
  suggested: boolean;
  seed: number;
};

/** Four simulated takes from one simulated speaker. One take per command. */
export const TAKES: readonly DemoTake[] = [
  { id: 'take-01', number: 1, commandId: 'lights_on', durationSec: 1.1, suggested: true, seed: 12 },
  { id: 'take-02', number: 2, commandId: 'lights_off', durationSec: 1.3, suggested: true, seed: 29 },
  { id: 'take-03', number: 3, commandId: 'music_on', durationSec: 1.2, suggested: true, seed: 47 },
  { id: 'take-04', number: 4, commandId: 'music_off', durationSec: 1.4, suggested: false, seed: 63 },
];

export const TOTAL_TAKES = TAKES.length;

export const SUGGESTED_TAKE_IDS: readonly string[] = TAKES.filter((t) => t.suggested).map(
  (t) => t.id,
);

export function takeNumberLabel(take: DemoTake): string {
  return `Take ${String(take.number).padStart(2, '0')}`;
}

export function takeForCommand(commandId: CommandId): DemoTake {
  const take = TAKES.find((t) => t.commandId === commandId);
  if (!take) throw new Error(`No demo take for command ${commandId}`);
  return take;
}

export type GenericConfidence = 'confident' | 'unsure';

export type GenericFixture = {
  transcript: string;
  confidence: GenericConfidence;
};

/**
 * Simulated outputs of a generic recognizer on the four demo takes.
 * Not real Whisper logs and not TORGO data.
 * "Music on" is already heard correctly: personalization is not needed there.
 */
export const GENERIC_FIXTURES: Record<CommandId, GenericFixture> = {
  lights_on: { transcript: 'Lights off', confidence: 'confident' },
  lights_off: { transcript: 'Light soft', confidence: 'unsure' },
  music_on: { transcript: 'Music on', confidence: 'confident' },
  music_off: { transcript: 'Move off', confidence: 'unsure' },
};

export const DEMO_DISCLOSURE =
  'Simulated demo: the takes, waveforms, and recognizer outputs are rule-based fixtures for the interface, not TORGO recordings. No speech model runs in your browser.';
