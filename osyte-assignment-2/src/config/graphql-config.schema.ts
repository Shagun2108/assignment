import { z } from 'zod';

export const graphqlConfigSchema = z.object({
  fieldVisibility: z.record(z.array(z.string())),
});

export type GraphqlConfig = z.infer<typeof graphqlConfigSchema>;

export function formatZodFieldErrors(error: z.ZodError): string {
  return error.errors
    .map((e) => `graphql.${e.path.join('.')}: ${e.message}`)
    .join('; ');
}
