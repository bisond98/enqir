// Watch catalogue for the post-enquiry description step.
//
// Brand -> the models that brand actually makes, so the model dropdown only
// ever offers watches that belong to the chosen brand. Both dropdowns end with
// an "Other" entry that unlocks a free-text box, so an unlisted brand or model
// can still be recorded instead of being lost.
//
// Only real brand/model pairs belong here: a model must not appear under a
// brand that never sold it. Order runs from the rare/exclusive houses through
// the mainstream names to independent and Indian brands.

export const WATCH_CATALOG: Record<string, string[]> = {
  // ---- rare / exclusive haute horlogerie ----
  'Patek Philippe': [
    'Nautilus 5711/1A',
    'Nautilus 5726',
    'Aquanaut 5167A',
    'Calatrava 6119',
    'Complications Annual Calendar 5205',
    'Grand Complications Perpetual Calendar 5320',
    'World Time 5230',
    'Cubitus 5821',
  ],
  'Audemars Piguet': [
    'Royal Oak Jumbo 16202',
    'Royal Oak 15500',
    'Royal Oak Offshore',
    'Royal Oak Concept',
    'CODE 11.59',
  ],
  'Vacheron Constantin': [
    'Overseas',
    'Patrimony',
    'Traditionnelle',
    'Historiques',
    'Égérie',
  ],
  'Richard Mille': [
    'RM 11-03',
    'RM 27-04',
    'RM 35-02',
    'RM 55',
    'RM 65-01',
    'RM 07-01',
  ],
  'Jacob & Co.': [
    'Epic X',
    'Astronomia',
    'Bugatti Chiron Tourbillon',
    'Opera Godfather',
    'Casino Tourbillon',
    'Five Time Zone',
    'Billionaire',
  ],
  'F.P. Journe': [
    'Chronomètre Bleu',
    'Chronomètre Souverain',
    'Octa Automatique',
    'Tourbillon Souverain',
    'Centigraphe Souverain',
    'Élégante',
    'LineSport',
  ],
  Breguet: [
    'Classique',
    'Marine',
    'Type XX',
    'Reine de Naples',
    'Tradition',
    'Héritage',
  ],
  'A. Lange & Söhne': [
    'Lange 1',
    'Saxonia',
    'Zeitwerk',
    'Datograph',
    'Odysseus',
    'Richard Lange',
  ],
  'Jaeger-LeCoultre': [
    'Reverso',
    'Master Control',
    'Polaris',
    'Rendez-Vous',
    'Duomètre',
  ],
  Cartier: [
    'Santos',
    'Tank',
    'Ballon Bleu',
    'Panthère',
    'Ronde',
    'Pasha',
  ],
  Blancpain: [
    'Fifty Fathoms',
    'Bathyscaphe',
    'Villeret',
  ],
  Hublot: [
    'Big Bang',
    'Classic Fusion',
    'Spirit of Big Bang',
    'MP-11',
  ],
  Panerai: [
    'Luminor',
    'Radiomir',
    'Submersible',
  ],
  IWC: [
    'Portugieser',
    'Big Pilot',
    "Pilot's Chronograph",
    'Portofino',
    'Aquatimer',
  ],
  Breitling: [
    'Navitimer',
    'Chronomat',
    'Superocean',
    'Avenger',
    'Premier',
  ],
  Zenith: [
    'El Primero',
    'Chronomaster',
    'Defy',
    'Pilot',
  ],
  'Ulysse Nardin': [
    'Marine',
    'Freak',
    'Diver',
    'Classico',
  ],
  'Girard-Perregaux': [
    'Laureato',
    'Bridges',
    'Vintage 1945',
  ],
  Chopard: [
    'Alpine Eagle',
    'Happy Sport',
    'Mille Miglia',
    'L.U.C',
  ],
  Piaget: [
    'Polo',
    'Altiplano',
    'Possession',
  ],
  Bovet: [
    'Fleurier',
    'Amadeo',
    'Récital',
  ],
  'MB&F': [
    'Horological Machine No. 3',
    'HM10',
    'LM101',
    'HM8',
  ],
  'Greubel Forsey': [
    'Double Tourbillon',
    'Hand Made 1',
    'Tourbillon 24 Secondes',
  ],
  'Roger Dubuis': [
    'Excalibur',
    'Velvet',
  ],
  'Franck Muller': [
    'Vanguard',
    'Crazy Hours',
    'Casablanca',
    'Long Island',
  ],
  'Bell & Ross': [
    'BR 03',
    'BR 05',
    'BR V2',
    'Vintage',
  ],
  'H. Moser & Cie': [
    'Endeavour',
    'Pioneer',
    'Streamliner',
  ],
  Czapek: [
    'Antarctique',
  ],

  // ---- famous luxury / sporting ----
  Rolex: [
    'Submariner Date',
    'Submariner',
    'Datejust 36',
    'Datejust 41',
    'Day-Date 40',
    'GMT-Master II',
    'Explorer',
    'Explorer II',
    'Oyster Perpetual 36',
    'Oyster Perpetual 41',
    'Cosmograph Daytona',
    'Yacht-Master 40',
    'Sky-Dweller',
    'Sea-Dweller',
  ],
  Omega: [
    'Speedmaster Professional Moonwatch',
    'Speedmaster Racing',
    'Seamaster Diver 300M',
    'Seamaster Aqua Terra',
    'Seamaster Planet Ocean',
    'Constellation',
    'De Ville Prestige',
    'Globemaster',
  ],
  'TAG Heuer': [
    'Carrera',
    'Monaco',
    'Aquaracer',
    'Formula 1',
    'Link',
    'Autavia',
    'Connected',
  ],
  Tudor: [
    'Black Bay',
    'Pelagos',
    'Royal',
    'Ranger',
    '1926',
  ],
  'Grand Seiko': [
    'Heritage',
    'Evolution 9',
    'Sport',
    'Elegance',
    'Spring Drive',
  ],
  Longines: [
    'HydroConquest',
    'Master Collection',
    'DolceVita',
    'Conquest',
    'Legend Diver',
    'Spirit',
  ],
  Tissot: [
    'PRX',
    'T-Classic',
    'T-Race',
    'Seastar',
    'Le Locle',
    'Couturier',
    'Gentleman',
  ],
  Rado: [
    'Captain Cook',
    'True Square',
    'DiaMaster',
    'Coupole',
    'Centrix',
  ],
  Seiko: [
    '5 Sports',
    'Prospex',
    'Presage',
    'Astron',
    'King Seiko',
    'Alpinist',
    'Seiko 5',
  ],
  Citizen: [
    'Eco-Drive',
    'Promaster',
    'Tsuyosa',
    'Series 8',
    'Attesa',
    'Chandler',
  ],
  Orient: [
    'Kamasu',
    'Bambino',
    'Ray II',
    'Sun and Moon',
    'Mako III',
  ],
  Casio: [
    'G-Shock GA-2100',
    'G-Shock DW-5600',
    'G-Shock Mudmaster',
    'Edifice',
    'Pro Trek',
    'Vintage A158',
    'F-91W',
    'Sheen',
  ],
  Fossil: [
    'Gen 5 Smartwatch',
    'Gen 6 Smartwatch',
    'Machine',
    'Neutra',
    'Grant',
    'Chronograph',
  ],
  Titan: [
    'Titan Neo',
    'Titan Raga',
    'Titan Edge',
    'Titan Octane',
    'Titan Regalia',
  ],
  Fastrack: [
    'Reflex V2',
    'Reflex Beat',
    'Stunner',
    'Aster',
    'Tees',
  ],
  'Daniel Wellington': [
    'Classic Petite',
    'Classic Sheffield',
    'Iconic Link',
    'Quadro',
  ],
  'Michael Kors': [
    'Runway',
    'Lexington',
    'Parker',
    'Bradshaw',
  ],

  // ---- independent / enthusiast favourites ----
  'Nomos Glashütte': [
    'Tangente',
    'Orion',
    'Club',
    'Ludwig',
    'Metro',
    'Autobahn',
  ],
  Oris: [
    'Aquis',
    'Divers Sixty-Five',
    'Big Crown',
    'ProPilot',
  ],
  Sinn: [
    '556',
    'U1',
    '104',
    '856',
  ],
  Hamilton: [
    'Khaki Field',
    'Jazzmaster',
    'Ventura',
    'Intra-Matic',
  ],
  Mido: [
    'Commander',
    'Ocean Star',
    'Multifort',
    'Baroncelli',
  ],
  Certina: [
    'DS Action',
    'DS Podium',
    'DS-1',
  ],
  Junghans: [
    'Max Bill',
    'Form',
    'Mega',
  ],
  'Christopher Ward': [
    'C60 Trident',
    'C63 Sealander',
    'Bel Canto',
    'The Twelve',
  ],
  Baltic: [
    'Aquascaphe',
    'HMS',
    'Bicompax',
    'MR01',
  ],
  Farer: [
    'Lander',
    'Resolute',
    'Cayley',
  ],
  'Kurono Tokyo': [
    'Grand Akane',
    'Mori',
    'Toki',
    'Sensu NOS',
  ],
  Ming: [
    '17.09',
    '37.04',
    '27.01',
    '22.01',
  ],
  'Studio Underd0g': [
    'Pizza Party',
    'Watermel0n',
    'Mint Ch0c Chip',
    'Desert Sky',
  ],
  Vostok: [
    'Amphibia',
    'Komandirskie',
  ],
  Seagull: [
    '1963 Chronograph',
    'Ocean Star',
  ],
  Skagen: [
    'Ancher',
    'Grenen',
    'Signatur',
  ],
  MVMT: [
    'Revolver',
    'Chrono',
  ],
  'D1 Milano': [
    'Ultra Thin',
    'Polycarbon',
  ],

  // ---- Indian brands ----
  'Nalla Neram (നേരം)': [
    'Kaalam Minutes Timer — Black Dial',
    'Kaalam Minutes Timer — Blue Dial',
    'Vaanam',
    'Bhoomi',
  ],
  'Bangalore Watch Company': [
    'Cover Drive',
    'MACH 1',
    'Genesis',
    'Kolar',
  ],
  'Jaipur Watch Company': [
    'Aviator',
    'Jantar Mantar',
    "Collector's Edition",
  ],
  HMT: [
    'Janata',
    'Pilot',
    'Kohinoor',
    'Sona',
  ],

  // ---- smartwatches / wearables ----
  'Apple Watch': [
    'Ultra 2',
    'Ultra',
    'Series 9',
    'Series 8',
    'Series 7',
    'SE (2nd gen)',
    'SE',
  ],
  'Samsung Galaxy Watch': [
    'Watch 6',
    'Watch 6 Classic',
    'Watch 5',
    'Watch 5 Pro',
    'Watch 4',
    'Watch FE',
  ],
  Garmin: [
    'Forerunner 265',
    'Forerunner 165',
    'Fenix 7',
    'Venu 3',
    'Vivoactive 5',
    'Instinct 2',
  ],
  Fitbit: [
    'Versa 4',
    'Sense 2',
    'Charge 6',
    'Inspire 3',
  ],
  Amazfit: [
    'GTR 4',
    'GTS 4',
    'T-Rex 2',
    'Bip 5',
    'Active 2',
  ],
  Noise: [
    'ColorFit Pro 5',
    'ColorFit Ultra 3',
    'Halo Plus',
    'Icon 2',
  ],
  boAt: [
    'Wave Call',
    'Wave Sigma',
    'Storm Call',
    'Lunar Call',
  ],
  'Fire-Boltt': [
    'Ninja Call Pro',
    'Phoenix',
    'Talk',
    'Vision',
  ],
  // Indian microbrand — every release so far: the ECHO line, the collectible
  // matchbox-dial watches (each dial is cut from a vintage matchbox label)
  // and the blind-box drops.
  '91 Watch': [
    'ECHO Titanium',
    'ECHO 2 Titanium',
    'Matchbox Edition',
    'GHUMAKKAD',
    'KATHPUTLI',
    'Mumbai Meri Jaan',
    'Striker',
    'Blue Mystery Box',
    'Red Mystery Box',
    'Yellow Mystery Box',
  ],
};

// More models for brands already listed above: older references still sold
// used in India, and the limited or region-only editions that reached here.
const WATCH_EXTRA: Record<string, string[]> = {
  'Patek Philippe': [
    'Nautilus 5712', 'Nautilus 5990', 'Aquanaut 5168G', 'Calatrava 5227',
    'Perpetual Calendar 5327', 'Twenty~4', 'Golden Ellipse',
  ],
  'Audemars Piguet': [
    'Royal Oak 15400', 'Royal Oak 15202', 'Royal Oak Offshore Diver',
    'Royal Oak Offshore Chronograph', 'Royal Oak Selfwinding 15510',
    'Royal Oak Double Balance Wheel', 'Millenary', 'Jules Audemars',
  ],
  'Vacheron Constantin': [
    'Overseas Chronograph', 'Overseas Dual Time', 'Patrimony Traditionnelle',
    'Malte', 'Quai de l\'Ile', 'Métiers d\'Art', 'FiftySix',
  ],
  'Richard Mille': ['RM 011', 'RM 030', 'RM 037', 'RM 50-03', 'RM 67-02', 'RM 88'],
  Cartier: [
    'Santos Dumont', 'Santos de Cartier', 'Tank Must', 'Tank Française',
    'Tank Louis', 'Tank Américaine', 'Ballon Bleu 42', 'Panthère de Cartier',
    'Drive de Cartier', 'Rotonde', 'Tortue', 'Clé de Cartier',
  ],
  Rolex: [
    'Submariner Date', 'Submariner No Date', 'Submariner Hulk',
    'Submariner Starbucks', 'Submariner Kermit', 'Sea-Dweller',
    'Deepsea', 'Deepsea Challenge', 'Daytona', 'Daytona Panda',
    'Daytona Rainbow', 'GMT-Master II', 'GMT-Master II Pepsi',
    'GMT-Master II Batman', 'GMT-Master II Root Beer', 'Explorer',
    'Explorer II', 'Datejust', 'Datejust 41', 'Day-Date', 'Day-Date 40',
    'Sky-Dweller', 'Yacht-Master', 'Yacht-Master 42', 'Air-King', 'Milgauss',
    'Cellini', 'Oyster Perpetual', 'Oyster Perpetual 41', 'Lady-Datejust',
  ],
  Omega: [
    'Speedmaster Professional Moonwatch', 'Speedmaster Moonwatch Co-Axial',
    'Speedmaster Racing', 'Speedmaster Dark Side of the Moon',
    'Seamaster 300', 'Seamaster 300M', 'Seamaster Planet Ocean',
    'Seamaster Aqua Terra', 'Seamaster Diver 300M', 'Constellation',
    'De Ville Prestige', 'De Ville Hour Vision', 'Globemaster',
  ],
  'TAG Heuer': [
    'Carrera Calibre 16', 'Carrera Heuer 02', 'Carrera Chronograph',
    'Monaco Calibre 11', 'Monaco Gulf', 'Aquaracer Calibre 5',
    'Aquaracer Professional 300', 'Formula 1', 'Formula 1 Chronograph',
    'Link', 'Autavia', 'Connected',
  ],
  Tudor: [
    'Black Bay 58', 'Black Bay 41', 'Black Bay GMT', 'Black Bay Chrono',
    'Black Bay Bronze', 'Pelagos', 'Pelagos FXD', 'Pelagos LHD',
    'North Flag', 'Heritage Chrono', 'Royal', 'Glamour',
  ],
  'Grand Seiko': [
    'Snowflake SBGA211', 'Spring Drive SBGA413', 'Heritage SBGW231',
    'Evolution 9 SLGH005', 'Sport SBGA229', 'Elegance SBGX261',
    'Diver SBGA229', 'Tentagraph SLGC001',
  ],
  Longines: [
    'HydroConquest', 'HydroConquest GMT', 'Master Collection',
    'Spirit Zulu Time', 'Spirit', 'Conquest', 'La Grande Classique',
    'Elegant', 'DolceVita', 'Avigation', 'Legend Diver', 'Pilot Majetek',
  ],
  Tissot: [
    'PRX Powermatic 80', 'PRX Quartz', 'PRX Chronograph', 'Le Locle',
    'Le Locle Powermatic 80', 'Gentleman', 'Gentleman Powermatic 80',
    'Seastar 1000', 'Seastar 2000', 'T-Race', 'T-Race MotoGP', 'SuperSport',
    'Carson', 'Tradition 5', 'Everytime', 'Heritage 1973',
  ],
  Rado: [
    'Captain Cook', 'Captain Cook High-Tech Ceramic', 'DiaStar Original',
    'DiaStar 1962', 'True Thinline', 'True Square', 'Centrix', 'HyperChrome',
    'Coupole', 'Golden Horse', 'Tradition',
  ],
  Seiko: [
    'Prospex Speedtimer', 'Prospex Alpinist', 'Prospex Diver', 'Prospex King Samurai',
    'Presage Cocktail Time', 'Presage Sharp Edged', 'Presage Craftsmanship',
    'Presage Style60', 'Astron', 'Astron GPS Solar', 'King Seiko',
    '5 Sports SRPD', '5 Sports', '5 Sports GMT', '5 Sports Field',
    'Seiko 5 SNK', 'Seiko 5 SNXS', 'Cocktail Time', 'Turtle SRP', 'Samurai SRPB',
    'Monster SRP', 'SKX007', 'SKX013', 'Quartz Chronograph',
  ],
  Citizen: [
    'Eco-Drive', 'Eco-Drive One', 'Attesa', 'Promaster Diver', 'Promaster Sky',
    'Promaster Tough', 'Brycen', 'Corso', 'Chandler', 'Classic Eco-Drive',
    'Series 8', 'Tsuyosa', 'Zenshin', 'Chronograph', 'Super Titanium',
  ],
  Orient: [
    'Bambino', 'Bambino 38', 'Kamasu', 'Mako II', 'Ray II', 'Flight',
    'Star', 'Sun and Moon', 'Chronograph', 'Automatic',
  ],
  Casio: [
    'G-Shock GW-M5610', 'G-Shock GA-2100 CasiOak', 'G-Shock GA-110',
    'G-Shock Mudmaster', 'G-Shock Rangeman', 'G-Shock Gravitymaster',
    'G-Shock MR-G', 'G-Shock Frogman', 'G-Shock DW-5600', 'G-Shock GA-700',
    'G-Shock GM-2100', 'G-Shock GBD-200', 'G-Shock G-Steel',
    'Edifice EQB', 'Edifice EF', 'Pro Trek', 'Pro Trek PRG', 'Wave Ceptor',
    'Tough Solar', 'Casio Vintage', 'A158', 'A168', 'F-91W', 'CA-53W',
    'MTP Series', 'Sheen', 'Baby-G',
  ],
  Fossil: [
    'Gen 5 Smartwatch', 'Gen 6 Smartwatch', 'Grant', 'Machine',
    'Fossil Q', 'Neutra', 'Carlie', 'Jacqueline', 'Modern Machine',
  ],
  Titan: [
    'Titan Edge', 'Titan Edge Ceramic', 'Titan Neo', 'Titan Regalia',
    'Titan Raga', 'Titan Raga Viva', 'Titan Raga Power Women',
    'Titan Workwear', 'Titan Octane', 'Titan Automated', 'Titan Chronograph',
    'Titan Skeleton', 'Titan Maritime', 'Titan Grandmaster', 'Titan Stellar',
    'Titan Avant',
  ],
  Fastrack: [
    'Fastrack Reflex', 'Reflex VOX', 'Reflex Beat', 'Reflex Play',
    'Fastrack Analog', 'Fastrack Stunners', 'Fastrack Tees', 'Fastrack Upside Down',
    'Fastrack Economy', 'Fastrack Minimal', 'Fastrack Rugged',
  ],
  'Daniel Wellington': ['Classic Petite', 'Classic Sheffield', 'Classic Cambridge', 'Iconic Link', 'Quadro', 'Petite Dover'],
  'Michael Kors': ['MK Runway', 'MK Parker', 'MK Lexington', 'MK Slim Runway', 'MK Emery', 'MK Bradshaw'],
  Oris: [
    'Big Crown Pointer Date', 'Big Crown ProPilot', 'Aquis Date', 'Aquis GMT',
    'Divers Sixty-Five', 'ProPilot X', 'Artelier', 'Rectangular',
  ],
  Hamilton: [
    'Khaki Field Mechanical', 'Khaki Field Auto', 'Khaki Aviation',
    'Khaki Navy Scuba', 'Jazzmaster', 'Ventura', 'Intra-Matic', 'Pilot Pioneer',
  ],
  Mido: ['Multifort', 'Ocean Star', 'Commander', 'Baroncelli', 'Rainflower'],
  Certina: ['DS Action', 'DS Podium', 'DS-1', 'DS-2', 'DS8'],
  'Franck Muller': ['Vanguard', 'Conquistador', 'Casablanca', 'Long Island', 'Crazy Hours', 'Master Square'],
  Hublot: [
    'Big Bang', 'Big Bang Unico', 'Classic Fusion', 'Spirit of Big Bang',
    'MP-11', 'Square Bang',
  ],
  Panerai: [
    'Luminor Base', 'Luminor Marina', 'Luminor GMT', 'Luminor Due',
    'Submersible', 'Radiomir', 'Radiomir California',
  ],
  IWC: [
    'Portugieser Chronograph', 'Portugieser Automatic', 'Pilot\'s Chronograph',
    'Big Pilot', 'Big Pilot 43', 'Portofino', 'Aquatimer', 'Ingenieur',
    'Da Vinci',
  ],
  Breitling: [
    'Navitimer B01', 'Navitimer 1', 'Chronomat', 'Superocean',
    'Superocean Heritage', 'Avenger', 'Premier', 'Endurance Pro',
  ],
  Zenith: ['El Primero Chronomaster', 'El Primero 3600', 'Defy', 'Defy Skyline', 'Pilot', 'Chronomaster Sport'],
  'Ulysse Nardin': ['Marine', 'Diver', 'Freak', 'Blast', 'Executive'],
  'Girard-Perregaux': ['Laureato', 'Bridges', '1966', 'Vintage 1945'],
  Chopard: ['Happy Sport', 'Happy Diamonds', 'Mille Miglia', 'Alpine Eagle', 'L.U.C'],
  Piaget: ['Polo', 'Polo Date', 'Altiplano', 'Possession', 'Limelight'],
  'Bell & Ross': ['BR 03', 'BR 05', 'BR V1', 'BR V2', 'BR-X1'],
  'H. Moser & Cie': ['Endeavour', 'Pioneer', 'Streamliner', 'Venturer'],
  'Jaeger-LeCoultre': ['Reverso Classic', 'Reverso Tribute', 'Reverso Duoface', 'Master Ultra Thin', 'Master Calendar', 'Polaris Date'],
  'A. Lange & Söhne': ['Lange 1 Moon Phase', 'Saxonia Thin', '1815', 'Cabaret'],
  Breguet: ['Classique 5177', 'Marine 5517', 'Type XX Aeronavale', 'Tradition 7057'],
  Blancpain: ['Fifty Fathoms Bathyscaphe', 'Villeret Ultraplate', 'Air Command'],
};

// Brands that also trade in India but had no catalogue entry yet.
const WATCH_NEW_BRANDS: Record<string, string[]> = {
  HMT: [
    'Janata', 'Janata Automatic', 'Pilot', 'Jawahar', 'Sona', 'Kohinoor',
    'Rajkumar', 'Vijay', 'Tareeq', 'Chinar', 'Akash', 'Braille', 'White Dial',
  ],
  Sonata: ['Analog', 'Chronograph', 'Digital', 'Solar', 'Gold Edition', 'Super Fibre'],
  Timex: [
    'Expedition', 'Expedition Scout', 'Weekender', 'Weekender Chronograph',
    'Ironman', 'Ironman Classic', 'Easy Reader', 'Marlin', 'Q Timex',
    'Waterbury', 'Fairfield', 'Metropolitan',
  ],
  Swatch: ['Big Bold', 'Irony', 'Skin', 'Sistem51', 'Flik Flak', 'Originals', 'Moonswatch'],
  Alba: ['Active', 'Fashion', 'Quartz', 'Automatic', 'Solar'],
  Guess: ['W1161G', 'Rigby', 'Fleet', 'Phoenix', 'Limelight', 'G Twist'],
  'Tommy Hilfiger': ['Multifunction', 'Bexley', 'Trent', 'James', 'Sophisticated Sport', 'Larson'],
  Diesel: ['Mega Chief', 'Big Daddy', 'Mr Daddy', 'Chief', 'Griffed', 'Badass'],
  'Armani Exchange': ['Outerbanks', 'Hampton', 'Nico', 'Cayde'],
  'Emporio Armani': ['Luigi', 'Renato', 'Gianni T-Bar', 'Classic'],
  Police: ['Tarpoon', 'Pewter', 'Sangin', 'Combustion'],
  Maxima: ['Analog', 'Chronograph', 'Titanium', 'Couple Set'],
  Ajanta: ['Quartz', 'Digital', 'Gents', 'Ladies'],
  'Q&Q': ['Analog', 'Digital', 'Solar'],
  Lorus: ['Quartz', 'Sports', 'Digital'],
  Movado: ['Museum Classic', 'Bold', 'Series 800', 'Heritage'],
  Bulova: ['Accutron', 'Lunar Pilot', 'Marine Star', 'Curv', 'Precisionist'],
  'Hugo Boss': ['Pioneer', 'Distinct', 'Grand Prix', 'Aeroliner'],
  'Calvin Klein': ['Minimal', 'City', 'Modernist', 'Achieve'],
  Coach: ['Kent', 'Charter', 'Cary', 'Broome'],
  'Baume & Mercier': ['Clifton', 'Hampton', 'Riviera', 'Classima'],
  Bremont: ['Supermarine', 'Alt1-C', 'S300', 'MB Savanna'],
  Ball: ['Engineer Hydrocarbon', 'Fireman', 'Trainmaster'],
  Doxa: ['Sub 200', 'Sub 300', 'Sub 600T'],
  Squale: ['1521', '50 Atmos', 'Sub-39'],
  Yema: ['Navygraf', 'Superman', 'Rallygraf'],
  Venezianico: ['Nereide', 'Redentore', 'Arsenale'],
  'Unimatic': ['Modello Uno', 'Modello Due', 'Modello Quattro'],
  'Mondaine': ['Evo', 'Official Swiss Railways', 'Helvetica'],
  Braun: ['BN0021', 'BN0032', 'AW50', 'Classic'],
  Zeppelin: ['LZ127 Graf Zeppelin', 'Hindenburg', 'Night Cruise'],
  'Laco': ['Pilot Augsburg', 'Pilot Aachen', 'Pilot Leipzig'],
  Stowa: ['Flieger', 'Marine', 'Antea'],
  Damasko: ['DA36', 'DA38', 'DS30'],
  Eterna: ['KonTiki', 'Matic', 'Adventic'],
  Vulcain: ['Cricket', 'Nautical', 'Skindiver'],
  Hermès: ['Cape Cod', 'Heure H', 'H08', 'Slim d\'Hermès'],
  Chanel: ['J12', 'Première', 'Boy.Friend', 'Code Coco'],
  'Louis Vuitton': ['Tambour', 'Tambour Street Diver', 'Escale'],
  Gucci: ['G-Timeless', 'Dive', 'Grip', 'Interlocking'],
  Versace: ['Medusa', 'V-Race', 'Hellenyium'],
  Dior: ['La D de Dior', 'Dior Grand Bal', 'Chiffre Rouge'],
};

// A–Z, so the long brand list is easy to scan and type into.
export const WATCH_BRAND_OPTIONS = Array.from(
  new Set([...Object.keys(WATCH_CATALOG), ...Object.keys(WATCH_NEW_BRANDS)])
).sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }));

/** The "not listed" entry every dropdown offers, which opens a free-text box. */
export const WATCH_OTHER = 'Other';

// Models are handed out A–Z as well, so the shorter dropdown is just as easy
// to scan as the brand list.
export const getWatchModels = (brand: string): string[] =>
  Array.from(
    new Set([
      ...(WATCH_CATALOG[brand] ?? []),
      ...(WATCH_EXTRA[brand] ?? []),
      ...(WATCH_NEW_BRANDS[brand] ?? []),
    ])
  ).sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }));
