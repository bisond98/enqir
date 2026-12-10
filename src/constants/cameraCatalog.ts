// Camera catalogue for the Brand -> Model pickers in the post-enquiry form and
// the sell form. Every list ends with "Other" so an unlisted camera can still be
// recorded; picking Other opens a text box for the exact name.

export const CAMERA_OTHER = 'Other';

const CAMERA_MODELS: Record<string, string[]> = {
  Canon: [
    'EOS R5', 'EOS R6 Mark II', 'EOS R7', 'EOS R8', 'EOS R10', 'EOS R50', 'EOS R100',
    'EOS 5D Mark IV', 'EOS 6D Mark II', 'EOS 90D', 'EOS 200D II', 'EOS M50 Mark II',
    'PowerShot G7 X Mark III', 'PowerShot SX70 HS',
  ],
  Nikon: [
    'Z9', 'Z8', 'Z7 II', 'Z6 III', 'Z6 II', 'Z5', 'Z50', 'Z30', 'Zfc',
    'D850', 'D780', 'D7500', 'D5600', 'D3500', 'Coolpix P1000', 'Coolpix B600',
  ],
  Sony: [
    'Alpha 1', 'Alpha 7R V', 'Alpha 7 IV', 'Alpha 7S III', 'Alpha 7C II', 'Alpha 7 III',
    'Alpha 6700', 'Alpha 6600', 'Alpha 6400', 'Alpha 6100', 'ZV-E1', 'ZV-E10',
    'ZV-1', 'RX100 VII', 'RX10 IV',
  ],
  Fujifilm: [
    'X-H2S', 'X-H2', 'X-T5', 'X-T4', 'X-T30 II', 'X-S20', 'X-Pro3', 'X-E4',
    'X100VI', 'X100V', 'GFX 100 II', 'GFX 50S II', 'X-T200',
  ],
  Panasonic: [
    'Lumix S5 II', 'Lumix S5', 'Lumix S1R', 'Lumix GH6', 'Lumix GH5 II', 'Lumix G9 II',
    'Lumix G95', 'Lumix G100', 'Lumix FZ1000 II', 'Lumix LX100 II',
  ],
  'OM System': [
    'OM-1', 'OM-5', 'E-M1 Mark III', 'E-M5 Mark III', 'E-M10 Mark IV', 'PEN E-P7',
  ],
  Olympus: [
    'OM-D E-M1 Mark III', 'OM-D E-M5 Mark III', 'OM-D E-M10 Mark IV', 'PEN E-P7', 'PEN-F',
  ],
  Leica: [
    'M11', 'M11 Monochrom', 'Q3', 'SL3', 'SL2-S', 'CL', 'D-Lux 8', 'V-Lux 5',
  ],
  Pentax: ['K-3 Mark III', 'K-1 Mark II', 'K-70', 'KP', '645Z'],
  Ricoh: ['GR III', 'GR IIIx', 'GR II', 'Theta Z1', 'Theta X'],
  Hasselblad: ['X2D 100C', 'X1D II 50C', '907X & CFV II 50C', '503CW'],
  GoPro: ['HERO12 Black', 'HERO11 Black', 'HERO11 Black Mini', 'HERO10 Black', 'MAX 360', 'HERO9 Black'],
  DJI: ['Osmo Action 4', 'Osmo Action 3', 'Osmo Pocket 3', 'Osmo Mobile 6', 'Ronin 4D', 'Mavic 3 Pro', 'Air 3', 'Mini 4 Pro'],
  Insta360: ['X4', 'X3', 'ONE RS', 'ONE X2', 'GO 3', 'Ace Pro', 'Link'],
  Samsung: ['Galaxy Camera 2', 'NX1', 'NX500', 'NX300', 'WB350F'],
  Kodak: ['PixPro AZ528', 'PixPro AZ421', 'PixPro FZ43', 'M35', 'M38'],
  Polaroid: ['Now+', 'Go Gen 2', 'Go', 'OneStep 2', 'Originals 600', 'Lab'],
  RED: ['Komodo 6K', 'V-Raptor 8K VV', 'DSMC2 Gemini 5K', 'Scarlet-W 5K'],
  'Blackmagic Design': [
    'Pocket Cinema Camera 6K Pro', 'Pocket Cinema Camera 4K', 'Cinema Camera 6K',
    'URSA Mini Pro 12K', 'Studio Camera 4K Pro',
  ],
  Sigma: ['fp', 'fp L', 'sd Quattro', 'dp0 Quattro'],
  Casio: ['Exilim EX-ZR2000', 'Exilim EX-FR200', 'Exilim EX-10'],
};

// Older bodies still traded used in India, plus the special editions sold here.
const CAMERA_EXTRA: Record<string, string[]> = {
  Canon: [
    'EOS R5 Mark II', 'EOS R6', 'EOS R', 'EOS RP', 'EOS M50', 'EOS M6 Mark II',
    'EOS 5D Mark III', 'EOS 5D Mark II', 'EOS 6D', 'EOS 7D Mark II', 'EOS 80D',
    'EOS 70D', 'EOS 60D', 'EOS 700D', 'EOS 600D', 'EOS 550D', 'EOS 500D',
    'EOS 200D', 'EOS 100D', 'EOS 1300D', 'EOS 1200D', 'EOS 1100D', 'EOS 1DX Mark III',
    'PowerShot G7 X', 'PowerShot G9 X', 'PowerShot G1 X', 'PowerShot SX540 HS',
    'PowerShot SX620 HS', 'IXUS 185',
  ],
  Nikon: [
    'Z6 II', 'Z7', 'Z6', 'Z50 II', 'Z5 II', 'D750', 'D7200', 'D7100', 'D7000',
    'D610', 'D600', 'D90', 'D5300', 'D5200', 'D5100', 'D3300', 'D3200',
    'D3100', 'D3000', 'D700', 'D300S', 'D500', 'D4', 'D5', 'D6',
    'Coolpix P900', 'Coolpix P950', 'Coolpix B500', 'Coolpix L340',
  ],
  Sony: [
    'Alpha 9 III', 'Alpha 7R IV', 'Alpha 7R III', 'Alpha 7R II', 'Alpha 7 III',
    'Alpha 7 II', 'Alpha 7', 'Alpha 7C', 'Alpha 6600', 'Alpha 6500', 'Alpha 6400',
    'Alpha 6300', 'Alpha 6000', 'Alpha 5100', 'Alpha 5000', 'Alpha 77 II',
    'Alpha 99 II', 'Alpha 57', 'NEX 5', 'NEX 6', 'NEX 7', 'RX100 VI', 'RX100 V',
    'RX100 III', 'RX10 III', 'HX400V', 'W800',
  ],
  Fujifilm: [
    'X-H1', 'X-T3', 'X-T2', 'X-T1', 'X-T30', 'X-T20', 'X-T10', 'X-T200',
    'X-T100', 'X-E3', 'X-E2', 'X-Pro2', 'X-Pro1', 'X100', 'X100S', 'X100T',
    'X100F', 'X-S10', 'GFX 100S', 'GFX 50R', 'GFX 50S', 'XA-7', 'XA-5',
  ],
  Panasonic: [
    'Lumix S1', 'Lumix S5 IIX', 'Lumix GH5', 'Lumix GH4', 'Lumix G9', 'Lumix G85',
    'Lumix G7', 'Lumix GX85', 'Lumix GX80', 'Lumix LX100', 'Lumix FZ1000',
    'Lumix FZ300', 'Lumix TZ90',
  ],
  'OM System': ['OM-1 Mark II', 'OM-3', 'E-M1 Mark II', 'E-M10 Mark III'],
  Olympus: ['OM-D E-M1 Mark II', 'OM-D E-M1', 'OM-D E-M5 Mark II', 'OM-D E-M10 Mark III', 'PEN E-PL10', 'PEN E-PL9', 'PEN E-P5'],
  Leica: ['Q2', 'Q2 Monochrom', 'Q', 'M10', 'M10-P', 'M9', 'SL2', 'SL', 'TL2', 'TL', 'D-Lux 7', 'V-Lux 4', 'X2'],
  Pentax: ['K-5', 'K-50', 'K-30', 'K-3', 'K-S2', 'K-1', '645D'],
  Ricoh: ['GR', 'GR II', 'GR Digital IV', 'Theta S', 'Theta V', 'WG-6'],
  Hasselblad: ['X1D', 'X1D II', '907X', '503CX', '500CM'],
  GoPro: ['HERO13 Black', 'HERO9 Black', 'HERO8 Black', 'HERO7 Black', 'HERO7 Silver', 'HERO6 Black', 'HERO5 Black', 'HERO4 Silver', 'Session', 'Fusion', 'MAX'],
  DJI: ['Mavic 3', 'Mavic 3 Classic', 'Mavic 2 Pro', 'Mavic 2 Zoom', 'Mavic Air 2', 'Mavic Air', 'Mavic Mini', 'Mini 3 Pro', 'Mini 2', 'Phantom 4 Pro', 'Phantom 4', 'Inspire 2', 'Osmo Action', 'Osmo Pocket 2', 'Osmo Pocket', 'Ronin S', 'Ronin SC'],
  Insta360: ['X2', 'ONE X', 'ONE R', 'ONE R 1-Inch', 'GO 2', 'GO', 'Ace Pro 2'],
  Samsung: ['NX Mini', 'NX3000', 'NX2000', 'Galaxy NX', 'WB500'],
  Kodak: ['PixPro AZ901', 'PixPro AZ652', 'PixPro FZ53', 'PixPro WPZ2', 'EasyShare C143'],
  Polaroid: ['Now', 'OneStep+', 'Sun 660', 'Impulse', 'SX-70', '600', 'i-Type Film'],
  RED: ['Komodo-X 6K', 'V-Raptor XL 8K', 'Monstro 8K VV', 'Helium 8K S35', 'Raven 4.5K'],
  'Blackmagic Design': [
    'Pocket Cinema Camera 6K', 'Pocket Cinema Camera 6K G2', 'Cinema Camera 4K',
    'URSA Broadcast G2', 'Micro Studio Camera 4K G2',
  ],
  Sigma: ['fp L', 'dp1 Quattro', 'dp2 Quattro', 'dp3 Quattro', 'SD1 Merrill'],
  Casio: ['Exilim EX-ZR1000', 'Exilim EX-ZR5000', 'Exilim EX-Z90', 'Exilim TR80'],
};

export const CAMERA_BRAND_OPTIONS: string[] = [...Object.keys(CAMERA_MODELS), CAMERA_OTHER];

/** Models the brand actually makes; empty until a brand is picked. */
export function getCameraModels(brand: string): string[] {
  if (!brand) return [];
  return Array.from(new Set([...(CAMERA_MODELS[brand] ?? []), ...(CAMERA_EXTRA[brand] ?? [])]));
}

/** Brand-wide union, used when the model is "Other" or unknown. */
export function getCameraModelUnion(): string[] {
  const all = new Set<string>();
  [...Object.values(CAMERA_MODELS), ...Object.values(CAMERA_EXTRA)].forEach((list) =>
    list.forEach((m) => all.add(m))
  );
  return [...all];
}
