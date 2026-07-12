import Database from 'better-sqlite3';
import { join } from 'path';
import { mkdirSync } from 'fs';

const DATA_DIR = process.env.DATA_DIR ?? process.cwd();
const DB_PATH = join(DATA_DIR, 'imobiliaria.db');

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!_db) {
    mkdirSync(DATA_DIR, { recursive: true });
    _db = new Database(DB_PATH);
    _db.pragma('journal_mode = WAL');
    initSchema(_db);
  }
  return _db;
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS neighborhoods (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      description TEXT,
      image_url TEXT,
      zone TEXT
    );

    CREATE TABLE IF NOT EXISTS agents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT,
      photo_url TEXT,
      bio TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS properties (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      price REAL NOT NULL,
      price_currency TEXT DEFAULT 'USD',
      transaction_type TEXT NOT NULL CHECK(transaction_type IN ('venda','arrendamento')),
      property_type TEXT NOT NULL CHECK(property_type IN ('apartamento','vivenda','escritório','terreno','moradia')),
      bedrooms INTEGER DEFAULT 0,
      bathrooms INTEGER DEFAULT 0,
      area REAL,
      floor INTEGER,
      total_floors INTEGER,
      parking INTEGER DEFAULT 0,
      address TEXT,
      neighborhood_id INTEGER REFERENCES neighborhoods(id),
      city TEXT DEFAULT 'Luanda',
      latitude REAL,
      longitude REAL,
      images TEXT DEFAULT '[]',
      features TEXT DEFAULT '[]',
      status TEXT DEFAULT 'disponível' CHECK(status IN ('disponível','reservado','vendido','arrendado')),
      featured INTEGER DEFAULT 0,
      agent_id INTEGER REFERENCES agents(id),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS inquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      property_id INTEGER REFERENCES properties(id),
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT,
      message TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_properties_type ON properties(transaction_type);
    CREATE INDEX IF NOT EXISTS idx_properties_neighborhood ON properties(neighborhood_id);
    CREATE INDEX IF NOT EXISTS idx_properties_status ON properties(status);
    CREATE INDEX IF NOT EXISTS idx_properties_featured ON properties(featured);

    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  try {
    db.exec('ALTER TABLE properties ADD COLUMN featured_order INTEGER DEFAULT 0');
  } catch { /* column already exists */ }

  try {
    db.exec('ALTER TABLE neighborhoods ADD COLUMN district TEXT');
  } catch { /* column already exists */ }

  seedData(db);
  seedSettings(db);
}

function seedSettings(db: Database.Database) {
  const defaults: Record<string, string> = {
    // Contacto
    company_name:        'LuandaHouse',
    tagline:             'A maior plataforma imobiliária de Angola. Encontre o seu imóvel ideal em Luanda com segurança e transparência.',
    phone:               '+244 923 456 789',
    phone2:              '+244 912 345 678',
    whatsapp:            '244923456789',
    email:               'info@luandahouse.ao',
    email2:              'suporte@luandahouse.ao',
    address:             'Rua Rainha Ginga, 45',
    address2:            'Ingombota, Luanda, Angola',
    hours_weekday:       'Segunda — Sexta: 08h00 — 18h00',
    hours_saturday:      'Sábado: 09h00 — 13h00',
    contact_hero_image:  '',
    facebook_url:        '#',
    instagram_url:       '#',
    linkedin_url:        '#',

    // Home — Hero
    home_hero_image:     '',
    home_hero_badge:     'Mais de 500 imóveis em Luanda',
    home_hero_h1_line1:  'Encontre o seu',
    home_hero_h1_line2:  'imóvel ideal',
    home_hero_h1_line3:  'em Luanda',
    home_hero_subtitle:  'A plataforma imobiliária mais completa de Angola. Apartamentos, vivendas e escritórios para comprar ou arrendar.',
    home_stat1_value:    '500+',
    home_stat1_label:    'Imóveis',
    home_stat2_value:    '8',
    home_stat2_label:    'Bairros',
    home_stat3_value:    '3',
    home_stat3_label:    'Consultores',
    home_stat4_value:    '98%',
    home_stat4_label:    'Satisfação',

    // Home — Como Funciona
    home_how_title:      'Simples e Transparente',
    home_how_subtitle:   'Encontre o seu imóvel em 3 passos simples com a ajuda dos nossos consultores especializados.',
    home_step1_title:    'Pesquise',
    home_step1_desc:     'Use os filtros para encontrar imóveis por localização, preço, tipologia e muito mais.',
    home_step2_title:    'Contacte',
    home_step2_desc:     'Fale directamente com o nosso consultor e agende uma visita ao imóvel.',
    home_step3_title:    'Feche Negócio',
    home_step3_desc:     'Assine a documentação com segurança e mude-se para o seu novo lar.',

    // Home — Municípios
    home_neighborhoods_label:    'Explorar',
    home_neighborhoods_title:    'Municípios de Luanda',
    home_neighborhoods_subtitle: 'Descubra os melhores municípios da cidade',

    // Home — CTA
    home_cta_title:      'Quer anunciar o seu imóvel?',
    home_cta_subtitle:   'Coloque o seu imóvel à venda ou arrendamento e alcance milhares de compradores em Luanda.',
    home_cta_button:     'Anunciar Gratuitamente',

    // Sobre Nós — Hero
    about_hero_image:    '',
    about_hero_title:    'A imobiliária de confiança em Angola',
    about_hero_subtitle: 'Fundada em Luanda, a LuandaHouse é a plataforma imobiliária mais completa de Angola, conectando compradores, arrendatários e proprietários com transparência e eficiência.',

    // Sobre Nós — Estatísticas
    about_stat1_value:   '2018',
    about_stat1_label:   'Ano de fundação',
    about_stat2_value:   '500+',
    about_stat2_label:   'Imóveis listados',
    about_stat3_value:   '1.200+',
    about_stat3_label:   'Clientes satisfeitos',
    about_stat4_value:   '8',
    about_stat4_label:   'Bairros cobertos',

    // Sobre Nós — Missão
    about_mission_title: 'Tornar o mercado imobiliário acessível a todos',
    about_mission_p1:    'Acreditamos que encontrar o imóvel certo deve ser simples, transparente e sem surpresas. A LuandaHouse foi criada para eliminar as barreiras do mercado imobiliário angolano, oferecendo uma experiência digital de qualidade.',
    about_mission_p2:    'Trabalhamos com os melhores consultores imobiliários de Luanda para garantir que cada transação seja feita com profissionalismo e segurança jurídica.',

    // Sobre Nós — Valores
    about_value1_icon:   '🏠',
    about_value1_title:  'Transparência',
    about_value1_desc:   'Preços claros e sem taxas escondidas.',
    about_value2_icon:   '🔒',
    about_value2_title:  'Segurança',
    about_value2_desc:   'Documentação verificada em todos os imóveis.',
    about_value3_icon:   '⚡',
    about_value3_title:  'Rapidez',
    about_value3_desc:   'Processo simplificado do início ao fim.',
    about_value4_icon:   '🤝',
    about_value4_title:  'Confiança',
    about_value4_desc:   'Consultores certificados e experientes.',
  };
  const insert = db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)");
  for (const [k, v] of Object.entries(defaults)) insert.run(k, v);
}

function seedData(db: Database.Database) {
  const count = (db.prepare('SELECT COUNT(*) as n FROM neighborhoods').get() as { n: number }).n;
  if (count > 0) return;

  // Neighborhoods
  const neighborhoods = [
    { name: 'Miramar', description: 'Bairro nobre com vista para o mar, elegante e bem localizado.', image_url: '/images/miramar.jpg', zone: 'Centro' },
    { name: 'Alvalade', description: 'Zona residencial tranquila com excelente infraestrutura.', image_url: '/images/alvalade.jpg', zone: 'Centro' },
    { name: 'Talatona', description: 'Moderno condomínio no sul de Luanda, ideal para famílias.', image_url: '/images/talatona.jpg', zone: 'Sul' },
    { name: 'Maianga', description: 'Bairro central com boa acessibilidade e comércio local.', image_url: '/images/maianga.jpg', zone: 'Centro' },
    { name: 'Kilamba', description: 'Cidade satélite moderna com apartamentos de qualidade.', image_url: '/images/kilamba.jpg', zone: 'Sul' },
    { name: 'Ingombota', description: 'Coração financeiro de Luanda com escritórios e residências.', image_url: '/images/ingombota.jpg', zone: 'Centro' },
    { name: 'Patriota', description: 'Condomínio fechado com segurança e infraestrutura completa.', image_url: '/images/patriota.jpg', zone: 'Sul' },
    { name: 'Benfica', description: 'Zona residencial em expansão com boas opções de lazer.', image_url: '/images/benfica.jpg', zone: 'Periférico' },
  ];

  const insertNeighborhood = db.prepare(
    'INSERT INTO neighborhoods (name, description, image_url, zone) VALUES (?, ?, ?, ?)'
  );
  for (const n of neighborhoods) {
    insertNeighborhood.run(n.name, n.description, n.image_url, n.zone);
  }

  // Agents
  const agents = [
    { name: 'Ana Ferreira', email: 'ana@luandahouse.ao', phone: '+244 923 456 789', bio: 'Especialista em imóveis de luxo com 10 anos de experiência em Luanda.', photo_url: '/images/agent-ana.jpg' },
    { name: 'Carlos Mendes', email: 'carlos@luandahouse.ao', phone: '+244 912 345 678', bio: 'Consultor imobiliário focado em arrendamentos e investimentos.', photo_url: '/images/agent-carlos.jpg' },
    { name: 'Sofia Nascimento', email: 'sofia@luandahouse.ao', phone: '+244 934 567 890', bio: 'Especialista em imóveis residenciais em Talatona e Kilamba.', photo_url: '/images/agent-sofia.jpg' },
  ];

  const insertAgent = db.prepare(
    'INSERT INTO agents (name, email, phone, bio, photo_url) VALUES (?, ?, ?, ?, ?)'
  );
  for (const a of agents) {
    insertAgent.run(a.name, a.email, a.phone, a.bio, a.photo_url);
  }

  // Properties
  const properties = [
    {
      title: 'Apartamento T3 Vista Mar em Miramar',
      description: 'Luxuoso apartamento com vista privilegiada para o Oceano Atlântico. Acabamentos de alta qualidade, cozinha equipada, varandas espaçosas e garagem dupla. Condomínio com segurança 24h, piscina e ginásio.',
      price: 450000, price_currency: 'USD', transaction_type: 'venda', property_type: 'apartamento',
      bedrooms: 3, bathrooms: 2, area: 185, floor: 8, total_floors: 12, parking: 2,
      address: 'Rua do Atlântico, 45', neighborhood_id: 1,
      images: JSON.stringify(['https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800', 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800', 'https://images.unsplash.com/photo-1484154218962-a197022b5858?w=800']),
      features: JSON.stringify(['Vista Mar', 'Piscina', 'Ginásio', 'Segurança 24h', 'Garagem Dupla', 'Ar Condicionado', 'Cozinha Equipada']),
      featured: 1, agent_id: 1,
    },
    {
      title: 'Vivenda T4 com Piscina em Talatona',
      description: 'Espaçosa vivenda em condomínio fechado de Talatona. Jardim privativo, piscina, área de lazer e 4 quartos em suite. Ideal para famílias que procuram conforto e segurança.',
      price: 3500, price_currency: 'USD', transaction_type: 'arrendamento', property_type: 'vivenda',
      bedrooms: 4, bathrooms: 4, area: 320, floor: 0, total_floors: 2, parking: 3,
      address: 'Condomínio Atlântico Sul, Vivenda 12', neighborhood_id: 3,
      images: JSON.stringify(['https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=800', 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800', 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=800']),
      features: JSON.stringify(['Piscina Privativa', 'Jardim', 'Segurança 24h', 'Gerador', 'Cisterna', 'Garagem para 3 carros']),
      featured: 1, agent_id: 3,
    },
    {
      title: 'Apartamento T2 Moderno no Kilamba',
      description: 'Apartamento contemporâneo no Kilamba com excelente acabamento. Cozinha americana, sala ampla e quartos confortáveis. Condomínio com parque infantil e espaços verdes.',
      price: 120000, price_currency: 'USD', transaction_type: 'venda', property_type: 'apartamento',
      bedrooms: 2, bathrooms: 1, area: 95, floor: 4, total_floors: 8, parking: 1,
      address: 'Bloco K-14, Apartamento 4B', neighborhood_id: 5,
      images: JSON.stringify(['https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800', 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800']),
      features: JSON.stringify(['Cozinha Americana', 'Parque Infantil', 'Espaços Verdes', 'Estacionamento']),
      featured: 1, agent_id: 2,
    },
    {
      title: 'Escritório Premium em Ingombota',
      description: 'Espaço de escritório de alto padrão no centro financeiro de Luanda. Piso aberto com 200m², recepção, salas de reunião e varanda. Edifício com gerador, elevadores e segurança.',
      price: 8000, price_currency: 'USD', transaction_type: 'arrendamento', property_type: 'escritório',
      bedrooms: 0, bathrooms: 2, area: 200, floor: 5, total_floors: 15, parking: 4,
      address: 'Avenida 4 de Fevereiro, Torre Atlântico', neighborhood_id: 6,
      images: JSON.stringify(['https://images.unsplash.com/photo-1497366216548-37526070297c?w=800', 'https://images.unsplash.com/photo-1497366811353-6870744d04b2?w=800']),
      features: JSON.stringify(['Piso Aberto', 'Salas de Reunião', 'Gerador', 'Ar Condicionado Central', 'Fibra Óptica']),
      featured: 0, agent_id: 1,
    },
    {
      title: 'Apartamento T3 em Alvalade',
      description: 'Apartamento amplo em bairro residencial tranquilo. Acabamentos renovados, cozinha equipada, duas casas de banho e varandas. Proximidade a escolas, supermercados e hospitais.',
      price: 1800, price_currency: 'USD', transaction_type: 'arrendamento', property_type: 'apartamento',
      bedrooms: 3, bathrooms: 2, area: 140, floor: 2, total_floors: 6, parking: 1,
      address: 'Rua Amílcar Cabral, 78', neighborhood_id: 2,
      images: JSON.stringify(['https://images.unsplash.com/photo-1502005229762-cf1b2da7c5d6?w=800', 'https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=800']),
      features: JSON.stringify(['Renovado', 'Cozinha Equipada', 'Varanda', 'Próximo a Escolas']),
      featured: 0, agent_id: 2,
    },
    {
      title: 'Moradia T5 no Patriota',
      description: 'Imponente moradia em condomínio de luxo no Patriota. Cinco quartos em suite, piscina aquecida, jardim tropical, salão de festas e cinema em casa. Para quem exige o melhor.',
      price: 750000, price_currency: 'USD', transaction_type: 'venda', property_type: 'moradia',
      bedrooms: 5, bathrooms: 5, area: 480, floor: 0, total_floors: 2, parking: 4,
      address: 'Condomínio Patriota Prime, Lote 7', neighborhood_id: 7,
      images: JSON.stringify(['https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800', 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800', 'https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?w=800']),
      features: JSON.stringify(['Piscina Aquecida', 'Cinema em Casa', 'Jardim Tropical', 'Segurança 24h', 'Smart Home', 'Salão de Festas']),
      featured: 1, agent_id: 1,
    },
    {
      title: 'Apartamento T1 em Maianga',
      description: 'Apartamento compacto e funcional no centro de Luanda. Ideal para profissionais ou investidores. Bem localizado perto do centro comercial e transportes.',
      price: 85000, price_currency: 'USD', transaction_type: 'venda', property_type: 'apartamento',
      bedrooms: 1, bathrooms: 1, area: 55, floor: 3, total_floors: 8, parking: 1,
      address: 'Rua Rainha Ginga, 120', neighborhood_id: 4,
      images: JSON.stringify(['https://images.unsplash.com/photo-1555636222-cae831e670b3?w=800', 'https://images.unsplash.com/photo-1536858974309-969404c02c14?w=800']),
      features: JSON.stringify(['Centro de Luanda', 'Estacionamento', 'Portaria']),
      featured: 0, agent_id: 3,
    },
    {
      title: 'Terreno para Construção em Benfica',
      description: 'Terreno plano com 800m² em zona residencial de Benfica. Documentação em ordem, possibilidade de construir vivenda ou prédio de apartamentos. Excelente oportunidade de investimento.',
      price: 95000, price_currency: 'USD', transaction_type: 'venda', property_type: 'terreno',
      bedrooms: 0, bathrooms: 0, area: 800, floor: 0, total_floors: 0, parking: 0,
      address: 'Rua do Futuro, Lote 23', neighborhood_id: 8,
      images: JSON.stringify(['https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800']),
      features: JSON.stringify(['Documentação em Ordem', 'Plano', 'Zona Residencial', 'Água e Eletricidade']),
      featured: 0, agent_id: 2,
    },
    {
      title: 'Vivenda T3 Arrendamento em Alvalade',
      description: 'Vivenda térrea com jardim privativo em Alvalade. Três quartos, duas casas de banho, sala espaçosa e quintal. Bairro tranquilo e seguro, próximo a colégios internacionais.',
      price: 2200, price_currency: 'USD', transaction_type: 'arrendamento', property_type: 'vivenda',
      bedrooms: 3, bathrooms: 2, area: 170, floor: 0, total_floors: 1, parking: 2,
      address: 'Rua dos Coqueiros, 34', neighborhood_id: 2,
      images: JSON.stringify(['https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=800', 'https://images.unsplash.com/photo-1583608205776-bfd35f0d9f83?w=800']),
      features: JSON.stringify(['Jardim Privativo', 'Quintal', 'Garagem', 'Próximo a Colégios Internacionais']),
      featured: 0, agent_id: 3,
    },
    {
      title: 'Apartamento T4 de Luxo em Miramar',
      description: 'Apartamento de prestígio com acabamentos importados da Europa. Cozinha Poliform, climatização central, home cinema e terraço privativo com vista para o mar. Apenas 2 unidades disponíveis.',
      price: 680000, price_currency: 'USD', transaction_type: 'venda', property_type: 'apartamento',
      bedrooms: 4, bathrooms: 3, area: 280, floor: 10, total_floors: 12, parking: 2,
      address: 'Avenida Marginal, Edifício Atlântico Prime', neighborhood_id: 1,
      images: JSON.stringify(['https://images.unsplash.com/photo-1600210492493-0946911123ea?w=800', 'https://images.unsplash.com/photo-1600585154526-990dced4db0d?w=800']),
      features: JSON.stringify(['Terraço Privativo', 'Vista Mar', 'Home Cinema', 'Cozinha Poliform', 'Climatização Central', 'Porteiro']),
      featured: 1, agent_id: 1,
    },
  ];

  const insertProperty = db.prepare(`
    INSERT INTO properties (title, description, price, price_currency, transaction_type, property_type,
      bedrooms, bathrooms, area, floor, total_floors, parking, address, neighborhood_id,
      images, features, featured, agent_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const p of properties) {
    insertProperty.run(
      p.title, p.description, p.price, p.price_currency, p.transaction_type, p.property_type,
      p.bedrooms, p.bathrooms, p.area, p.floor, p.total_floors, p.parking, p.address,
      p.neighborhood_id, p.images, p.features, p.featured, p.agent_id
    );
  }
}
