// Motorcycle / scooter catalogue for the Brand -> Model pickers.
// Every maker sold in India, with both the current line-up and every older
// model still seen in the used market (Pegasus, Thunderbird, RX100, Chetak …),
// plus the limited and special editions that came here.
// "Other" is always offered last so an unlisted model can still be recorded.

export const BIKE_MODEL_OTHER = 'Other';

const BIKE_MODELS: Record<string, string[]> = {
  Aprilia: [
    'SR 125', 'SR 150', 'SR 160', 'SXR 125', 'SXR 160', 'SXR 160 Race',
    'RS 125', 'RS 457', 'RS 660', 'Tuono 457', 'Tuono 660', 'RSV4', 'Tuono V4',
    'Shiver 900', 'Dorsoduro 900', 'Caponord 1200', 'Mana 850', 'SR Max 300',
    'Scarabeo 125',
  ],
  Ather: [
    '450 Apex', '450S', '450X', '450X Gen 2', '450X Gen 3', '450 Plus',
    'Rizta S', 'Rizta Z',
  ],
  Ampere: [
    'Magnus', 'Magnus EX', 'Nexus', 'Primus', 'Reo', 'Reo Elite', 'Zeal',
    'Zeal EX', 'V60', 'Little+', 'Rio',
  ],
  Bajaj: [
    'Avenger 160 Street', 'Avenger 220 Cruise', 'Avenger 220 Street',
    'Avenger Cruise 220', 'Avenger Street 150', 'Boxer 150', 'Boxer CT',
    'Chetak', 'Chetak 2901', 'Chetak 2903', 'Chetak Urbane', 'Chetak Premium',
    'CT 100', 'CT 110X', 'CT 125X', 'Discover 100', 'Discover 110',
    'Discover 125', 'Discover 135', 'Discover 150', 'Discover 150F',
    'Discover F150', 'Dominar 250', 'Dominar 400', 'Dominar 400 UG',
    'Freedom 125', 'Kristal 110', 'Legend 110', 'M80', 'M80 Major',
    'Platina 100', 'Platina 110', 'Platina 125', 'Pulsar 125',
    'Pulsar 125 Neon', 'Pulsar 135 LS', 'Pulsar 150', 'Pulsar 150 Neon',
    'Pulsar 150 Twin Disc', 'Pulsar 180', 'Pulsar 180F', 'Pulsar 200 NS',
    'Pulsar 220 F', 'Pulsar N150', 'Pulsar N160', 'Pulsar N250',
    'Pulsar NS160', 'Pulsar NS200', 'Pulsar NS400Z', 'Pulsar RS200',
    'V12', 'V15', 'XCD 125', 'XCD 135',
  ],
  Benelli: [
    '302R', '502C', 'Imperiale 400', 'Leoncino 250', 'Leoncino 500',
    'Leoncino 800', 'TRK 251', 'TRK 502', 'TRK 502X', 'TNT 25', 'TNT 300',
    'TNT 600i', 'TNT 899', 'BN 302', 'BN 600i', 'Zafferano 250',
  ],
  BGauss: ['C12', 'C12i', 'D15', 'RUV350', 'A2', 'B8'],
  BMW: [
    'C 400 GT', 'C 650 GT', 'C 650 Sport', 'CE 04', 'F 750 GS', 'F 850 GS',
    'F 900 R', 'F 900 XR', 'G 310 GS', 'G 310 R', 'G 310 RR', 'K 1600',
    'M 1000 RR', 'R 1250 GS', 'R 1250 GS Adventure', 'R 1300 GS', 'R nineT',
    'R 18', 'S 1000 RR', 'S 1000 XR',
  ],
  BSA: ['Gold Star 650', 'Scrambler 650'],
  Bounce: ['Infinity E1', 'Infinity E1X'],
  CFMoto: [
    '250 SR', '300 NK', '300 SR', '450 MT', '650 MT', '650 NK', '650 GT',
    '675 SR-R', '700 CL-X', '800 MT', '800 NK', 'MT 450',
  ],
  Ducati: [
    'DesertX', 'Diavel V4', 'Diavel 1260', 'Hypermotard 698', 'Hypermotard 950',
    'Monster', 'Monster 821', 'Monster 1200', 'Multistrada V2',
    'Multistrada V4', 'Multistrada 950', 'Multistrada 1260', 'Panigale V2',
    'Panigale V4', 'Panigale 959', 'Panigale 1199', 'Scrambler Icon',
    'Scrambler Nightshift', 'Scrambler Full Throttle', 'Scrambler 1100',
    'Streetfighter V2', 'Streetfighter V4', 'Supersport 950', 'Supersport S',
    'XDiavel', '848 EVO', '1098', '1198', '1299 Panigale',
  ],
  'Harley-Davidson': [
    'Breakout', 'Electra Glide', 'Fat Boy', 'Fat Bob', 'Forty-Eight',
    'Heritage Classic', 'Iron 883', 'Iron 1200', 'Low Rider S', 'Nightster',
    'Nightster Special', 'Night Rod Special', 'Pan America 1250',
    'Road Glide', 'Road King', 'Softail Standard', 'Sportster S',
    'Sportster 1200 Custom', 'Street 500', 'Street 750', 'Street Bob 114',
    'Street Glide', 'Ultra Limited', 'V-Rod', 'X440',
  ],
  Hero: [
    'Achiever', 'Ambition', 'CBZ', 'CBZ Star', 'CBZ Xtreme', 'Dash 110',
    'Destini 125', 'Destini Prime', 'Duet', 'Glamour', 'Glamour X',
    'Glamour i3S', 'HF 100', 'HF Dawn', 'HF Deluxe', 'Ignitor', 'iSmart 110',
    'Karizma', 'Karizma R', 'Karizma XMR', 'Karizma ZMR', 'Maestro',
    'Maestro Edge 110', 'Maestro Edge 125', 'Mavrick 440', 'Passion Plus',
    'Passion Pro', 'Pleasure', 'Pleasure+ 110', 'Splendor', 'Splendor NXG',
    'Splendor Pro', 'Splendor+ XTEC', 'Splendor iSmart', 'Splendor Plus',
    'Super Splendor', 'Super Splendor XTEC', 'Vida V1', 'Vida V1 Pro',
    'Vida V2', 'Xoom 110', 'Xoom 125', 'Xpulse 200', 'Xpulse 200 4V',
    'Xpulse 210', 'Xtreme 125R', 'Xtreme 160R', 'Xtreme 160R 4V',
    'Xtreme 200S', 'Xtreme 250R',
  ],
  'Hero Electric': [
    'Atria', 'City Speed', 'Dash', 'Eddy', 'Flash', 'NYX', 'Optima',
    'Optima CX', 'Optima ER', 'Photon', 'Photon LP', 'Wave', 'Wave DX',
  ],
  Honda: [
    'Activa 125', 'Activa 3G', 'Activa 4G', 'Activa 5G', 'Activa 6G',
    'Activa 7G', 'Activa e', 'Activa i', 'Africa Twin', 'Aviator',
    'CB 110 Dream', 'CB 500X', 'CB 650R', 'CB Hornet 160R', 'CB Shine',
    'CB Shine 125', 'CB Shine SP', 'CB Trigger', 'CB Unicorn 150',
    'CB Unicorn 160', 'CB200X', 'CB300F', 'CB350', "CB350 H'ness", 'CB350RS',
    'CBR 1000RR', 'CBR 150R', 'CBR 250R', 'CBR 250RR', 'CBR 650F', 'CBR 650R',
    'CD 110 Dream', 'Cliq', 'Dio', 'Dio 125', 'Dream Neo', 'Dream Yuga',
    'Eterno', 'Forza 350', 'Gold Wing', 'Grazia 125', 'Hornet 2.0', 'Livo',
    'Navi', 'NC 750X', 'NX200', 'QC1', 'Rebel 300', 'Rebel 500', 'Shine 100',
    'Shine 125', 'SP 125', 'SP 160', 'Stunner', 'Unicorn', 'X-Blade',
  ],
  Husqvarna: [
    'Svartpilen 250', 'Svartpilen 401', 'Svartpilen 801', 'Vitpilen 250',
    'Vitpilen 401', 'Vitpilen 701',
  ],
  Indian: [
    'Challenger', 'Chief', 'Chief Dark Horse', 'Chieftain',
    'Chieftain Dark Horse', 'FTR 1200', 'Roadmaster', 'Scout', 'Scout Bobber',
    'Scout Sixty', 'Springfield',
  ],
  Jawa: ['42', '42 2.1', '42 Bobber', '42 FJ', '350', 'Perak'],
  'Joy e-bike': [
    'Beast', 'Gen Next Nanu', 'Glob', 'Hurricane', 'Mihos', 'Monster', 'Nemo',
    'Skyline', 'Wolf', 'Wolf+',
  ],
  Kawasaki: [
    'Eliminator 400', 'KLX 230', 'KLX 450', 'KX 250', 'Ninja 300', 'Ninja 400',
    'Ninja 500', 'Ninja 650', 'Ninja 1000SX', 'Ninja H2', 'Ninja H2 SX',
    'Ninja ZX-10R', 'Ninja ZX-4R', 'Ninja ZX-4RR', 'Ninja ZX-6R',
    'Versys 650', 'Versys 1000', 'Vulcan S', 'W800', 'Z400', 'Z650', 'Z900',
    'Z900RS', 'Z1000',
  ],
  Keeway: [
    'K-Light 250', 'SR 250', 'SRV 300', 'Superlight 300', 'Vieste 300',
    'Vieste 500',
  ],
  'Kinetic Green': [
    'E-Luna', 'Flex', 'Safar Jumbo', 'Zoom', 'Zoom 2.0', 'e-Sprint',
  ],
  Komaki: ['GT', 'Lithium', 'Milano', 'MX3', 'Ranger', 'SE', 'Venice', 'XGT', 'XT'],
  KTM: [
    'Adventure 250', 'Adventure 390', 'Adventure 890', 'Duke 125', 'Duke 200',
    'Duke 250', 'Duke 390', 'Duke 690', 'Duke 790', 'Duke 890',
    'Freeride 250', 'RC 125', 'RC 200', 'RC 390', 'RC 390 GP Edition',
  ],
  Matter: ['AERA', 'AERA 5000'],
  'Moto Guzzi': [
    'Audace', 'V100 Mandello', 'V7', 'V7 Special', 'V7 Stone', 'V85 TT',
    'V9 Bobber', 'V9 Roamer',
  ],
  'Moto Morini': ['Calibro 700', 'Seiemmezzo', 'X-Cape 650', 'X-Cape 1200'],
  Odysse: ['E2', 'Evoqis', 'Evolve', 'Hawk', 'Racer', 'V2', 'V2 Plus'],
  Okinawa: [
    'Dual 1000', 'iPraise+', 'Lite', 'Lite Li', 'Oki 90', 'Praise',
    'Praise Pro', 'Ridge', 'Ridge Plus',
  ],
  'Ola Electric': [
    'Roadster', 'Roadster Pro', 'Roadster X', 'S1 Air', 'S1 Pro',
    'S1 Pro Gen 2', 'S1 X', 'S1 X+', 'S1 Z',
  ],
  'Pure EV': [
    'EcoDryft', 'EPluto 7G', 'EPluto 7G Max', 'ETrance', 'ETrance Neo',
    'ETrance Plus', 'ETrydo', 'eTryst 350',
  ],
  'QJ Motor': ['SRK 600', 'SRK 700', 'SRT 550', 'SRV 300', 'SRV 550', 'SVR 300'],
  Revolt: ['RV1', 'RV300', 'RV400', 'RV400 BRZ'],
  River: ['Indie'],
  'Royal Enfield': [
    'Bear 650', 'Bullet 350', 'Bullet 350 ES', 'Bullet 500', 'Bullet 65',
    'Bullet 650', 'Bullet Electra', 'Classic 350', 'Classic 500', 'Classic 650',
    'Classic Desert Storm', 'Continental GT 535', 'Continental GT 650',
    'Continental GT 750', 'Desert Storm 500', 'Electra 350', 'Explorer CG 50',
    'Flying Flea',
    'Flying Flea C6', 'Flying Flea S6', 'Goan Classic 350', 'Guerrilla 450',
    'Himalayan 411', 'Himalayan 440', 'Himalayan 450', 'Himalayan 750',
    'Hunter 350', 'Interceptor 650',
    'Lightning 535', 'Meteor 350', 'Pegasus 350', 'Pegasus 500', 'Scram 411',
    'Scram 440', 'Scram 450', 'Shotgun 650', 'Super Meteor 650', 'Thunderbird 350',
    'Thunderbird 350X', 'Thunderbird 500', 'Thunderbird 500X', 'Trials 350',
  ],
  'Simple Energy': ['Dot One', 'Dot One 2.0'],
  Suzuki: [
    'Access 125', 'Access 125 Special Edition', 'Avenis',
    'Avenis 125 Race Edition', 'Burgman Electric', 'Burgman Street',
    'Burgman Street EX', 'Gixxer', 'Gixxer 250', 'Gixxer SF', 'Gixxer SF 250',
    'Gixxer SF 250 MotoGP Edition', 'GSX-8S', 'GSX-R1000', 'GSX-S750',
    'Hayabusa', 'Heat', 'Intruder 150', 'Katana', 'Lets', 'Samurai',
    'Shogun', 'Shogun 125', 'Slingshot', 'Slingshot Plus', 'Swish',
    'V-Strom 650', 'V-Strom 800DE', 'V-Strom SX', 'Zeus',
  ],
  Tork: ['Kratos', 'Kratos R'],
  Triumph: [
    'Bobber', 'Bonneville Speedmaster', 'Bonneville T100', 'Bonneville T120',
    'Daytona 660', 'Daytona 675', 'Rocket 3', 'Rocket 3 R', 'Scrambler 1200',
    'Scrambler 400X', 'Scrambler 900', 'Speed 400', 'Speed Twin 1200',
    'Speed Twin 900', 'Speed Triple 1200', 'Street Triple',
    'Street Triple 765', 'Thruxton 400', 'Thruxton RS', 'Tiger 1200',
    'Tiger 900', 'Tiger Sport 660', 'Trident 660',
  ],
  TVS: [
    'Apache RTR 160', 'Apache RTR 160 4V', 'Apache RTR 165 RP',
    'Apache RTR 180', 'Apache RTR 200 4V', 'Apache RTR 310',
    'Apache RR 310', 'Flame', 'iQube', 'iQube S', 'iQube ST', 'Jive',
    'Jupiter 110', 'Jupiter 125', 'Jupiter 125 SmartXonnect', 'Max 4R',
    'Ntorq 125', 'Ntorq 125 Race Edition', 'Radeon', 'Raider 125', 'Ronin',
    'Scooty Pep+', 'Scooty Streak', 'Scooty Teenz', 'Scooty Zest', 'Sport',
    'Star City+', 'Star Sport', 'Victor', 'Victor GLX', 'Wego', 'XL 100',
    'XL Super', 'Zest 110',
  ],
  Ultraviolette: ['F77', 'F77 Mach 2', 'F77 Recon', 'Shockwave', 'Tesseract'],
  UM: ['Renegade Commando', 'Renegade Duty 230', 'Renegade Sport S', 'Xtreet 200'],
  Vespa: [
    'Elegante 150', 'Elettrica', 'LX 125', 'Notte 125', 'Primavera 150',
    'SXL 125', 'SXL 150', 'VXL 125', 'VXL 150',
  ],
  Voge: ['300 Rally', '300 RR', '525 DSX', '525 R', '650 DSX', '900 DSX'],
  Yamaha: [
    'Aerox 155', 'Alpha', 'Crux', 'Enticer 125', 'Fascino 110',
    'Fascino 125', 'Fascino 125 Hybrid', 'Fazer', 'Fazer 25', 'FZ 150',
    'FZ-S Fi', 'FZ-S Fi Hybrid', 'FZ-X', 'Gladiator', 'MT-03', 'MT-09',
    'MT-15', 'MT-15 V2', 'R15', 'R15M', 'R15S', 'R3', 'R7', 'Ray', 'Ray Z',
    'Ray ZR 125', 'Ray ZR 125 Hybrid', 'RD 350', 'RX 100', 'RX 135',
    'RX 135 5-Speed', 'Saluto', 'Saluto 125', 'SZ-R', 'SZ-RR', 'Tenere 700',
    'XSR 155', 'XSR 900', 'YZF-R1',
  ],
  Yezdi: ['Adventure', 'Roadster', 'Scrambler'],
  Zontes: ['350 D', '350 R', '350 T', '350 X', '368 G', '703 F'],
};

export const BIKE_MODEL_BRANDS: string[] = Object.keys(BIKE_MODELS);

/** Models the maker actually sells in India, listed A-Z; empty until a brand
 *  is picked (or for makers with no catalogue yet). */
export function getBikeModels(brand: string): string[] {
  if (!brand) return [];
  return [...(BIKE_MODELS[brand] ?? [])].sort((a, b) =>
    a.localeCompare(b, 'en', { sensitivity: 'base' }),
  );
}
