// Confirms the DatoCMS token works. Run with: npm run cms:check
import { executeQuery } from '@datocms/cda-client';

const token = process.env.DATOCMS_CDA_TOKEN;

if (!token) {
  console.error('DATOCMS_CDA_TOKEN is missing or empty in .env');
  process.exit(1);
}

try {
  const { _site } = await executeQuery('{ _site { locales } }', { token });
  console.log(`Connected to DatoCMS. Locales: ${_site.locales.join(', ')}`);
} catch (error) {
  console.error('Could not query DatoCMS:', error.message);
  process.exit(1);
}
