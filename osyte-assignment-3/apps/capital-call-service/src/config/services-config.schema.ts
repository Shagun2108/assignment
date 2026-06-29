import { z } from 'zod';

export const serviceConfigEntrySchema = z.object({
  host: z.string(),
  port: z.number().int().positive(),
  timeout: z.number().int().positive(),
  retries: z.number().int().nonnegative(),
});

export const servicesConfigSchema = z.object({
  services: z.record(serviceConfigEntrySchema),
});

export type ServicesConfig = z.infer<typeof servicesConfigSchema>;
