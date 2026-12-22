export type ItemId = 1 | 2 | 3 | 4 | 5 | 6;
export type ChallengeId = ItemId;

export type FixedMap = Record<ItemId, boolean>;

export type AppScreen = 'language' | 'setup' | 'call' | 'video' | 'stage';

export type FluffMood = 'confused' | 'happy' | 'talking' | 'party';

export type TtsMode = 'fluff' | 'slow' | 'word';

export type SillyTreeItemId = 'bananas' | 'socks' | 'boot' | 'apples';
export type TreeColorId = 'red' | 'blue' | 'gold' | 'green' | 'pink' | 'purple';

export type DetectiveCardId =
  | 'cat-hat'
  | 'teddy-mittens'
  | 'duck-tree'
  | 'penguin-fish'
  | 'dog-carrot'
  | 'tree-star'
  | 'rabbit-socks'
  | 'snowman-scarf';

export type GuideStepId = 'ear' | 'foot' | 'tummy' | 'knee';

export type PenguinActionId = 'jump' | 'clap' | 'run' | 'swim' | 'spin' | 'freeze';

export type ToyId =
  | 'teddy'
  | 'robot'
  | 'ball'
  | 'car'
  | 'doll'
  | 'train'
  | 'present'
  | 'kite';

export type ScavengerMissionId = 'white' | 'toy' | 'blue' | 'small';

export type BulbColor = 'red' | 'blue' | 'yellow' | 'green' | 'purple';

export type ParticipantCount = 1 | 2 | 3 | 4;

export interface ClassroomRoster {
  count: ParticipantCount;
  names: string[]; // always length === count
}

export const ITEM_IDS: readonly ItemId[] = [1, 2, 3, 4, 5, 6] as const;

export const DEFAULT_STUDENTS: readonly string[] = ['Alex', 'Mia', 'Leo', 'Sofia'];

export const STUDENTS_STORAGE_KEY = 'fluff_magic_snow_globe_students_v1';
