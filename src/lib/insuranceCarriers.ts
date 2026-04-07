export interface InsuranceCarrier {
  id: string;
  name: string;
  category: 'national' | 'regional' | 'specialty';
}

export const INSURANCE_CARRIERS: InsuranceCarrier[] = [
  // National Carriers
  { id: 'state-farm', name: 'State Farm', category: 'national' },
  { id: 'allstate', name: 'Allstate', category: 'national' },
  { id: 'usaa', name: 'USAA', category: 'national' },
  { id: 'liberty-mutual', name: 'Liberty Mutual', category: 'national' },
  { id: 'farmers', name: 'Farmers Insurance', category: 'national' },
  { id: 'progressive', name: 'Progressive', category: 'national' },
  { id: 'nationwide', name: 'Nationwide', category: 'national' },
  { id: 'travelers', name: 'Travelers', category: 'national' },
  { id: 'american-family', name: 'American Family', category: 'national' },
  { id: 'chubb', name: 'Chubb', category: 'national' },
  { id: 'hartford', name: 'The Hartford', category: 'national' },
  { id: 'geico', name: 'GEICO', category: 'national' },
  
  // Regional Carriers
  { id: 'amica', name: 'Amica Mutual', category: 'regional' },
  { id: 'erie', name: 'Erie Insurance', category: 'regional' },
  { id: 'auto-owners', name: 'Auto-Owners Insurance', category: 'regional' },
  { id: 'shelter', name: 'Shelter Insurance', category: 'regional' },
  { id: 'safeco', name: 'Safeco', category: 'regional' },
  { id: 'cincinnati', name: 'Cincinnati Insurance', category: 'regional' },
  { id: 'texas-farm-bureau', name: 'Texas Farm Bureau', category: 'regional' },
  { id: 'csaa', name: 'CSAA Insurance', category: 'regional' },
  { id: 'country-financial', name: 'Country Financial', category: 'regional' },
  { id: 'western-national', name: 'Western National', category: 'regional' },
  
  // Specialty / Other
  { id: 'citizens', name: 'Citizens Property Insurance', category: 'specialty' },
  { id: 'hippo', name: 'Hippo Insurance', category: 'specialty' },
  { id: 'lemonade', name: 'Lemonade', category: 'specialty' },
  { id: 'branch', name: 'Branch Insurance', category: 'specialty' },
  { id: 'kin', name: 'Kin Insurance', category: 'specialty' },
  { id: 'universal-property', name: 'Universal Property & Casualty', category: 'specialty' },
  { id: 'asi', name: 'ASI (American Strategic Insurance)', category: 'specialty' },
  { id: 'federated-national', name: 'Federated National', category: 'specialty' },
  { id: 'heritage', name: 'Heritage Insurance', category: 'specialty' },
  { id: 'other', name: 'Other / Not Listed', category: 'specialty' },
];

export const getCarriersByCategory = (category: InsuranceCarrier['category']) => {
  return INSURANCE_CARRIERS.filter(c => c.category === category);
};

export const getCarrierById = (id: string) => {
  return INSURANCE_CARRIERS.find(c => c.id === id);
};
