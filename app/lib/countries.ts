import { getData } from 'country-list';

// Get all countries as names only (sorted alphabetically)
export const getAllCountries = () => {
  const countries = getData();
  return countries.map(country => country.name).sort((a, b) => a.localeCompare(b));
};

// Popular countries for quick access (moved to top) - using actual country names
export const getPopularCountries = () => {
  return [
    'United States',
    'United Kingdom',
    'Canada',
    'Australia', 
    'Germany',
    'France',
    'Spain',
    'Italy',
    'Japan',
    'India',
    'Brazil',
    'Mexico',
    'Netherlands',
    'Sweden',
    'Norway',
    'Pakistan'
  ];
};

// Get display name for very long country names (simplified)
export const getCountryDisplayName = (countryName: string): string => {
  const shortNames: Record<string, string> = {
    'United Kingdom of Great Britain and Northern Ireland': 'United Kingdom',
    'Bolivia, Plurinational State of': 'Bolivia',
    'Congo, Democratic Republic of the': 'Democratic Republic of Congo',
    'Iran, Islamic Republic of': 'Iran',
    'Korea, Democratic People\'s Republic of': 'North Korea',
    'Korea, Republic of': 'South Korea',
    'Lao People\'s Democratic Republic': 'Laos',
    'Moldova, Republic of': 'Moldova',
    'Tanzania, United Republic of': 'Tanzania',
    'Venezuela, Bolivarian Republic of': 'Venezuela',
    'Virgin Islands, British': 'British Virgin Islands',
    'Virgin Islands, U.S.': 'U.S. Virgin Islands',
    'Palestine, State of': 'Palestine',
    'Saint Helena, Ascension and Tristan da Cunha': 'Saint Helena',
    'South Georgia and the South Sandwich Islands': 'South Georgia',
    'United States Minor Outlying Islands': 'U.S. Minor Islands'
  };
  
  return shortNames[countryName] || countryName;
};