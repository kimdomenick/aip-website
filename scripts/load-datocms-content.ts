/**
 * Loads the initial site content into DatoCMS as unpublished drafts.
 *
 *   npm run cms:content              Preview: shows what would be added
 *   npm run cms:content -- --apply   Adds the missing records
 *
 * Records that already exist are skipped, so editors' changes are never
 * overwritten. Run `npm run cms:models -- --apply` first.
 */
import { fileURLToPath } from 'node:url';
import { ApiError, buildBlockRecord, buildClient } from '@datocms/cma-client-node';

const apply = process.argv.includes('--apply');

/** Converts plain paragraphs to a DatoCMS structured text value. */
const richText = (...paragraphs: string[]) => ({
  schema: 'dast' as const,
  document: {
    type: 'root' as const,
    children: paragraphs.map((value) => ({
      type: 'paragraph' as const,
      children: [{ type: 'span' as const, value }],
    })),
  },
});

const lines = (...items: string[]) => items.join('\n');

// Listed in display order.
const services = [
  {
    title: 'Opportunity Assessment & Solicitation Review',
    slug: 'opportunity-assessment',
    summary:
      'Understand whether a solicitation fits your experience, capabilities, and competitive position before you invest in a proposal.',
    intro: richText(
      'Not every opportunity is worth pursuing.',
      'Before investing significant proposal resources, contractors need to understand whether a solicitation aligns with their experience, capabilities, and competitive position.',
    ),
    services_included: lines(
      'Solicitation analysis',
      'Evaluation factor review',
      'Bid/no-bid assessments',
      'Proposal compliance reviews',
      'Development of questions for government Q&A periods',
      'Past performance alignment assessments',
      'Identification of proposal risks and weaknesses',
      'Teaming strategy considerations',
      'Independent acquisition-focused reviews',
    ),
    ideal_outcome:
      'Helping contractors make informed pursuit decisions and avoid investing resources in opportunities that may not align with their strengths.',
  },
  {
    title: 'Federal Contract Execution & Administration Support',
    slug: 'contract-administration',
    summary:
      'Bring structure to contract administration, modifications, invoicing, documentation, and compliance after award.',
    intro: richText(
      'Award is only the beginning.',
      'Many organizations discover that contract administration, modifications, invoicing, documentation management, and compliance activities require more structure than anticipated.',
    ),
    services_included: lines(
      'Contract administration process reviews',
      'Modification support',
      'Deliverable tracking',
      'Invoice and billing workflow reviews',
      'Compliance support',
      'Documentation and file management practices',
      'Performance issue resolution support',
      'Internal contract management procedures',
    ),
    ideal_outcome:
      'Helping contractors establish repeatable processes that support successful contract execution.',
  },
  {
    title: 'Acquisition Operations Improvement',
    slug: 'acquisition-operations',
    summary:
      'Improve the workflows, procedures, and controls behind your federal contracts as your portfolio grows.',
    intro: richText(
      'As federal portfolios grow, acquisition support processes often become difficult to manage and scale.',
      'We help contractors improve the operational side of federal contracting.',
    ),
    services_included: lines(
      'Contracting workflow assessments',
      'SOP development',
      'Intake and task management processes',
      'Workload coordination approaches',
      'Collaboration frameworks',
      'Documentation controls',
      'Internal governance processes',
      'Audit readiness support',
    ),
    ideal_outcome:
      'Helping organizations build contracting operations that are efficient, scalable, and sustainable.',
  },
  {
    title: 'Pricing & Financial Compliance Support',
    slug: 'pricing-financial-compliance',
    summary:
      'Reduce pricing-related risk and strengthen financial oversight across modifications, invoicing, and cost tracking.',
    intro: richText('Pricing complexity often increases significantly after contract award.'),
    services_included: lines(
      'Pricing structure reviews',
      'Contract modification pricing analysis',
      'Invoice process reviews',
      'Cost tracking approaches',
      'Financial workflow improvements',
      'Contract pricing risk assessments',
    ),
    ideal_outcome:
      'Helping contractors reduce pricing-related risk and improve financial oversight.',
  },
  {
    title: 'IT & Telecommunications Contract Support',
    slug: 'it-telecommunications',
    summary:
      'Get contract support informed by extensive experience with enterprise IT and telecommunications acquisitions.',
    intro: richText(
      'We bring extensive experience supporting enterprise IT and telecommunications acquisitions.',
    ),
    services_included: lines(
      'Telecommunications contract administration',
      'IT services contract support',
      'Technology modernization contract guidance',
      'Multi-vendor coordination considerations',
      'Performance management approaches',
      'Enterprise contract administration practices',
    ),
    ideal_outcome: null,
  },
];

const differentiators = [
  {
    title: 'Acquisition Perspective',
    text: 'Guidance informed by years of experience developing, evaluating, awarding, and administering federal acquisitions.',
  },
  {
    title: 'Operations-Focused',
    text: 'Emphasis on execution, administration, compliance, and operational effectiveness rather than transactional proposal support alone.',
  },
  {
    title: 'Realistic Opportunity Evaluation',
    text: 'Objective assessments that help clients determine whether opportunities align with their qualifications and business goals.',
  },
  {
    title: 'IT & Telecommunications Expertise',
    text: 'Deep experience supporting complex technology and telecommunications acquisition environments.',
  },
  {
    title: 'Scalable Network',
    text: 'Access to a broader network of experienced former federal acquisition and program professionals when specialized expertise is required.',
  },
];

async function main() {
  const apiToken = process.env.DATOCMS_CMA_TOKEN;
  if (!apiToken) throw new Error('DATOCMS_CMA_TOKEN is missing or empty in .env');

  const client = buildClient({ apiToken });
  const models = new Map((await client.itemTypes.list()).map((model) => [model.api_key, model.id]));
  let missing = 0;

  const modelRef = (apiKey: string) => {
    const id = models.get(apiKey);
    if (!id) {
      throw new Error(`The "${apiKey}" model does not exist. Run: npm run cms:models -- --apply`);
    }
    return { type: 'item_type' as const, id };
  };

  /** Drafts are included, so unpublished records also count as existing. */
  const findAll = (apiKey: string) =>
    client.items.list({
      filter: { type: modelRef(apiKey).id },
      version: 'current',
      page: { limit: 100 },
    });

  const report = (exists: boolean, name: string) => {
    console.log(`${exists ? '  exists' : '+ add   '}  ${name}`);
    if (!exists) missing++;
  };

  const addSinglePage = async (
    apiKey: string,
    name: string,
    getContent: () => Promise<Record<string, unknown>> | Record<string, unknown>,
  ) => {
    const exists = (await findAll(apiKey)).length > 0;
    report(exists, name);
    if (exists || !apply) return;
    await client.items.create({ item_type: modelRef(apiKey), ...(await getContent()) });
  };

  const uploadLogo = async (file: string) => {
    const upload = await client.uploads.createFromLocalFile({
      localPath: fileURLToPath(new URL(`../src/assets/${file}`, import.meta.url)),
      filename: `acquisition-insight-partners-${file}`,
      skipCreationIfAlreadyExists: true,
    });
    return { upload_id: upload.id, alt: 'Acquisition Insight Partners, LLC' };
  };

  // Services come first because the home page links to them.
  const existingServices = await findAll('service');
  const serviceIds: string[] = [];
  for (const [index, service] of services.entries()) {
    const found = existingServices.find(({ slug }) => slug === service.slug);
    report(Boolean(found), `Service: ${service.title}`);
    if (found) serviceIds.push(found.id);
    else if (apply) {
      const created = await client.items.create({
        item_type: modelRef('service'),
        ...service,
        position: index + 1,
      });
      serviceIds.push(created.id);
    }
  }

  await addSinglePage('home', 'Home', () => ({
    hero_heading: 'Helping Government Contractors Perform and Compete More Effectively',
    hero_text:
      'Acquisition Insight Partners helps federal contractors improve contract execution, strengthen acquisition operations, evaluate pursuit opportunities, and navigate complex federal contracting requirements with confidence.',
    expertise_heading: 'Practical Federal Acquisition Expertise',
    expertise_text: richText(
      'Our consulting services are grounded in more than 20 years of federal contracting experience, including leadership of enterprise acquisition operations, contract administration, procurement modernization initiatives, workforce development, and complex IT and telecommunications contracting activities.',
      'We help contractors make informed decisions before proposal submission and build stronger operational practices after award.',
      'We do not promise contract awards.',
      'We help organizations compete more effectively, execute more successfully, and reduce operational risk.',
    ),
    featured_services: serviceIds,
  }));

  await addSinglePage('services_overview', 'Services overview', () => ({
    heading: 'Core Services',
    intro:
      'We support federal contractors before and after award, from evaluating opportunities to administering contracts and improving day-to-day acquisition operations.',
  }));

  await addSinglePage('about', 'About', () => ({
    heading: 'About Us',
    who_we_are_heading: 'Who We Are',
    who_we_are_text: richText(
      'Acquisition Insight Partners is a federal contracting consulting firm focused on helping government contractors perform and compete more effectively.',
      "Founded by a federal acquisition professional with experience supporting the U.S. Department of Health and Human Services both as a contractor and as a federal employee, the firm's experience includes enterprise acquisition operations leadership, contract administration, procurement modernization initiatives, workforce expansion efforts, and large-scale IT and telecommunications acquisitions.",
      'The firm was established to provide practical, experience-based consulting that helps contractors navigate the realities of federal contracting before and after award.',
    ),
    approach_heading: 'Our Approach',
    approach_text: richText(
      'Federal contracting success requires more than proposal writing.',
      'Organizations need to understand solicitation requirements, evaluate opportunities strategically, establish effective contract administration practices, and develop operational processes that support successful execution.',
      'Our role is to help clients strengthen those capabilities through practical guidance informed by years of federal acquisition experience.',
      'We do not guarantee awards.',
      'We help clients make better decisions, improve operational effectiveness, and reduce contract performance risk.',
    ),
    differentiators_heading: 'What Makes Acquisition Insight Partners Different',
    differentiators: differentiators.map((item) =>
      buildBlockRecord({ item_type: modelRef('differentiator'), ...item }),
    ),
  }));

  await addSinglePage('site_configuration', 'Site settings', async () => ({
    company_name: 'Acquisition Insight Partners, LLC',
    logo: await uploadLogo('logo.png'),
    logo_white: await uploadLogo('logo-white.png'),
    contact_email: 'contact@acquisitioninsightpartners.com',
    cta_label: 'Schedule a Free Discovery Call',
    cta_link: 'mailto:contact@acquisitioninsightpartners.com',
  }));

  if (missing === 0) console.log('\nNothing to do: all content is already in DatoCMS.');
  else if (apply) console.log(`\nAdded ${missing} records as drafts. Review and publish them in DatoCMS.`);
  else console.log(`\nPreview only: ${missing} records to add. Add "-- --apply" to add them.`);
}

main().catch((error) => {
  console.error(error instanceof ApiError ? `DatoCMS refused a request: ${error.message}` : error.message);
  process.exit(1);
});
