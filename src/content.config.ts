import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/projects' }),
  schema: z.object({
    name: z.string(),
    order: z.number(),
    // Sign colour. Each one is defined in src/styles/global.css.
    sign: z.enum(['cobalt', 'orange', 'teal', 'pink']),
    icon: z.string(), // a Phosphor icon name, such as coffee
    label: z.string(), // a few words, shown on the junction sign
    headline: z.string(),
    summary: z.string(),
    status: z.string(),
    stack: z.array(z.string()),
    demo: z.enum(['gesture', 'map', 'solver']).optional(),
    repo: z.url().optional(),
    live: z.url().optional(),
    liveNote: z.string().optional(), // shown under the link
    video: z.string().optional(), // e.g. /media/jedify.mp4
    draft: z.boolean().default(false),
  }),
});

export const collections = { projects };
