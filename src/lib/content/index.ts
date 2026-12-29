import type { Lang } from '#lib/routes.ts';
import { en } from './en.ts';
import { pt } from './pt.ts';
import type { Content } from './types.ts';

export type * from './types.ts';
export const content: Record<Lang, Content> = { pt, en };
