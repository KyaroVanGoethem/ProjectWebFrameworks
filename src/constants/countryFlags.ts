const countryCodes: Record<string, string> = {
  Argentina: 'AR',
  Australia: 'AU',
  Austria: 'AT',
  Azerbaijan: 'AZ',
  Bahrain: 'BH',
  Belgium: 'BE',
  Brazil: 'BR',
  Canada: 'CA',
  China: 'CN',
  Finland: 'FI',
  France: 'FR',
  Germany: 'DE',
  'Great Britain': 'GB',
  Hungary: 'HU',
  Italy: 'IT',
  Japan: 'JP',
  Malaysia: 'MY',
  Mexico: 'MX',
  Monaco: 'MC',
  Netherlands: 'NL',
  'New Zealand': 'NZ',
  Qatar: 'QA',
  'Saudi Arabia': 'SA',
  Singapore: 'SG',
  Spain: 'ES',
  Thailand: 'TH',
  'United Arab Emirates': 'AE',
  'United Kingdom': 'GB',
  'United States': 'US',
};

export function getCountryFlagUrl(country: string | null | undefined) {
  const countryCode = country ? countryCodes[country] : undefined;
  return countryCode ? `https://flagsapi.com/${countryCode}/flat/64.png` : null;
}
