/**
 * Creates the content models this site needs in DatoCMS.
 *
 *   npm run cms:models              Preview: shows what would be created
 *   npm run cms:models -- --apply   Creates the missing models and fields
 *
 * It only adds. Existing models and fields are never changed or deleted, so it
 * is safe to run again, including after a run that stopped partway.
 */
import { ApiError, buildClient } from '@datocms/cma-client-node';
import type { ApiTypes, Client } from '@datocms/cma-client-node';

type Field = ApiTypes.FieldCreateSchema;
type ModelDefinition = {
  model: ApiTypes.ItemTypeCreateSchema;
  /** Receives lookups for ids that only exist once earlier items are created. */
  fields: (ids: Ids) => Field[];
};
type Ids = {
  model: (apiKey: string) => string;
  field: (apiKey: string) => string;
};

// --- Field helpers ----------------------------------------------------------

const heading = (label: string, api_key: string): Field => ({
  label,
  api_key,
  field_type: 'string',
  validators: { required: {} },
  appearance: { editor: 'single_line', parameters: { heading: true }, addons: [] },
});

const line = (label: string, api_key: string, hint?: string): Field => ({
  label,
  api_key,
  hint,
  field_type: 'string',
  validators: { required: {} },
  appearance: { editor: 'single_line', parameters: {}, addons: [] },
});

const paragraph = (
  label: string,
  api_key: string,
  { required = true, hint }: { required?: boolean; hint?: string } = {},
): Field => ({
  label,
  api_key,
  hint,
  field_type: 'text',
  validators: required ? { required: {} } : {},
  appearance: { editor: 'textarea', parameters: {}, addons: [] },
});

/** Longer text with paragraphs, bold, italics, lists and links. */
const richBody = (label: string, api_key: string): Field => ({
  label,
  api_key,
  field_type: 'structured_text',
  validators: {
    required: {},
    structured_text_blocks: { item_types: [] },
    structured_text_links: { item_types: [] },
  },
  appearance: {
    editor: 'structured_text',
    parameters: { nodes: ['link', 'list'], marks: ['strong', 'emphasis'] },
    addons: [],
  },
});

const image = (label: string, api_key: string, hint?: string): Field => ({
  label,
  api_key,
  hint,
  field_type: 'file',
  validators: { extension: { predefined_list: 'image' } },
  appearance: { editor: 'file', parameters: {}, addons: [] },
});

const seo = (): Field => ({
  label: 'SEO',
  api_key: 'seo',
  hint: 'Title and description shown in search results and link previews.',
  field_type: 'seo',
  validators: {},
  appearance: {
    editor: 'seo',
    parameters: { fields: ['title', 'description', 'image'] },
    addons: [],
  },
});

const singlePage = (name: string, api_key: string): ApiTypes.ItemTypeCreateSchema => ({
  name,
  api_key,
  singleton: true,
  draft_mode_active: true,
});

// --- Models, in creation order ----------------------------------------------

export const definitions: ModelDefinition[] = [
  {
    model: { name: 'Differentiator', api_key: 'differentiator', modular_block: true },
    fields: () => [heading('Title', 'title'), paragraph('Text', 'text')],
  },
  {
    model: {
      name: 'Service',
      api_key: 'service',
      sortable: true,
      draft_mode_active: true,
      hint: 'Each service gets its own page. Drag to change the order.',
    },
    fields: (ids) => [
      heading('Title', 'title'),
      {
        label: 'Slug',
        api_key: 'slug',
        hint: 'The last part of the page address.',
        field_type: 'slug',
        validators: {
          required: {},
          unique: {},
          slug_format: { predefined_pattern: 'webpage_slug' },
          slug_title_field: { title_field_id: ids.field('title') },
        },
        appearance: { editor: 'slug', parameters: { url_prefix: '/services/' }, addons: [] },
      },
      paragraph('Short summary', 'summary', {
        hint: 'One or two sentences, shown on service cards.',
      }),
      richBody('Introduction', 'intro'),
      paragraph('Services included', 'services_included', { hint: 'One item per line.' }),
      paragraph('Ideal outcome', 'ideal_outcome', { required: false }),
      seo(),
    ],
  },
  {
    model: singlePage('Home', 'home'),
    fields: (ids) => [
      heading('Hero heading', 'hero_heading'),
      paragraph('Hero text', 'hero_text'),
      line('Expertise heading', 'expertise_heading'),
      richBody('Expertise text', 'expertise_text'),
      {
        label: 'Featured services',
        api_key: 'featured_services',
        field_type: 'links',
        validators: { items_item_type: { item_types: [ids.model('service')] } },
        appearance: { editor: 'links_select', parameters: {}, addons: [] },
      },
      seo(),
    ],
  },
  {
    model: singlePage('Services overview', 'services_overview'),
    fields: () => [heading('Heading', 'heading'), paragraph('Introduction', 'intro'), seo()],
  },
  {
    model: singlePage('About', 'about'),
    fields: (ids) => [
      heading('Page heading', 'heading'),
      line('Who we are heading', 'who_we_are_heading'),
      richBody('Who we are text', 'who_we_are_text'),
      line('Our approach heading', 'approach_heading'),
      richBody('Our approach text', 'approach_text'),
      line('Differentiators heading', 'differentiators_heading'),
      {
        label: 'Differentiators',
        api_key: 'differentiators',
        field_type: 'rich_text',
        validators: { rich_text_blocks: { item_types: [ids.model('differentiator')] } },
        appearance: {
          editor: 'rich_text',
          parameters: { start_collapsed: true },
          addons: [],
        },
      },
      seo(),
    ],
  },
  {
    model: singlePage('Site settings', 'site_configuration'),
    fields: () => [
      line('Company name', 'company_name'),
      image('Logo', 'logo', 'For light backgrounds.'),
      image('White logo', 'logo_white', 'For dark backgrounds.'),
      {
        ...line('Contact email', 'contact_email'),
        validators: { required: {}, format: { predefined_pattern: 'email' } },
      } as Field,
      line('Main button label', 'cta_label', 'For example: Schedule a Free Discovery Call'),
      line(
        'Main button link',
        'cta_link',
        'A web address starting with https://, or mailto: followed by an email address.',
      ),
      paragraph('Footer text', 'footer_text', { required: false }),
    ],
  },
];

// --- Sync -------------------------------------------------------------------

/** Adds whatever is missing. With no client, lists everything as new. */
export async function syncModels(client: Client | null, apply: boolean) {
  const existing = client ? await client.itemTypes.list() : [];
  const modelIds = new Map(existing.map((model) => [model.api_key, model.id]));
  let missing = 0;

  for (const { model, fields } of definitions) {
    const found = existing.find(({ api_key }) => api_key === model.api_key);

    for (const setting of ['singleton', 'modular_block'] as const) {
      if (found && found[setting] !== (model[setting] ?? false)) {
        throw new Error(
          `"${model.api_key}" already exists but is a different kind of model. Rename or remove it in DatoCMS first.`,
        );
      }
    }

    console.log(`${found ? '  exists' : '+ create'}  ${model.name} (${model.api_key})`);
    if (!found) {
      missing++;
      const created = client && apply ? await client.itemTypes.create(model) : null;
      modelIds.set(model.api_key, created?.id ?? 'preview');
    }

    const modelId = modelIds.get(model.api_key)!;
    const current = client && modelId !== 'preview' ? await client.fields.list(modelId) : [];
    const fieldIds = new Map(current.map((field) => [field.api_key, field.id]));
    const ids: Ids = {
      model: (key) => modelIds.get(key) ?? 'preview',
      field: (key) => fieldIds.get(key) ?? 'preview',
    };

    for (const [index, { api_key: apiKey }] of fields(ids).entries()) {
      // Read again each time, so a field can refer to one created just before it.
      const field = fields(ids)[index];
      const match = current.find(({ api_key }) => api_key === apiKey);

      if (match) {
        if (match.field_type !== field.field_type) {
          throw new Error(
            `"${model.api_key}.${apiKey}" already exists with type ${match.field_type}, expected ${field.field_type}.`,
          );
        }
        continue;
      }

      missing++;
      console.log(`    + ${field.label} (${field.field_type})`);
      if (client && apply) {
        const created = await client.fields.create(modelId, field);
        fieldIds.set(apiKey, created.id);
      }
    }
  }

  return missing;
}

async function main() {
  const apply = process.argv.includes('--apply');
  const apiToken = process.env.DATOCMS_CMA_TOKEN;

  if (!apiToken && apply) {
    throw new Error('DATOCMS_CMA_TOKEN is missing or empty in .env');
  }
  if (!apiToken) {
    console.log('No DATOCMS_CMA_TOKEN in .env, so this preview assumes an empty project.\n');
  }

  const missing = await syncModels(apiToken ? buildClient({ apiToken }) : null, apply);

  if (missing === 0) console.log('\nNothing to do: everything already exists.');
  else if (apply) console.log(`\nCreated ${missing} models and fields.`);
  else console.log(`\nPreview only: ${missing} models and fields to create. Add "-- --apply" to create them.`);
}

if (import.meta.main) {
  main().catch((error) => {
    console.error(error instanceof ApiError ? `DatoCMS refused a request: ${error.message}` : error.message);
    process.exit(1);
  });
}
