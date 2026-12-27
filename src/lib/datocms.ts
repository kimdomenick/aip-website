import { executeQuery } from '@datocms/cda-client';
import { DATOCMS_CDA_TOKEN } from 'astro:env/server';

/** Runs a GraphQL query against the DatoCMS Content Delivery API. */
export async function queryDatoCMS<Result>(
  query: string,
  variables?: Record<string, unknown>,
): Promise<Result> {
  if (!DATOCMS_CDA_TOKEN) {
    throw new Error(
      'DATOCMS_CDA_TOKEN is not set. Add it to .env locally, or to the environment variables in Netlify.',
    );
  }

  return executeQuery<Result, Record<string, unknown>>(query, {
    token: DATOCMS_CDA_TOKEN,
    variables,
    // Skip records missing required fields.
    excludeInvalid: true,
  });
}
