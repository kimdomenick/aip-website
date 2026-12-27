import type { Document } from 'datocms-structured-text-utils';
import { queryDatoCMS } from './datocms';

export interface Seo {
  title: string | null;
  description: string | null;
  image: { url: string } | null;
}

export interface RichText {
  value: Document;
}

interface Logo {
  url: string;
  width: number;
  height: number;
  alt: string | null;
}

export interface SiteSettings {
  companyName: string;
  logo: Logo | null;
  logoWhite: Logo | null;
  contactEmail: string;
  ctaLabel: string;
  ctaLink: string;
  footerText: string | null;
}

export interface ServiceSummary {
  title: string;
  slug: string;
  summary: string;
}

export interface Service extends ServiceSummary {
  intro: RichText;
  servicesIncluded: string;
  idealOutcome: string | null;
  seo: Seo | null;
}

export interface Home {
  heroHeading: string;
  heroText: string;
  expertiseHeading: string;
  expertiseText: RichText;
  featuredServices: ServiceSummary[];
  seo: Seo | null;
}

export interface ServicesOverview {
  heading: string;
  intro: string;
  seo: Seo | null;
}

export interface About {
  heading: string;
  whoWeAreHeading: string;
  whoWeAreText: RichText;
  approachHeading: string;
  approachText: RichText;
  differentiatorsHeading: string;
  differentiators: { title: string; text: string }[];
  seo: Seo | null;
}

const SEO = 'seo { title description image { url } }';
const SUMMARY = 'title slug summary';

/** Stops the build with a clear message when a single page is not published. */
async function getSingle<T>(field: string, name: string, selection: string): Promise<T> {
  const data = await queryDatoCMS<Record<string, T | null>>(`{ ${field} { ${selection} } }`);
  const record = data[field];
  if (!record) throw new Error(`"${name}" is not published in DatoCMS. Publish it and rebuild.`);
  return record;
}

let settings: Promise<SiteSettings> | undefined;

/** Every page needs these, so production builds fetch them once. */
export function getSiteSettings(): Promise<SiteSettings> {
  const load = () =>
    getSingle<SiteSettings>(
      'siteConfiguration',
      'Site settings',
      `companyName contactEmail ctaLabel ctaLink footerText
       logo { url width height alt } logoWhite { url width height alt }`,
    );
  return import.meta.env.DEV ? load() : (settings ??= load());
}

export const getHome = () =>
  getSingle<Home>(
    'home',
    'Home',
    `heroHeading heroText expertiseHeading expertiseText { value }
     featuredServices { ${SUMMARY} } ${SEO}`,
  );

export const getServicesOverview = () =>
  getSingle<ServicesOverview>('servicesOverview', 'Services overview', `heading intro ${SEO}`);

export const getAbout = () =>
  getSingle<About>(
    'about',
    'About',
    `heading whoWeAreHeading whoWeAreText { value } approachHeading approachText { value }
     differentiatorsHeading differentiators { title text } ${SEO}`,
  );

export async function getServices(): Promise<Service[]> {
  const { allServices } = await queryDatoCMS<{ allServices: Service[] }>(
    `{ allServices(orderBy: position_ASC, first: 100) {
      ${SUMMARY} intro { value } servicesIncluded idealOutcome ${SEO}
    } }`,
  );
  return allServices;
}
