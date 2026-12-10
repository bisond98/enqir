// Real commercial-vehicle models, keyed "Brand|Body type" — so the Vehicles
// variant field can offer actual model names ("Ecomet 1615", "Dost Strong",
// "Yodha 2.0") instead of generic wording. Anything missing here falls back to
// a free-text Variant box.

import { getCarModels } from './carCatalog';

export const VEHICLE_MODEL_OTHER = 'Other';

const VEHICLE_MODELS: Record<string, string[]> = {
  // ---- Ashok Leyland ----
  'Ashok Leyland|Truck': [
    'Ecomet 1015', 'Ecomet 1215', 'Ecomet 1615', 'Ecomet 2820', 'Boss 1920',
    'Boss 1215', '1616 IL', '2518 IL', 'Captain 2523', 'Dost Strong',
    'Bada Dost i2', 'Partner 6 Tyre', '3518 IL', 'U 3518', 'AVTR 2820',
    'AVTR 3520', 'AVTR 4120', 'AVTR 4825',
  ],
  'Ashok Leyland|Lorry': [
    'Ecomet 1215', 'Ecomet 1615', 'Boss 1920', '1616 IL', '2518 IL',
    'Partner 6 Tyre', 'AVTR 2820', '3518 IL',
  ],
  'Ashok Leyland|Pickup': ['Dost Strong', 'Dost+', 'Bada Dost i2', 'Bada Dost i4'],
  'Ashok Leyland|Mini Truck': ['Dost', 'Dost Strong', 'Bada Dost i4', 'Bada Dost i2'],
  'Ashok Leyland|Bus': [
    'Viking', 'Cheetah', 'Lynx', 'Janbus', 'Oyster', 'MiTR School Bus',
    '12M Falcon', 'Sunshine', 'Freedom', 'Viking BS6',
  ],
  'Ashok Leyland|School Bus': ['MiTR School Bus', 'Sunshine School Bus'],
  'Ashok Leyland|Tipper': [
    'Ecomet 1615 Tipper', 'Boss 1920 Tipper', 'Bada Dost Tipper',
    'AVTR 2825 Tipper', 'U 2523 Tipper',
  ],
  'Ashok Leyland|Tanker': ['Ecomet 1615 Tanker', 'Boss 1920 Tanker', 'AVTR 2820 Tanker'],
  'Ashok Leyland|Trailer': ['AVTR 4825', '3518 IL', 'U 4023'],
  'Ashok Leyland|Container Truck': ['AVTR 2820', 'Boss 1920', '1616 IL'],
  'Ashok Leyland|Flatbed': ['Ecomet 1615', 'AVTR 2820'],
  // ---- Tata ----
  'Tata|Truck': [
    'Ace Gold', 'Intra V30', 'LPT 1618', 'LPT 3118', 'Ultra 1918.T',
    'Signa 5530.S', 'Prima 4028.S', 'Prima 4928.S', 'LPT 709', 'LPT 1109',
    'LPT 2518', 'Signa 4225.T', 'Prima 2830.K', 'Ultra 1518.T',
  ],
  'Tata|Lorry': [
    'LPT 1618', 'LPT 3118', 'Ultra 1918.T', 'Signa 4225.T', 'Prima 4028.S',
    'LPT 2518', 'Signa 4825.T',
  ],
  'Tata|Pickup': [
    'Yodha 2.0', 'Yodha 1700', 'Xenon Yodha', 'Intra V30', 'Ace Gold Plus',
    'Yodha 1200', 'Xenon XT',
  ],
  'Tata|Mini Truck': [
    'Ace Gold', 'Ace Gold Plus', 'Intra V30', 'Intra V50', 'Ace EV',
    'Ace Gold CNG', 'Intra V30 CNG',
  ],
  'Tata|Tipper': [
    'Signa 2823.K', 'Prima 2830.K', 'Ultra 1518.T', 'Signa 1923.K',
    'Prima 3530.K', 'Signa 3530.K',
  ],
  'Tata|Tanker': ['LPT 1618 Tanker', 'Signa 4225.T Tanker', 'Prima 4028.S Tanker'],
  'Tata|Trailer': ['Signa 5530.S', 'Prima 4928.S', 'LPT 3118 Trailer', 'Signa 4825.T'],
  'Tata|Bus': [
    'Starbus', 'LP 909', 'Ultra EV', 'Magnus', 'Winger School Bus',
    'Starbus EV', 'Ultra Prime', 'LP 1512', 'LPO 1623',
  ],
  'Tata|School Bus': ['Winger School Bus', 'Starbus School Bus', 'LP 909 School Bus'],
  'Tata|Van': ['Winger', 'Magic', 'Winger 9-Seater', 'Magic Iris'],
  'Tata|Tempo': ['Ace Gold', 'Intra V30', 'Magic Iris'],
  'Tata|Container Truck': ['Signa 4225.T', 'Prima 4028.S', 'LPT 3118'],
  'Tata|Flatbed': ['LPT 1618', 'Ultra 1918.T'],
  'Tata|Ambulance': ['Winger Ambulance', 'Ace Ambulance'],
  // ---- Mahindra ----
  'Mahindra|Pickup': [
    'Bolero Maxx Pik-Up', 'Bolero Pik-Up', 'Jeeto Plus', 'Bolero City Pik-Up',
    'Bolero Maxitruck Plus', 'Imperio',
  ],
  'Mahindra|Mini Truck': [
    'Jeeto', 'Jeeto Plus', 'Supro Profit Truck', 'Bolero Maxx', 'Maxximo',
    'Maxximo Plus',
  ],
  'Mahindra|Van': ['Supro Van', 'Jeeto Minivan'],
  'Mahindra|Truck': ['Blazo X 28', 'Blazo X 35', 'Furio 7', 'Furio 14', 'Optimo 25'],
  'Mahindra|Tractor': [
    '575 DI', '265 DI', 'Jivo 365', 'Arjun 605', 'Yuvo 575', '275 DI',
    '415 DI', '475 DI', '585 DI', 'Jivo 225 DI', 'Arjun 555 DI',
    'Bhoomiputra 275 DI', 'Oja 3140',
  ],
  'Mahindra|Tractor Trolley': ['Trolley 2.5 Ton', 'Trolley 3 Ton', 'Trolley 5 Ton'],
  'Mahindra|Auto Rickshaw': ['Alfa', 'Alfa Plus', 'Treo', 'Treo Zor'],
  'Mahindra|Three Wheeler': ['Alfa', 'Alfa Plus', 'Treo', 'Treo Zor'],
  'Mahindra|Ambulance': ['Bolero Ambulance', 'Supro Ambulance'],
  // ---- Isuzu ----
  'Isuzu|Pickup': ['D-Max', 'D-Max S-Cab', 'D-Max V-Cross', 'D-Max Hi-Lander'],
  'Isuzu|Mini Truck': ['D-Max', 'D-Max S-Cab'],
  'Isuzu|Truck': ['FVR', 'FTS', 'FRR', 'FVR 34', 'NPR'],
  'Isuzu|Bus': ['FRR Bus', 'FVR Bus'],
  // ---- BharatBenz ----
  'BharatBenz|Truck': [
    '1015R', '1217C', '1617R', '1917R', '3528R', 'Boss 1920', '1215C',
    '1917C', '2523R', '3128R', '4828R', '5532T',
  ],
  'BharatBenz|Lorry': ['1617R', '1917R', '3528R', '2523R', '3128R'],
  'BharatBenz|Tipper': ['1917R Tipper', '2523R Tipper', '3532R Tipper'],
  'BharatBenz|Bus': ['914R', '1017R', '1217C School Bus', '1217C'],
  'BharatBenz|School Bus': ['1217C School Bus', '914R School Bus'],
  'BharatBenz|Tanker': ['1917R Tanker', '2523R Tanker'],
  'BharatBenz|Trailer': ['3528R', '4828R', '5532T'],
  'BharatBenz|Container Truck': ['1917R', '3128R'],
  'BharatBenz|Flatbed': ['1617R', '1917R'],
  // ---- Eicher ----
  'Eicher|Truck': [
    'Pro 3015', 'Pro 2110', 'Pro 6016', 'Pro 2049', 'Pro 1110', 'Pro 1080',
    'Pro 3016', 'Pro 6031', 'Pro 8031',
  ],
  'Eicher|Lorry': ['Pro 2110', 'Pro 3015', 'Pro 6016', 'Pro 6031'],
  'Eicher|Mini Truck': ['Pro 1049', 'Pro 2049', 'Pro 1080'],
  'Eicher|Bus': ['Skyline Pro', 'Starline', 'Skyline Pro School', 'Skyline Pro E'],
  'Eicher|School Bus': ['Skyline Pro School', 'Starline School'],
  'Eicher|Tipper': ['Pro 3015 Tipper', 'Pro 6016 Tipper'],
  'Eicher|Tanker': ['Pro 3015 Tanker'],
  'Eicher|Container Truck': ['Pro 3015', 'Pro 6016'],
  'Eicher|Van': ['Pro 2049 Delivery Van'],
  // ---- Electric & bus specialists ----
  'JBM Auto|Bus': ['City Bus', 'Ecolife', 'Solaris', 'Galaxy', 'e-Solaris'],
  'JBM Auto|School Bus': ['Ecolife School Bus', 'Solaris School Bus'],
  'Olectra|Bus': ['K9', 'C9', 'MX V2', 'Xpress', 'K7', '9M'],
  'Olectra|School Bus': ['C9 School Bus', 'K7 School Bus'],
  'Switch Mobility|Bus': ['EiV 12', 'EiV 22', 'Metrodecker', 'Solo'],
  'Switch Mobility|School Bus': ['EiV 12 School Bus'],
  'SML Isuzu|Bus': ['S7', 'Executive', 'Pre-Series', 'School Bus', 'S7 Executive'],
  'SML Isuzu|School Bus': ['School Bus', 'S7 School Bus'],
  'SML Isuzu|Truck': ['Samrat GS', 'Sartaj GS', 'Prestige GS', 'Samrat 1312'],
  'SML Isuzu|Mini Truck': ['Samrat GS', 'Prestige GS'],
  'SML Isuzu|Container Truck': ['Sartaj GS', 'Samrat GS'],
  // ---- Light commercial ----
  'Force|Van': ['Traveller 3350', 'Traveller 4020', 'Traveller Delivery Van', 'Traveller 17 Seater'],
  'Force|Tempo': ['Traveller 3350', 'Traveller 4020'],
  'Force|Mini Truck': ['Traveller Delivery Van', 'Gurkha Delivery'],
  'Force|Ambulance': ['Traveller Ambulance'],
  'Force|School Bus': ['Traveller School Bus'],
  'Maruti Suzuki|Pickup': ['Super Carry', 'Super Carry CNG'],
  'Maruti Suzuki|Mini Truck': ['Super Carry', 'Super Carry CNG'],
  'Maruti Suzuki|Van': ['Eeco Cargo'],
  'Maruti Suzuki|Ambulance': ['Eeco Ambulance'],
  'Piaggio|Mini Truck': ['Ape Xtra LDX', 'Ape Xtra DX', 'Ape Auto DX', 'Ape Xtra LDX+'],
  'Piaggio|Tempo': ['Ape City', 'Ape Xtra LDX'],
  'Piaggio|Auto Rickshaw': ['Ape City', 'Ape City Plus', 'Ape Xtra LDX'],
  'Piaggio|Three Wheeler': ['Ape City', 'Ape Xtra LDX', 'Ape E-City'],
  'Bajaj|Mini Truck': ['Maxima X Wide', 'Maxima Z', 'GoGo P511'],
  'Bajaj|Tempo': ['RE E-Tec 9.0', 'Maxima X Wide'],
  'Bajaj|Auto Rickshaw': ['RE Compact', 'RE Optima', 'RE Maxima', 'RE E-Tec 9.0'],
  'Bajaj|Three Wheeler': ['RE Compact', 'RE Optima', 'RE Maxima', 'RE E-Tec 9.0'],
  'Altigreen|Mini Truck': ['neEV Tez', 'neEV L5', 'neEV L3'],
  'Euler Motors|Mini Truck': ['HiLoad EV', 'HiLoad 2.0', 'HiLoad 3.0'],
  'Etrio|Mini Truck': ['Touro Max', 'Touro Mini', 'Touro'],
  'YC Electric|Mini Truck': ['Yatri', 'Yatri Cart', 'Yatri XL'],
  'YC Electric|Auto Rickshaw': ['Yatri', 'Yatri Cart'],
  'YC Electric|Three Wheeler': ['Yatri', 'Yatri Cart', 'Yatri XL'],
  'Nissan|Pickup': ['Navara', 'Frontier'],
  'Toyota|Pickup': ['Hilux', 'Hilux Double Cab'],
  'Hyundai|Truck': ['HD 65', 'HD 75', 'Mighty'],
  'BYD|Bus': ['K7', 'K9', 'eBus 12M'],
  // ---- Heavy trucks ----
  'Volvo|Truck': ['FH16', 'FMX 440', 'FM 420', 'FH 460', 'FM 370'],
  'Volvo|Bus': ['9400', '9600', '7900 Electric', '8400', 'B11R'],
  'Scania|Truck': ['P 360', 'G 410', 'R 500', 'R 410', 'S 500'],
  'Scania|Bus': ['Metrolink', 'Interlink', 'Touring'],
  'MAN|Truck': ['CLA 16.220', 'TGS 33.400', 'TGM 18.240', 'TGS 35.480'],
  'MAN|Bus': ['CLA 12.220 Bus', 'Lion\'s Coach'],
  'DAF|Truck': ['XF 480', 'CF 430', 'LF 280', 'XG 530'],
  'DAF|Container Truck': ['XF 480', 'CF 430'],
  'DAF|Trailer': ['XF 480', 'XG 530'],
  'AMW|Truck': ['2518 TP', '3123 TP', '4018 TR', '2523 TP'],
  'AMW|Tipper': ['2518 TP Tipper', '3123 TP Tipper'],
  'AMW|Lorry': ['2518 TP', '3123 TP'],
  'Freightliner|Truck': ['Cascadia 125', 'M2 106', 'Coronado', '114SD'],
  'Freightliner|Trailer': ['Cascadia 125', 'Coronado'],
  'Hino|Truck': ['500 Series SG', '700 Series SS', '300 Series'],
  'Hino|Bus': ['RM 2', 'AK 8', '500 Series Bus'],
  'International|Truck': ['ProStar', 'LT Series', 'MV Series'],
  'Iveco|Truck': ['S-Way', 'Stralis', 'Trakker', 'Daily'],
  'Iveco|Bus': ['Crossway', 'Evadys'],
  'Iveco|Van': ['Daily Van'],
  'Kamaz|Truck': ['65115', '6520', '5490', '43118'],
  'Kamaz|Tipper': ['6520 Tipper', '65115 Tipper'],
  'Kenworth|Truck': ['T680', 'W900', 'T880', 'T480'],
  'Kenworth|Trailer': ['T680', 'W900'],
  'Mack|Truck': ['Anthem', 'Granite', 'Titan', 'Pinnacle'],
  'Mitsubishi Fuso|Truck': ['FJ 2528', 'FI 1218', 'Canter', 'Fighter'],
  'Mitsubishi Fuso|Bus': ['Rosa', 'Fighter Bus'],
  'Peterbilt|Truck': ['579', '389', '567', '520'],
  'UD Trucks|Truck': ['Quester CWE', 'Croner', 'Kuzer'],
  'UD Trucks|Lorry': ['Quester CWE', 'Croner'],
  // ---- Construction ----
  'JCB|JCB / Construction': [
    '3DX', '4DX', '2DX', 'JS 205', 'JS 140', 'Skid Steer 135', 'VMT 230',
    '3DX Xtra', '4DX Xtra', 'JS 205 LC',
  ],
  'Caterpillar|JCB / Construction': [
    '320D3', '323D3', '950GC', '424B2', '305.5E2', '320 GC', '336 GC', 'CB2.5',
  ],
  'Komatsu|JCB / Construction': ['PC 205', 'PC 210', 'WA 200', 'PC 71', 'PC 130', 'PC 300'],
  'Hitachi|JCB / Construction': ['Zaxis 220', 'Zaxis 140', 'ZW 180', 'Zaxis 200', 'ZX 220 LC'],
  'Case|JCB / Construction': ['770 EX Plus', '851 EX', '1107 EX', 'CX 220C'],
  'ACE|JCB / Construction': ['AX 90', 'F 15', 'NX 200', 'AX 110', 'AF 120'],
  'Ajax Fiori|JCB / Construction': ['ARGO 4000', 'AF 45', 'AT 6000', 'AF 3500'],
  'Bobcat|JCB / Construction': ['S450', 'S570', 'S770', 'E35', 'T450', 'T590'],
  'Doosan|JCB / Construction': ['DX225LCA', 'DX140W', 'DX300LC', 'DL06'],
  'Kobelco|JCB / Construction': ['SK 200', 'SK 140', 'SK 350', 'SK 75'],
  'LiuGong|JCB / Construction': ['856H', '922E', 'ZL50', 'CLG 856'],
  'SANY|JCB / Construction': ['SY 215C', 'SY 140C', 'STC 250', 'SY 75C'],
  'Schwing Stetter|JCB / Construction': ['SP 1800', 'Stetter M1', 'BP 350', 'SP 2800'],
  'Takeuchi|JCB / Construction': ['TB 219', 'TB 250', 'TL 12', 'TB 235'],
  'XCMG|JCB / Construction': ['XE 215C', 'QY 25K', 'LW 300', 'XE 140C'],
  'Hyundai|JCB / Construction': ['R215L', 'R140LC', 'HL 850', 'Robex 220'],
  'Yanmar|JCB / Construction': ['SV 08', 'Vio 20', 'Vio 35', 'SV 100'],
  // ---- Tractors ----
  'Swaraj|Tractor': [
    '744 XT', '855 FE', '735 FE', '963 FE', '841 XM', '834 FE', '724 XM',
    '744 FE', '855 XM', 'Codis 20',
  ],
  'John Deere|Tractor': [
    '5050D', '5310', '5210', '5405', '5036D', '5045D', '5055E', '5075E',
    '3028EN', 'W50', '5105',
  ],
  'Massey Ferguson|Tractor': [
    '241 DI', '1035 DI', '7250 DI', '9000 DI', '245 DI', '1035 DI Plus',
    '9500 DI', '4708 DI',
  ],
  'Sonalika|Tractor': [
    'DI 47', 'DI 745 III', 'Tiger', 'RX 42', 'DI 35', 'DI 60', 'GT 20',
    'Worldtrac 90', 'Sikander 60',
  ],
  'Kubota|Tractor': [
    'MU4501', 'B2441', 'NeoStar L4508', 'L3408', 'MU5501', 'NeoStar 45',
  ],
  'Kubota|Harvester': ['DC 70', 'DC 68', 'PRO 688'],
  'New Holland|Tractor': [
    '3630', '5500', '3600 TX', 'TD 5.50', 'Excel 6010', 'Workmaster 55',
    '3600-2 TX',
  ],
  'New Holland|Harvester': ['TC 5.30', 'CX 8090'],
  'Escorts|Tractor': [
    'Farmtrac 45', 'Powertrac 439', 'Powertrac 445', 'Escorts 5900',
    'Farmtrac 60', 'Powertrac Euro 50',
  ],
  'Farmtrac|Tractor': ['60 EP', '45 Classic', '50 EP', '70 EP', 'Powermaxx 55'],
  'Powertrac|Tractor': ['439', '445', 'Euro 50', 'Euro 45', '540', '434'],
  'TAFE|Tractor': [
    '45 DI', 'Dynatrack 50', 'Smart 45', 'Uptrac 50', '7500 DI', 'Mahim 55',
  ],
  'VST|Tractor': ['Shakti 35 DI', 'MT 171 DI', 'Shakti 20', 'VST 180 DI'],
  'Captain|Tractor': ['200 DI', '280 DI', '240 DI', '330 DI'],
  'Yanmar|Tractor': ['YT 359', 'EF 494', 'YM 342', 'YT 470', 'YT 359 C'],
  'Claas|Tractor': ['Arion 530', 'Axion 850', 'Arion 620', 'Elios 330'],
  'Claas|Harvester': ['Dominator 360', 'Tucano 560', 'Lexion 670'],
  'Deutz-Fahr|Tractor': ['Agrotron 430', 'Agrolux 55', 'Agrofarm 100', 'Agrolux 4.75'],
  'Deutz-Fahr|Harvester': ['Topliner 4090'],
};

/** Real models for a maker + body type. A maker on its own returns every model
 *  it builds (across body types), so the list is never empty once a brand is
 *  picked; unknown makers return [] and the field falls back to free text. */
export function getVehicleModels(brand: string, type: string): string[] {
  if (!brand) return [];
  if (type) {
    const exact = VEHICLE_MODELS[`${brand}|${type}`];
    if (exact) return exact;
  }
  const prefix = `${brand}|`;
  const seen = new Set<string>();
  for (const key of Object.keys(VEHICLE_MODELS)) {
    if (!key.startsWith(prefix)) continue;
    for (const model of VEHICLE_MODELS[key]) seen.add(model);
  }
  // Car marques (Toyota, Nissan, Hyundai …) also appear in the Vehicles brand
  // list, so a car brand falls back to its car models instead of an empty list.
  return seen.size ? [...seen] : getCarModels(brand);
}
