import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({ pattern: '*.{md,mdx}', base: './src/content/projects' }),
  schema: z.object({
    name: z.string(),
    order: z.number(),
    // Sign colour. Each one is defined in src/styles/global.css.
    sign: z.enum(['cobalt', 'orange', 'teal', 'pink']),
    icon: z.string(), // a Phosphor icon name, such as coffee
    headline: z.string(), // the everyday problem, as a question
    teaser: z.string(), // one short sentence for the first screen
    summary: z.string(), // for the project's own page
    status: z.string(),
    stack: z.array(z.string()),
    glance: z.string(), // the home page: what it does and the method, in about 20 words
    demo: z.enum(['gesture', 'map', 'solver', 'reader']).optional(),
    repo: z.url().optional(),
    live: z.url().optional(),
    liveNote: z.string().optional(), // shown under the link
    video: z.string().optional(), // e.g. /media/jedify.mp4
    draft: z.boolean().default(false),
  }),
});

export const collections = { projects };
