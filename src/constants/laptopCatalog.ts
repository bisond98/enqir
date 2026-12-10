// Laptop catalogue for the post-enquiry description step.
//
// Brand -> every model that brand sells/sold in India -> the storage sizes that
// model came in. Processors hang off the brand (Apple M-series, Intel / AMD /
// Snapdragon for the Windows brands). Each dropdown ends with an "Other" entry
// that unlocks a free-text box, so a model, chip or size that is not listed can
// still be recorded instead of being lost.
//
// Shared storage ladders keep the data honest without repeating 20 arrays:
// entry-level, mainstream, ultrabook, gaming/creator and Apple's tiers.

export interface LaptopModelEntry {
  name: string;
  storage: string[];
}

export interface LaptopBrandEntry {
  processors: string[];
  models: LaptopModelEntry[];
}

// ---- storage ladders -------------------------------------------------------
const S_ENTRY = ['128 GB', '256 GB', '512 GB', '1 TB'];
const S_MAINSTREAM = ['256 GB', '512 GB', '1 TB', '2 TB'];
const S_ULTRABOOK = ['256 GB', '512 GB', '1 TB', '2 TB', '4 TB'];
const S_GAMING = ['256 GB', '512 GB', '1 TB', '2 TB', '4 TB'];
const S_CREATOR = ['512 GB', '1 TB', '2 TB', '4 TB', '8 TB'];
const S_MAC_AIR = ['256 GB', '512 GB', '1 TB', '2 TB', '4 TB'];
const S_MAC_PRO = ['512 GB', '1 TB', '2 TB', '4 TB', '8 TB'];
const S_ALL = ['128 GB', '256 GB', '512 GB', '1 TB', '2 TB', '4 TB', '8 TB'];

// ---- processor pools -------------------------------------------------------
const INTEL_CORE = ['Intel Core i3', 'Intel Core i5', 'Intel Core i7', 'Intel Core i9'];
const INTEL_BY_GEN = [
  '10th Gen Intel Core i5', '10th Gen Intel Core i7',
  '11th Gen Intel Core i3', '11th Gen Intel Core i5', '11th Gen Intel Core i7',
  '12th Gen Intel Core i3', '12th Gen Intel Core i5', '12th Gen Intel Core i7', '12th Gen Intel Core i9',
  '13th Gen Intel Core i5', '13th Gen Intel Core i7', '13th Gen Intel Core i9',
  '14th Gen Intel Core i5', '14th Gen Intel Core i7', '14th Gen Intel Core i9',
];
const INTEL_ULTRA = ['Intel Core Ultra 5', 'Intel Core Ultra 7', 'Intel Core Ultra 9'];
const AMD = [
  'AMD Ryzen 3', 'AMD Ryzen 5', 'AMD Ryzen 7', 'AMD Ryzen 9',
  'AMD Ryzen 5 5000 Series', 'AMD Ryzen 7 5000 Series',
  'AMD Ryzen 5 7000 Series', 'AMD Ryzen 7 7000 Series', 'AMD Ryzen 9 7000 Series',
  'AMD Ryzen AI 5', 'AMD Ryzen AI 7', 'AMD Ryzen AI 9',
];
const SNAPDRAGON = ['Snapdragon X Plus', 'Snapdragon X Elite', 'Snapdragon X X1P-42-100'];
const APPLE_SILICON = [
  'Apple M1', 'Apple M1 Pro', 'Apple M1 Max',
  'Apple M2', 'Apple M2 Pro', 'Apple M2 Max',
  'Apple M3', 'Apple M3 Pro', 'Apple M3 Max',
  'Apple M4', 'Apple M4 Pro', 'Apple M4 Max',
  'Apple M5',
];

const uniq = (list: string[]) => Array.from(new Set(list));
const windowsChips = uniq([...INTEL_CORE, ...INTEL_BY_GEN, ...INTEL_ULTRA, ...AMD, ...SNAPDRAGON]);

export const LAPTOP_CATALOG: Record<string, LaptopBrandEntry> = {
  Apple: {
    processors: APPLE_SILICON,
    models: [
      { name: 'MacBook Air 13" (M1)', storage: S_MAC_AIR },
      { name: 'MacBook Air 13" (M2)', storage: S_MAC_AIR },
      { name: 'MacBook Air 13" (M3)', storage: S_MAC_AIR },
      { name: 'MacBook Air 13" (M4)', storage: S_MAC_AIR },
      { name: 'MacBook Air 15" (M2)', storage: S_MAC_AIR },
      { name: 'MacBook Air 15" (M3)', storage: S_MAC_AIR },
      { name: 'MacBook Air 15" (M4)', storage: S_MAC_AIR },
      { name: 'MacBook Pro 13" (M1)', storage: S_MAC_AIR },
      { name: 'MacBook Pro 13" (M2)', storage: S_MAC_AIR },
      { name: 'MacBook Pro 14" (M1 Pro)', storage: S_MAC_PRO },
      { name: 'MacBook Pro 14" (M2 Pro)', storage: S_MAC_PRO },
      { name: 'MacBook Pro 14" (M3)', storage: S_MAC_PRO },
      { name: 'MacBook Pro 14" (M3 Pro)', storage: S_MAC_PRO },
      { name: 'MacBook Pro 14" (M4)', storage: S_MAC_PRO },
      { name: 'MacBook Pro 14" (M4 Pro)', storage: S_MAC_PRO },
      { name: 'MacBook Pro 14" (M5)', storage: S_MAC_PRO },
      { name: 'MacBook Pro 16" (M1 Pro)', storage: S_MAC_PRO },
      { name: 'MacBook Pro 16" (M2 Pro)', storage: S_MAC_PRO },
      { name: 'MacBook Pro 16" (M3 Pro)', storage: S_MAC_PRO },
      { name: 'MacBook Pro 16" (M4 Pro)', storage: S_MAC_PRO },
      { name: 'MacBook Pro 16" (M4 Max)', storage: S_MAC_PRO },
      { name: 'MacBook Pro 16" (M5)', storage: S_MAC_PRO },
    ],
  },
  Dell: {
    processors: windowsChips,
    models: [
      { name: 'Inspiron 14', storage: S_MAINSTREAM },
      { name: 'Inspiron 14 Plus', storage: S_ULTRABOOK },
      { name: 'Inspiron 15', storage: S_MAINSTREAM },
      { name: 'Inspiron 16', storage: S_MAINSTREAM },
      { name: 'Inspiron 3520', storage: S_ENTRY },
      { name: 'Vostro 14', storage: S_MAINSTREAM },
      { name: 'Vostro 15', storage: S_MAINSTREAM },
      { name: 'Vostro 16', storage: S_MAINSTREAM },
      { name: 'Latitude 3440', storage: S_MAINSTREAM },
      { name: 'Latitude 5440', storage: S_ULTRABOOK },
      { name: 'Latitude 7440', storage: S_ULTRABOOK },
      { name: 'Latitude 9440', storage: S_ULTRABOOK },
      { name: 'Precision 3480', storage: S_CREATOR },
      { name: 'Precision 5480', storage: S_CREATOR },
      { name: 'XPS 13', storage: S_ULTRABOOK },
      { name: 'XPS 13 Plus', storage: S_ULTRABOOK },
      { name: 'XPS 14', storage: S_ULTRABOOK },
      { name: 'XPS 15', storage: S_CREATOR },
      { name: 'XPS 16', storage: S_CREATOR },
      { name: 'G15', storage: S_GAMING },
      { name: 'G16', storage: S_GAMING },
    ],
  },
  HP: {
    processors: windowsChips,
    models: [
      { name: 'HP 14', storage: S_ENTRY },
      { name: 'HP 15', storage: S_MAINSTREAM },
      { name: 'HP 17', storage: S_MAINSTREAM },
      { name: 'Pavilion 14', storage: S_MAINSTREAM },
      { name: 'Pavilion 15', storage: S_MAINSTREAM },
      { name: 'Pavilion Plus 14', storage: S_ULTRABOOK },
      { name: 'Pavilion x360 14', storage: S_MAINSTREAM },
      { name: 'Envy 14', storage: S_ULTRABOOK },
      { name: 'Envy x360 14', storage: S_ULTRABOOK },
      { name: 'Envy x360 15', storage: S_ULTRABOOK },
      { name: 'Spectre x360 13', storage: S_ULTRABOOK },
      { name: 'Spectre x360 14', storage: S_ULTRABOOK },
      { name: 'Spectre x360 16', storage: S_CREATOR },
      { name: 'ProBook 440', storage: S_MAINSTREAM },
      { name: 'ProBook 450', storage: S_MAINSTREAM },
      { name: 'EliteBook 840', storage: S_ULTRABOOK },
      { name: 'ZBook Firefly 14', storage: S_CREATOR },
      { name: 'Victus 15', storage: S_GAMING },
      { name: 'Victus 16', storage: S_GAMING },
      { name: 'Omen 16', storage: S_GAMING },
      { name: 'Omen Transcend 14', storage: S_GAMING },
    ],
  },
  Lenovo: {
    processors: windowsChips,
    models: [
      { name: 'IdeaPad 1', storage: S_ENTRY },
      { name: 'IdeaPad 3', storage: S_MAINSTREAM },
      { name: 'IdeaPad Slim 3', storage: S_MAINSTREAM },
      { name: 'IdeaPad Slim 5', storage: S_MAINSTREAM },
      { name: 'IdeaPad Slim 5x', storage: S_ULTRABOOK },
      { name: 'IdeaPad Gaming 3', storage: S_GAMING },
      { name: 'IdeaPad Pro 5', storage: S_GAMING },
      { name: 'ThinkBook 14', storage: S_MAINSTREAM },
      { name: 'ThinkBook 15', storage: S_MAINSTREAM },
      { name: 'ThinkPad E14', storage: S_MAINSTREAM },
      { name: 'ThinkPad E15', storage: S_MAINSTREAM },
      { name: 'ThinkPad L14', storage: S_MAINSTREAM },
      { name: 'ThinkPad T14', storage: S_ULTRABOOK },
      { name: 'ThinkPad T14s', storage: S_ULTRABOOK },
      { name: 'ThinkPad X1 Carbon', storage: S_ULTRABOOK },
      { name: 'Yoga Slim 6', storage: S_MAINSTREAM },
      { name: 'Yoga Slim 7', storage: S_ULTRABOOK },
      { name: 'Yoga Slim 7x', storage: S_ULTRABOOK },
      { name: 'Yoga 7i', storage: S_ULTRABOOK },
      { name: 'Yoga Pro 7', storage: S_CREATOR },
      { name: 'LOQ 15', storage: S_GAMING },
      { name: 'Legion 5', storage: S_GAMING },
      { name: 'Legion 5 Pro', storage: S_GAMING },
      { name: 'Legion Slim 5', storage: S_GAMING },
      { name: 'Legion Pro 5', storage: S_GAMING },
      { name: 'Legion 7', storage: S_CREATOR },
      { name: 'Legion Pro 7', storage: S_CREATOR },
    ],
  },
  Asus: {
    processors: windowsChips,
    models: [
      { name: 'VivoBook 14', storage: S_MAINSTREAM },
      { name: 'VivoBook 15', storage: S_MAINSTREAM },
      { name: 'VivoBook 16', storage: S_MAINSTREAM },
      { name: 'VivoBook S 14', storage: S_ULTRABOOK },
      { name: 'VivoBook S 15', storage: S_ULTRABOOK },
      { name: 'VivoBook Pro 15', storage: S_CREATOR },
      { name: 'VivoBook Pro 16X', storage: S_CREATOR },
      { name: 'Zenbook 13', storage: S_ULTRABOOK },
      { name: 'Zenbook 14', storage: S_ULTRABOOK },
      { name: 'Zenbook 14 OLED', storage: S_ULTRABOOK },
      { name: 'Zenbook 14X OLED', storage: S_ULTRABOOK },
      { name: 'Zenbook S 13 OLED', storage: S_ULTRABOOK },
      { name: 'Zenbook S 14', storage: S_ULTRABOOK },
      { name: 'Zenbook Duo', storage: S_ULTRABOOK },
      { name: 'ExpertBook B1', storage: S_MAINSTREAM },
      { name: 'ExpertBook B9', storage: S_ULTRABOOK },
      { name: 'ProArt Studiobook 16', storage: S_CREATOR },
      { name: 'TUF Gaming F15', storage: S_GAMING },
      { name: 'TUF Gaming F17', storage: S_GAMING },
      { name: 'TUF Gaming A15', storage: S_GAMING },
      { name: 'TUF Gaming A16', storage: S_GAMING },
      { name: 'ROG Strix G16', storage: S_GAMING },
      { name: 'ROG Strix G17', storage: S_GAMING },
      { name: 'ROG Strix Scar 16', storage: S_CREATOR },
      { name: 'ROG Zephyrus G14', storage: S_GAMING },
      { name: 'ROG Zephyrus G16', storage: S_GAMING },
      { name: 'ROG Zephyrus M16', storage: S_GAMING },
      { name: 'ROG Flow X13', storage: S_ULTRABOOK },
      { name: 'ROG Flow Z13', storage: S_ULTRABOOK },
    ],
  },
  Acer: {
    processors: uniq([...INTEL_CORE, ...INTEL_BY_GEN, ...INTEL_ULTRA, ...AMD]),
    models: [
      { name: 'Aspire 3', storage: S_ENTRY },
      { name: 'Aspire 5', storage: S_MAINSTREAM },
      { name: 'Aspire 7', storage: S_MAINSTREAM },
      { name: 'Aspire Lite', storage: S_MAINSTREAM },
      { name: 'Aspire Vero', storage: S_MAINSTREAM },
      { name: 'Swift 3', storage: S_MAINSTREAM },
      { name: 'Swift 5', storage: S_ULTRABOOK },
      { name: 'Swift Go 14', storage: S_ULTRABOOK },
      { name: 'Swift X 14', storage: S_CREATOR },
      { name: 'TravelMate P2', storage: S_MAINSTREAM },
      { name: 'TravelMate P4', storage: S_ULTRABOOK },
      { name: 'Extensa 15', storage: S_ENTRY },
      { name: 'Nitro V 15', storage: S_GAMING },
      { name: 'Nitro V 16', storage: S_GAMING },
      { name: 'Nitro 5', storage: S_GAMING },
      { name: 'Nitro 16', storage: S_GAMING },
      { name: 'Predator Helios Neo 16', storage: S_CREATOR },
      { name: 'Predator Helios 16', storage: S_CREATOR },
      { name: 'Predator Helios 18', storage: S_CREATOR },
      { name: 'Predator Triton 14', storage: S_CREATOR },
    ],
  },
  MSI: {
    processors: uniq([...INTEL_CORE, ...INTEL_BY_GEN, ...INTEL_ULTRA, ...AMD]),
    models: [
      { name: 'Modern 14', storage: S_MAINSTREAM },
      { name: 'Modern 15', storage: S_MAINSTREAM },
      { name: 'Prestige 14', storage: S_ULTRABOOK },
      { name: 'Prestige 16', storage: S_ULTRABOOK },
      { name: 'Summit E14', storage: S_ULTRABOOK },
      { name: 'Thin 15', storage: S_GAMING },
      { name: 'Thin GF63', storage: S_GAMING },
      { name: 'Katana 15', storage: S_GAMING },
      { name: 'Katana 17', storage: S_GAMING },
      { name: 'Cyborg 15', storage: S_GAMING },
      { name: 'Sword 16', storage: S_GAMING },
      { name: 'Sword 17', storage: S_GAMING },
      { name: 'Crosshair 16', storage: S_GAMING },
      { name: 'Pulse 15', storage: S_GAMING },
      { name: 'Pulse 17', storage: S_GAMING },
      { name: 'Vector 16', storage: S_CREATOR },
      { name: 'Stealth 14', storage: S_GAMING },
      { name: 'Stealth 16', storage: S_CREATOR },
      { name: 'Raider GE68', storage: S_CREATOR },
      { name: 'Raider GE78', storage: S_CREATOR },
      { name: 'Titan 18', storage: S_CREATOR },
    ],
  },
  'Microsoft Surface': {
    processors: uniq([...SNAPDRAGON, ...INTEL_ULTRA, 'Intel Core i5', 'Intel Core i7']),
    models: [
      { name: 'Surface Laptop Go 2', storage: ['128 GB', '256 GB'] },
      { name: 'Surface Laptop Go 3', storage: ['128 GB', '256 GB'] },
      { name: 'Surface Laptop 4', storage: S_ULTRABOOK },
      { name: 'Surface Laptop 5', storage: S_ULTRABOOK },
      { name: 'Surface Laptop 6', storage: S_ULTRABOOK },
      { name: 'Surface Laptop 7', storage: S_ULTRABOOK },
      { name: 'Surface Laptop Studio', storage: S_CREATOR },
      { name: 'Surface Laptop Studio 2', storage: S_CREATOR },
    ],
  },
  Samsung: {
    processors: uniq([...SNAPDRAGON, ...INTEL_ULTRA, 'Intel Core i5', 'Intel Core i7']),
    models: [
      { name: 'Galaxy Book Go', storage: ['128 GB'] },
      { name: 'Galaxy Book 2', storage: S_MAINSTREAM },
      { name: 'Galaxy Book 2 Pro', storage: S_ULTRABOOK },
      { name: 'Galaxy Book 3', storage: S_MAINSTREAM },
      { name: 'Galaxy Book 3 Pro', storage: S_ULTRABOOK },
      { name: 'Galaxy Book 3 Ultra', storage: S_CREATOR },
      { name: 'Galaxy Book 4', storage: S_MAINSTREAM },
      { name: 'Galaxy Book 4 Pro', storage: S_ULTRABOOK },
      { name: 'Galaxy Book 4 Ultra', storage: S_CREATOR },
      { name: 'Galaxy Book 4 Edge', storage: S_ULTRABOOK },
      { name: 'Galaxy Book 5 Pro', storage: S_ULTRABOOK },
    ],
  },
  Xiaomi: {
    processors: uniq(['Intel Core i5', 'Intel Core i7', 'Intel Core Ultra 5', 'Intel Core Ultra 7', ...AMD]),
    models: [
      { name: 'RedmiBook 15', storage: S_MAINSTREAM },
      { name: 'RedmiBook 15 Pro', storage: S_MAINSTREAM },
      { name: 'RedmiBook Pro 14', storage: S_ULTRABOOK },
      { name: 'RedmiBook Pro 15', storage: S_ULTRABOOK },
      { name: 'Mi Notebook 14', storage: S_MAINSTREAM },
      { name: 'Mi Notebook Ultra', storage: S_ULTRABOOK },
      { name: 'Mi Notebook Pro', storage: S_ULTRABOOK },
      { name: 'Xiaomi Book Pro 14', storage: S_ULTRABOOK },
    ],
  },
  Infinix: {
    processors: uniq([...INTEL_CORE, ...AMD]),
    models: [
      { name: 'INBook X1', storage: S_MAINSTREAM },
      { name: 'INBook X1 Slim', storage: S_MAINSTREAM },
      { name: 'INBook X2', storage: S_MAINSTREAM },
      { name: 'INBook Y1 Plus', storage: S_MAINSTREAM },
      { name: 'INBook Y1 Pro', storage: S_MAINSTREAM },
      { name: 'Zero Book', storage: S_ULTRABOOK },
      { name: 'Zero Book Ultra', storage: S_ULTRABOOK },
    ],
  },
  Alienware: {
    processors: uniq([...INTEL_CORE, ...INTEL_ULTRA, ...AMD]),
    models: [
      { name: 'm15 R7', storage: S_GAMING },
      { name: 'm16', storage: S_CREATOR },
      { name: 'm16 R2', storage: S_CREATOR },
      { name: 'm18', storage: S_CREATOR },
      { name: 'x14', storage: S_GAMING },
      { name: 'x16', storage: S_CREATOR },
      { name: 'Area-51m', storage: S_CREATOR },
    ],
  },
  Razer: {
    processors: uniq([...INTEL_CORE, ...INTEL_ULTRA, ...AMD]),
    models: [
      { name: 'Blade 14', storage: S_GAMING },
      { name: 'Blade 15', storage: S_GAMING },
      { name: 'Blade 16', storage: S_CREATOR },
      { name: 'Blade 17', storage: S_CREATOR },
      { name: 'Blade 18', storage: S_CREATOR },
    ],
  },
  // ---- Marques that left India but are still traded used ----
  LG: {
    processors: uniq([...INTEL_CORE, ...AMD]),
    models: [
      { name: 'Gram 14', storage: S_ULTRABOOK },
      { name: 'Gram 16', storage: S_ULTRABOOK },
      { name: 'Gram 17', storage: S_ULTRABOOK },
      { name: 'Gram SuperSlim', storage: S_ULTRABOOK },
      { name: 'Ultra PC', storage: S_MAINSTREAM },
    ],
  },
  Huawei: {
    processors: uniq([...INTEL_CORE, ...AMD]),
    models: [
      { name: 'MateBook D 14', storage: S_MAINSTREAM },
      { name: 'MateBook D 15', storage: S_MAINSTREAM },
      { name: 'MateBook 13', storage: S_ULTRABOOK },
      { name: 'MateBook 14', storage: S_ULTRABOOK },
      { name: 'MateBook X Pro', storage: S_ULTRABOOK },
    ],
  },
  Toshiba: {
    processors: uniq([...INTEL_CORE, ...AMD]),
    models: [
      { name: 'Satellite C50', storage: S_ENTRY },
      { name: 'Satellite L50', storage: S_MAINSTREAM },
      { name: 'Satellite P50', storage: S_MAINSTREAM },
      { name: 'Satellite Pro', storage: S_MAINSTREAM },
      { name: 'Portégé X30', storage: S_ULTRABOOK },
      { name: 'Tecra A50', storage: S_MAINSTREAM },
    ],
  },
  Sony: {
    processors: uniq([...INTEL_CORE]),
    models: [
      { name: 'VAIO E Series', storage: S_MAINSTREAM },
      { name: 'VAIO S Series', storage: S_MAINSTREAM },
      { name: 'VAIO T Series', storage: S_MAINSTREAM },
      { name: 'VAIO Fit', storage: S_MAINSTREAM },
      { name: 'VAIO Pro 13', storage: S_ULTRABOOK },
      { name: 'VAIO Z', storage: S_ULTRABOOK },
    ],
  },
  Compaq: {
    processors: uniq([...INTEL_CORE, ...AMD]),
    models: [
      { name: 'Presario CQ40', storage: S_ENTRY },
      { name: 'Presario CQ42', storage: S_ENTRY },
      { name: 'Presario V3000', storage: S_ENTRY },
      { name: 'Presario CQ61', storage: S_ENTRY },
      { name: 'CQ56', storage: S_ENTRY },
    ],
  },
  HCL: {
    processors: uniq([...INTEL_CORE]),
    models: [
      { name: 'Me PC', storage: S_ENTRY },
      { name: 'Leaptop', storage: S_ENTRY },
      { name: 'ME 1015', storage: S_ENTRY },
      { name: 'AE1V', storage: S_ENTRY },
    ],
  },
  Micromax: {
    processors: uniq([...INTEL_CORE]),
    models: [
      { name: 'Ignite', storage: S_ENTRY },
      { name: 'Alpha', storage: S_ENTRY },
      { name: 'Blade', storage: S_ENTRY },
      { name: 'Canvas Lapbook', storage: S_ENTRY },
    ],
  },
  iBall: {
    processors: uniq([...INTEL_CORE]),
    models: [
      { name: 'Netbook', storage: S_ENTRY },
      { name: 'Marvel', storage: S_ENTRY },
      { name: 'CompBook', storage: S_ENTRY },
      { name: 'Aerobook', storage: S_ENTRY },
    ],
  },
  Nokia: {
    processors: uniq([...INTEL_CORE]),
    models: [{ name: 'PureBook X14', storage: S_ULTRABOOK }],
  },
  Fujitsu: {
    processors: uniq([...INTEL_CORE]),
    models: [
      { name: 'Lifebook A Series', storage: S_MAINSTREAM },
      { name: 'Lifebook E Series', storage: S_MAINSTREAM },
      { name: 'Lifebook U Series', storage: S_ULTRABOOK },
    ],
  },
  Other: {
    processors: uniq([...APPLE_SILICON, ...windowsChips]),
    models: [{ name: 'Other model', storage: S_ALL }],
  },
};

// Older models still traded used, and the editions sold here. Joined per brand
// when the Model dropdown is built.
const LAPTOP_EXTRA: Record<string, LaptopModelEntry[]> = {
  Apple: [
    { name: 'MacBook Air 11" (2015)', storage: ['128 GB', '256 GB', '512 GB'] },
    { name: 'MacBook Air 13" (2017)', storage: ['128 GB', '256 GB', '512 GB'] },
    { name: 'MacBook Air 13" (2018)', storage: ['128 GB', '256 GB', '512 GB'] },
    { name: 'MacBook Air 13" (2019)', storage: ['128 GB', '256 GB', '512 GB', '1 TB'] },
    { name: 'MacBook Air 13" (2020 Intel)', storage: ['256 GB', '512 GB', '1 TB', '2 TB'] },
    { name: 'MacBook Pro 13" (2015)', storage: ['128 GB', '256 GB', '512 GB', '1 TB'] },
    { name: 'MacBook Pro 13" (2017)', storage: ['128 GB', '256 GB', '512 GB', '1 TB'] },
    { name: 'MacBook Pro 13" (2019)', storage: ['128 GB', '256 GB', '512 GB', '1 TB', '2 TB'] },
    { name: 'MacBook Pro 13" (2020 Intel)', storage: ['256 GB', '512 GB', '1 TB', '2 TB'] },
    { name: 'MacBook Pro 15" (2015)', storage: ['256 GB', '512 GB', '1 TB'] },
    { name: 'MacBook Pro 15" (2017)', storage: ['256 GB', '512 GB', '1 TB', '2 TB'] },
    { name: 'MacBook Pro 15" (2019)', storage: ['256 GB', '512 GB', '1 TB', '2 TB', '4 TB'] },
    { name: 'MacBook Pro 16" (2019 Intel)', storage: S_MAC_PRO },
    { name: 'MacBook 12" (2015)', storage: ['256 GB', '512 GB'] },
    { name: 'MacBook 12" (2017)', storage: ['256 GB', '512 GB'] },
  ],
  Dell: [
    { name: 'Inspiron 14 5000', storage: S_MAINSTREAM },
    { name: 'Inspiron 15 3000', storage: S_ENTRY },
    { name: 'Inspiron 15 5000', storage: S_MAINSTREAM },
    { name: 'Inspiron 15 7000', storage: S_MAINSTREAM },
    { name: 'Vostro 3400', storage: S_ENTRY },
    { name: 'Vostro 3500', storage: S_ENTRY },
    { name: 'Latitude 3400', storage: S_MAINSTREAM },
    { name: 'Latitude 5400', storage: S_MAINSTREAM },
    { name: 'Latitude 7400', storage: S_ULTRABOOK },
    { name: 'Precision 3560', storage: S_CREATOR },
    { name: 'Precision 5560', storage: S_CREATOR },
    { name: 'XPS 13 9310', storage: S_ULTRABOOK },
    { name: 'XPS 15 9500', storage: S_CREATOR },
    { name: 'XPS 17', storage: S_CREATOR },
    { name: 'G3 15', storage: S_GAMING },
    { name: 'G5 15', storage: S_GAMING },
    { name: 'G7 15', storage: S_GAMING },
  ],
  HP: [
    { name: 'HP 240', storage: S_ENTRY },
    { name: 'HP 245', storage: S_ENTRY },
    { name: 'Pavilion Gaming 15', storage: S_GAMING },
    { name: 'Pavilion x360 15', storage: S_MAINSTREAM },
    { name: 'Spectre 13', storage: S_ULTRABOOK },
    { name: 'Spectre x360 13 (2018)', storage: S_ULTRABOOK },
    { name: 'EliteBook 830 G8', storage: S_ULTRABOOK },
    { name: 'EliteBook 840 G8', storage: S_ULTRABOOK },
    { name: 'ProBook 430 G8', storage: S_MAINSTREAM },
    { name: 'ProBook 440 G8', storage: S_MAINSTREAM },
    { name: 'Omen 15', storage: S_GAMING },
    { name: 'Omen 17', storage: S_CREATOR },
    { name: 'ZBook Studio', storage: S_CREATOR },
  ],
  Lenovo: [
    { name: 'IdeaPad 110', storage: S_ENTRY },
    { name: 'IdeaPad 130', storage: S_ENTRY },
    { name: 'IdeaPad 310', storage: S_MAINSTREAM },
    { name: 'IdeaPad 320', storage: S_MAINSTREAM },
    { name: 'IdeaPad 330', storage: S_MAINSTREAM },
    { name: 'IdeaPad 520', storage: S_MAINSTREAM },
    { name: 'IdeaPad 720', storage: S_ULTRABOOK },
    { name: 'Yoga 510', storage: S_MAINSTREAM },
    { name: 'Yoga 730', storage: S_ULTRABOOK },
    { name: 'ThinkPad X1 Yoga', storage: S_ULTRABOOK },
    { name: 'ThinkPad P15', storage: S_CREATOR },
    { name: 'Legion Y540', storage: S_GAMING },
    { name: 'Legion Y545', storage: S_GAMING },
    { name: 'Legion Y740', storage: S_CREATOR },
    { name: 'Legion 5i', storage: S_GAMING },
    { name: 'V15', storage: S_ENTRY },
    { name: 'V14', storage: S_ENTRY },
    { name: 'Chromebook', storage: S_ENTRY },
  ],
  Asus: [
    { name: 'VivoBook X515', storage: S_MAINSTREAM },
    { name: 'VivoBook X412', storage: S_MAINSTREAM },
    { name: 'VivoBook X512', storage: S_MAINSTREAM },
    { name: 'VivoBook X507', storage: S_MAINSTREAM },
    { name: 'VivoBook X441', storage: S_ENTRY },
    { name: 'VivoBook X540', storage: S_ENTRY },
    { name: 'VivoBook K14', storage: S_MAINSTREAM },
    { name: 'VivoBook K15', storage: S_MAINSTREAM },
    { name: 'ZenBook UX430', storage: S_ULTRABOOK },
    { name: 'ZenBook UX310', storage: S_ULTRABOOK },
    { name: 'TUF FX504', storage: S_GAMING },
    { name: 'TUF FX505', storage: S_GAMING },
    { name: 'TUF FX506', storage: S_GAMING },
    { name: 'ROG Strix G15', storage: S_GAMING },
    { name: 'ROG Strix G17', storage: S_GAMING },
    { name: 'ROG Strix Scar 15', storage: S_CREATOR },
    { name: 'ROG Strix Scar 17', storage: S_CREATOR },
    { name: 'ROG Zephyrus G15', storage: S_GAMING },
  ],
  Acer: [
    { name: 'Aspire ES1', storage: S_ENTRY },
    { name: 'Aspire E1', storage: S_ENTRY },
    { name: 'Aspire E5', storage: S_ENTRY },
    { name: 'Aspire E15', storage: S_ENTRY },
    { name: 'Aspire A315', storage: S_ENTRY },
    { name: 'Aspire A515', storage: S_MAINSTREAM },
    { name: 'Swift 1', storage: S_ENTRY },
    { name: 'Spin 3', storage: S_MAINSTREAM },
    { name: 'Spin 5', storage: S_ULTRABOOK },
    { name: 'Nitro 5 AN515', storage: S_GAMING },
    { name: 'Predator Helios 300', storage: S_GAMING },
    { name: 'Predator Triton 500', storage: S_CREATOR },
  ],
  MSI: [
    { name: 'GF63 Thin', storage: S_GAMING },
    { name: 'GL62', storage: S_GAMING },
    { name: 'GL65', storage: S_GAMING },
    { name: 'GP62', storage: S_GAMING },
    { name: 'GP65', storage: S_GAMING },
    { name: 'Bravo 15', storage: S_GAMING },
    { name: 'Alpha 15', storage: S_GAMING },
    { name: 'GS65 Stealth', storage: S_CREATOR },
    { name: 'GS75 Stealth', storage: S_CREATOR },
    { name: 'GE75 Raider', storage: S_CREATOR },
    { name: 'GE76 Raider', storage: S_CREATOR },
    { name: 'GT75 Titan', storage: S_CREATOR },
    { name: 'GT76 Titan', storage: S_CREATOR },
  ],
  'Microsoft Surface': [
    { name: 'Surface Laptop 3', storage: S_ULTRABOOK },
    { name: 'Surface Laptop SE', storage: ['64 GB', '128 GB'] },
    { name: 'Surface Book 2', storage: S_ULTRABOOK },
    { name: 'Surface Book 3', storage: S_CREATOR },
  ],
  Xiaomi: [
    { name: 'Mi Notebook 14 Horizon', storage: S_MAINSTREAM },
    { name: 'Mi Notebook 14 e-Learning', storage: S_ENTRY },
    { name: 'RedmiBook 15E', storage: S_ENTRY },
    { name: 'RedmiBook 14', storage: S_MAINSTREAM },
    { name: 'Xiaomi Book Air', storage: S_ULTRABOOK },
  ],
  Infinix: [
    { name: 'INBook X2 Slim', storage: S_MAINSTREAM },
    { name: 'INBook X3', storage: S_MAINSTREAM },
    { name: 'INBook Y2 Plus', storage: S_MAINSTREAM },
  ],
  Alienware: [
    { name: 'm15 R4', storage: S_GAMING },
    { name: 'm15 R6', storage: S_GAMING },
    { name: 'm17 R4', storage: S_CREATOR },
    { name: 'm17 R5', storage: S_CREATOR },
    { name: 'x15', storage: S_GAMING },
    { name: 'x17', storage: S_CREATOR },
    { name: 'Area-51m R2', storage: S_CREATOR },
  ],
  Razer: [
    { name: 'Blade Stealth 13', storage: S_GAMING },
    { name: 'Blade 15 Advanced', storage: S_GAMING },
    { name: 'Blade Pro 17', storage: S_CREATOR },
  ],
};

const allModels = (brand: string): LaptopModelEntry[] => [
  ...(LAPTOP_CATALOG[brand]?.models ?? []),
  ...(LAPTOP_EXTRA[brand] ?? []),
];

export const LAPTOP_BRAND_OPTIONS = Object.keys(LAPTOP_CATALOG);

/** The "not listed" entry every dropdown offers, which opens a free-text box. */
export const LAPTOP_OTHER = 'Other';

export const getLaptopModels = (brand: string): string[] =>
  Array.from(new Set(allModels(brand).map((m) => m.name)));

export const getLaptopProcessors = (brand: string): string[] =>
  LAPTOP_CATALOG[brand]?.processors ?? [];

/** Storage for one model; an unknown/custom model gets the brand's full ladder. */
export const getLaptopStorageOptions = (brand: string, model: string): string[] => {
  const exact = allModels(brand).find((m) => m.name === model);
  if (exact) return exact.storage;
  const all = allModels(brand).flatMap((m) => m.storage);
  return Array.from(new Set(all));
};
