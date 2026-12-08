export interface InventoryFilters {
  query: string;
  make: string;
  model: string;
  minYear: string;
  maxYear: string;
  maxPrice: string;
  maxMileage: string;
  condition: string;
  bodyStyle: string;
  fuelType: string;
  transmission: string;
  sortBy: 'recent' | 'price_asc' | 'price_desc' | 'year_desc' | 'mileage_asc';
}

export const DEFAULT_FILTERS: InventoryFilters = {
  query: '',
  make: '',
  model: '',
  minYear: '',
  maxYear: '',
  maxPrice: '',
  maxMileage: '',
  condition: '',
  bodyStyle: '',
  fuelType: '',
  transmission: '',
  sortBy: 'recent',
};
