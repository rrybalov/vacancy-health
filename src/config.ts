// Site-wide settings. Change these in one place.
export const site = {
  product: 'NextUp',
  company: 'Vacancy Health',
  name: 'NextUp by Vacancy Health',
  url: 'https://vacancyhealth.com',
  tagline: 'Get the next person placed.',
  description:
    'NextUp by Vacancy Health shows which behavioral health beds and appointments can take someone today, sends the referral, and tells you when a place says yes. Starting in Allegheny County, PA.',
  // TODO: confirm once email is set up.
  contactEmail: 'hello@vacancyhealth.com',
  region: 'Allegheny County, PA',
  formEndpoint: import.meta.env.PUBLIC_FORM_ENDPOINT ?? '',
};
