export interface Property {
  id: number;
  title: string;
  description: string;
  price: number;
  price_currency: string;
  transaction_type: 'venda' | 'arrendamento';
  property_type: 'apartamento' | 'vivenda' | 'escritório' | 'terreno' | 'moradia';
  bedrooms: number;
  bathrooms: number;
  area: number;
  floor: number;
  total_floors: number;
  parking: number;
  address: string;
  neighborhood_id: number;
  neighborhood_name?: string;
  city: string;
  latitude?: number;
  longitude?: number;
  images: string[];
  features: string[];
  status: 'disponível' | 'reservado' | 'vendido' | 'arrendado';
  featured: number;
  agent_id: number;
  agent?: Agent;
  created_at: string;
}

export interface Neighborhood {
  id: number;
  name: string;
  description: string;
  image_url: string;
  zone: string;
  district?: string;
  property_count?: number;
}

export interface Agent {
  id: number;
  name: string;
  email: string;
  phone: string;
  photo_url: string;
  bio: string;
}

export interface Inquiry {
  id?: number;
  property_id: number;
  name: string;
  email: string;
  phone?: string;
  message: string;
}

export interface SearchParams {
  q?: string;
  type?: string;
  property_type?: string;
  neighborhood?: string;
  min_price?: number;
  max_price?: number;
  bedrooms?: number;
  page?: number;
  limit?: number;
}
