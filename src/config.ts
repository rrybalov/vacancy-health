// Site-wide settings. Change these in one place.
export const site = {
  name: 'Vacancy Health',
  url: 'https://vacancyhealth.com',
  tagline: 'See every open bed and appointment in one place.',
  description:
    'Vacancy Health is a real-time availability board for mental and behavioral health: open inpatient beds and outpatient appointments across providers, starting in Allegheny County, PA.',
  // TODO: confirm once email is set up.
  contactEmail: 'hello@vacancyhealth.com',
  region: 'Allegheny County, PA',
  formEndpoint: import.meta.env.PUBLIC_FORM_ENDPOINT ?? '',
};
