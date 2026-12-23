import { APP_CATEGORIES } from '@/constants/categories';
import type { SellListing } from '@/modules/sell/types';
import { localizePosterText, type PosterLang as LangKey } from './indicTransliteration';

export interface RegionalPosterData {
  forSale: string;
  /** Optional color override for the headline (e.g. red for "Wanted"). */
  headlineColor?: string;
  place: string;
  brand: string;
  title: string;
  priceLabel: string;
  price: string;
  facts: { label: string; value: string }[];
  cta: string;
  language: string;
}

interface Labels {
  forSale: string;
  price: string;
  year: string;
  category: string;
  condition: string;
  cta: string;
  new: string;
  used: string;
}

export const LABELS: Record<LangKey, Labels> = {
  en: { forSale: 'For Sale', price: 'Price', year: 'Model Year', category: 'Category', condition: 'Condition', cta: 'Interested? Contact now →', new: 'New', used: 'Used' },
  hi: { forSale: 'बिक्री के लिए', price: 'कीमत', year: 'मॉडल वर्ष', category: 'श्रेणी', condition: 'स्थिति', cta: 'रुचि है? अभी संपर्क करें →', new: 'नया', used: 'इस्तेमाल किया गया' },
  te: { forSale: 'అమ్మకానికి ఉంది', price: 'ధర', year: 'మోడల్ సంవత్సరం', category: 'వర్గం', condition: 'పరిస్థితి', cta: 'ఆసక్తి ఉందా? ఇప్పుడే సంప్రదించండి →', new: 'కొత్తది', used: 'వాడినది' },
  ta: { forSale: 'விற்பனைக்கு உள்ளது', price: 'விலை', year: 'மாடல் ஆண்டு', category: 'வகை', condition: 'நிலை', cta: 'ஆர்வமா? இப்போதே தொடர்பு கொள்ளுங்கள் →', new: 'புதியது', used: 'பயன்படுத்தியது' },
  kn: { forSale: 'ಮಾರಾಟಕ್ಕಿದೆ', price: 'ಬೆಲೆ', year: 'ಮಾದರಿ ವರ್ಷ', category: 'ವರ್ಗ', condition: 'ಸ್ಥಿತಿ', cta: 'ಆಸಕ್ತಿ ಇದೆಯೇ? ಈಗಲೇ ಸಂಪರ್ಕಿಸಿ →', new: 'ಹೊಸದು', used: 'ಬಳಸಿದ್ದು' },
  ml: { forSale: 'വിൽപ്പനയ്ക്കുണ്ട്', price: 'വില', year: 'മോഡൽ വർഷം', category: 'വിഭാഗം', condition: 'അവസ്ഥ', cta: 'താൽപ്പര്യമുണ്ടോ? ഇപ്പോൾ തന്നെ ബന്ധപ്പെടുക →', new: 'പുതിയത്', used: 'ഉപയോഗിച്ചത്' },
  mr: { forSale: 'विक्रीसाठी', price: 'किंमत', year: 'मॉडेल वर्ष', category: 'श्रेणी', condition: 'स्थिती', cta: 'आवड आहे? आता संपर्क करा →', new: 'नवीन', used: 'वापरलेले' },
  gu: { forSale: 'વેચાણ માટે', price: 'કિંમત', year: 'મોડેલ વર્ષ', category: 'શ્રેણી', condition: 'સ્થિતિ', cta: 'રસ છે? હમણાં સંપર્ક કરો →', new: 'નવું', used: 'વપરાયેલું' },
  bn: { forSale: 'বিক্রয়ের জন্য', price: 'দাম', year: 'মডেল বছর', category: 'বিভাগ', condition: 'অবস্থা', cta: 'আগ্রহী? এখনই যোগাযোগ করুন →', new: 'নতুন', used: 'ব্যবহৃত' },
  or: { forSale: 'ବିକ୍ରୟ ପାଇଁ', price: 'ମୂଲ୍ୟ', year: 'ମଡେଲ ବର୍ଷ', category: 'ବର୍ଗ', condition: 'ଅବସ୍ଥା', cta: 'ଆଗ୍ରହ ଅଛି? ବର୍ତ୍ତମାନ ସମ୍ପର୍କ କରନ୍ତୁ →', new: 'ନୂଆ', used: 'ବ୍ୟବହୃତ' },
  pa: { forSale: 'ਵਿਕਰੀ ਲਈ', price: 'ਕੀਮਤ', year: 'ਮਾਡਲ ਸਾਲ', category: 'ਸ਼੍ਰੇਣੀ', condition: 'ਹਾਲਤ', cta: 'ਰੁਚੀ ਹੈ? ਹੁਣੇ ਸੰਪਰਕ ਕਰੋ →', new: 'ਨਵਾਂ', used: 'ਵਰਤਿਆ ਹੋਇਆ' },
  as: { forSale: 'বিক্ৰীৰ বাবে', price: 'মূল্য', year: 'মডেল বছৰ', category: 'শ্ৰেণী', condition: 'অৱস্থা', cta: 'আগ্ৰহ আছে? এতিয়াই যোগাযোগ কৰক →', new: 'নতুন', used: 'ব্যৱহৃত' },
  ne: { forSale: 'बिक्रीको लागि', price: 'मूल्य', year: 'मोडेल वर्ष', category: 'श्रेणी', condition: 'अवस्था', cta: 'चासो छ? अहिले सम्पर्क गर्नुहोस् →', new: 'नयाँ', used: 'प्रयोग गरेको' },
  kok: { forSale: 'विक्री खातीर', price: 'किंमत', year: 'मॉडेल वर्स', category: 'वर्ग', condition: 'स्थिती', cta: 'आवड आसा? आताच संपर्क करात →', new: 'नवो', used: 'वापरलेलो' },
  mni: { forSale: 'বিক্ৰীৰ বাবে', price: 'মূল্য', year: 'মডেল বছৰ', category: 'শ্ৰেণী', condition: 'অৱস্থা', cta: 'আগ্ৰহ আছে? এতিয়াই যোগাযোগ কৰক →', new: 'নতুন', used: 'ব্যৱহৃত' },
  ur: { forSale: 'فروخت کے لیے', price: 'قیمت', year: 'ماڈل سال', category: 'زمرہ', condition: 'حالت', cta: 'دلچسپی ہے؟ ابھی رابطہ کریں →', new: 'نیا', used: 'استعمال شدہ' },
};

const STATES: Record<string, { lang: LangKey; native: string }> = {
  'Andhra Pradesh': { lang: 'te', native: 'ఆంధ్రప్రదేశ్' },
  'Arunachal Pradesh': { lang: 'en', native: 'Arunachal Pradesh' },
  Assam: { lang: 'as', native: 'অসম' },
  Bihar: { lang: 'hi', native: 'बिहार' },
  Chhattisgarh: { lang: 'hi', native: 'छत्तीसगढ़' },
  Goa: { lang: 'kok', native: 'गोंय' },
  Gujarat: { lang: 'gu', native: 'ગુજરાત' },
  Haryana: { lang: 'hi', native: 'हरियाणा' },
  'Himachal Pradesh': { lang: 'hi', native: 'हिमाचल प्रदेश' },
  Jharkhand: { lang: 'hi', native: 'झारखंड' },
  Karnataka: { lang: 'kn', native: 'ಕರ್ನಾಟಕ' },
  Kerala: { lang: 'ml', native: 'കേരളം' },
  'Madhya Pradesh': { lang: 'hi', native: 'मध्य प्रदेश' },
  Maharashtra: { lang: 'mr', native: 'महाराष्ट्र' },
  Manipur: { lang: 'mni', native: 'মণিপুর' },
  Meghalaya: { lang: 'en', native: 'Meghalaya' },
  Mizoram: { lang: 'en', native: 'Mizoram' },
  Nagaland: { lang: 'en', native: 'Nagaland' },
  Odisha: { lang: 'or', native: 'ଓଡ଼ିଶା' },
  Punjab: { lang: 'pa', native: 'ਪੰਜਾਬ' },
  Rajasthan: { lang: 'hi', native: 'राजस्थान' },
  Sikkim: { lang: 'ne', native: 'सिक्किम' },
  'Tamil Nadu': { lang: 'ta', native: 'தமிழ்நாடு' },
  Telangana: { lang: 'te', native: 'తెలంగాణ' },
  Tripura: { lang: 'bn', native: 'ত্রিপুরা' },
  'Uttar Pradesh': { lang: 'hi', native: 'उत्तर प्रदेश' },
  Uttarakhand: { lang: 'hi', native: 'उत्तराखंड' },
  'West Bengal': { lang: 'bn', native: 'পশ্চিমবঙ্গ' },
  'Andaman and Nicobar Islands': { lang: 'en', native: 'Andaman and Nicobar Islands' },
  Chandigarh: { lang: 'pa', native: 'ਚੰਡੀਗੜ੍ਹ' },
  'Dadra and Nagar Haveli and Daman and Diu': { lang: 'gu', native: 'દાદરા અને નગર હવેલી અને દમણ અને દીવ' },
  Delhi: { lang: 'hi', native: 'दिल्ली' },
  'Jammu and Kashmir': { lang: 'ur', native: 'جموں و کشمیر' },
  Ladakh: { lang: 'en', native: 'Ladakh' },
  Lakshadweep: { lang: 'ml', native: 'ലക്ഷദ്വീപ്' },
  Puducherry: { lang: 'ta', native: 'புதுச்சேரி' },
};

const STATE_ALIASES: Record<string, string> = {
  orissa: 'Odisha', 'nct of delhi': 'Delhi', 'new delhi': 'Delhi',
  'jammu kashmir': 'Jammu and Kashmir', 'andaman nicobar islands': 'Andaman and Nicobar Islands',
  'dadra nagar haveli daman diu': 'Dadra and Nagar Haveli and Daman and Diu',
  'dadra and nagar haveli': 'Dadra and Nagar Haveli and Daman and Diu', pondicherry: 'Puducherry',
  bombay: 'Maharashtra', calcutta: 'West Bengal', madras: 'Tamil Nadu',
};

const normalize = (value: string) => value.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();

const STATE_LOOKUP = new Map<string, { lang: LangKey; native: string }>();
for (const [name, info] of Object.entries(STATES)) STATE_LOOKUP.set(normalize(name), info);
const ALIAS_LOOKUP = new Map<string, { lang: LangKey; native: string }>();
for (const [alias, name] of Object.entries(STATE_ALIASES)) ALIAS_LOOKUP.set(normalize(alias), STATES[name]);

const findState = (value: string) => STATE_LOOKUP.get(normalize(value)) || ALIAS_LOOKUP.get(normalize(value));

// City -> state name (covers bare city names like "Bengaluru").
const CITY_GROUPS: Record<string, string[]> = {
  'Maharashtra': ['Mumbai', 'Pune', 'Nagpur', 'Thane', 'Nashik', 'Aurangabad', 'Solapur', 'Kolhapur', 'Amravati', 'Nanded', 'Sangli', 'Satara', 'Ratnagiri', 'Sindhudurg', 'Gadchiroli', 'Chandrapur', 'Yavatmal', 'Washim', 'Hingoli', 'Parbhani', 'Jalna', 'Beed', 'Latur', 'Osmanabad', 'Buldhana', 'Akola', 'Wardha', 'Gondia', 'Bhandara', 'Navi Mumbai'],
  'Karnataka': ['Bangalore', 'Bengaluru', 'Mysore', 'Mysuru', 'Hubli', 'Hubli-Dharwad', 'Mangalore', 'Mangaluru', 'Belgaum', 'Belagavi', 'Gulbarga', 'Kalaburagi', 'Davanagere', 'Bellary', 'Ballari', 'Bijapur', 'Vijayapura', 'Shimoga', 'Shivamogga', 'Tumkur', 'Tumakuru', 'Raichur', 'Bidar', 'Hassan', 'Mandya', 'Chitradurga', 'Kolar', 'Chikmagalur', 'Chikkamagaluru', 'Kodagu', 'Coorg'],
  'Tamil Nadu': ['Chennai', 'Coimbatore', 'Madurai', 'Salem', 'Tiruchirappalli', 'Trichy', 'Vellore', 'Erode', 'Tiruppur', 'Thoothukudi', 'Tuticorin', 'Dindigul', 'Thanjavur', 'Ranipet', 'Sivaganga', 'Pudukkottai', 'Nagapattinam', 'Namakkal', 'Karur', 'Tiruvannamalai', 'Villupuram', 'Cuddalore', 'Perambalur', 'Ariyalur', 'Kanchipuram', 'Tiruvallur'],
  'Kerala': ['Thiruvananthapuram', 'Trivandrum', 'Kochi', 'Cochin', 'Kozhikode', 'Calicut', 'Thrissur', 'Kollam', 'Alappuzha', 'Alleppey', 'Palakkad', 'Kottayam', 'Kannur', 'Pathanamthitta', 'Idukki', 'Wayanad', 'Malappuram', 'Kasaragod', 'Ernakulam'],
  'Uttar Pradesh': ['Lucknow', 'Kanpur', 'Ghaziabad', 'Agra', 'Varanasi', 'Benares', 'Meerut', 'Allahabad', 'Prayagraj', 'Bareilly', 'Aligarh', 'Moradabad', 'Saharanpur', 'Gorakhpur', 'Noida', 'Firozabad', 'Lakhimpur', 'Jhansi', 'Ballia', 'Azamgarh', 'Rampur', 'Shahjahanpur', 'Budaun', 'Etawah'],
  'Gujarat': ['Ahmedabad', 'Surat', 'Vadodara', 'Baroda', 'Rajkot', 'Bhavnagar', 'Jamnagar', 'Junagadh', 'Anand', 'Bharuch', 'Gandhinagar', 'Kheda', 'Mehsana', 'Patan', 'Banaskantha', 'Sabarkantha', 'Panchmahal', 'Dahod', 'Valsad', 'Navsari', 'Tapi', 'Dang'],
  'Rajasthan': ['Jaipur', 'Jodhpur', 'Kota', 'Bikaner', 'Ajmer', 'Udaipur', 'Bhilwara', 'Alwar', 'Sikar', 'Sri Ganganagar', 'Hanumangarh', 'Churu', 'Jhunjhunu', 'Nagaur', 'Pali', 'Rajsamand', 'Banswara', 'Dungarpur', 'Chittorgarh', 'Bundi', 'Tonk'],
  'Madhya Pradesh': ['Bhopal', 'Indore', 'Jabalpur', 'Gwalior', 'Ujjain', 'Sagar', 'Dewas', 'Satna', 'Ratlam', 'Rewa', 'Murwara', 'Singrauli', 'Burhanpur', 'Khandwa', 'Khargone', 'Barwani', 'Dhar', 'Jhabua', 'Alirajpur', 'Shahdol', 'Anuppur', 'Dindori'],
  'West Bengal': ['Kolkata', 'Calcutta', 'Howrah', 'Durgapur', 'Asansol', 'Siliguri', 'Bardhaman', 'Malda', 'Birbhum', 'Bankura', 'Purulia', 'Hooghly', 'Nadia', 'Murshidabad', 'Cooch Behar', 'Jalpaiguri', 'Darjeeling'],
  'Telangana': ['Hyderabad', 'Warangal', 'Karimnagar', 'Nizamabad', 'Adilabad', 'Khammam', 'Nalgonda', 'Medak', 'Rangareddy', 'Mahbubnagar', 'Suryapet', 'Jangaon', 'Siddipet', 'Vikarabad', 'Wanaparthy'],
  'Andhra Pradesh': ['Visakhapatnam', 'Vizag', 'Vijayawada', 'Guntur', 'Nellore', 'Kurnool', 'Anantapur', 'Kadapa', 'Chittoor', 'Prakasam', 'Srikakulam', 'Vizianagaram'],
  'Bihar': ['Patna', 'Gaya', 'Bhagalpur', 'Muzaffarpur', 'Purnia', 'Darbhanga', 'Arrah', 'Begusarai', 'Katihar', 'Munger', 'Chapra', 'Sitamarhi', 'Motihari', 'Siwan', 'Hajipur', 'Samastipur', 'Bettiah', 'Buxar', 'Aurangabad', 'Nawada', 'Jamui', 'Jehanabad', 'Arwal'],
  'Punjab': ['Ludhiana', 'Amritsar', 'Jalandhar', 'Patiala', 'Bathinda', 'Hoshiarpur', 'Moga', 'Firozpur', 'Sangrur', 'Faridkot', 'Mansa', 'Barnala', 'Muktsar', 'Kapurthala', 'Gurdaspur', 'Rupnagar', 'Mohali', 'Pathankot'],
  'Haryana': ['Gurgaon', 'Gurugram', 'Faridabad', 'Panipat', 'Ambala', 'Yamunanagar', 'Rohtak', 'Hisar', 'Karnal', 'Sonipat', 'Panchkula', 'Bhiwani', 'Sirsa', 'Fatehabad', 'Jind', 'Kaithal', 'Rewari', 'Mahendragarh', 'Jhajjar', 'Charkhi Dadri'],
  'Odisha': ['Bhubaneswar', 'Cuttack', 'Rourkela', 'Brahmapur', 'Berhampur', 'Sambalpur', 'Puri', 'Balasore', 'Bhadrak', 'Baripada', 'Jharsuguda', 'Bargarh', 'Sundargarh', 'Deogarh', 'Bolangir', 'Nuapada', 'Kalahandi', 'Rayagada', 'Koraput', 'Malkangiri', 'Nabarangpur', 'Kandhamal', 'Boudh', 'Subarnapur', 'Angul', 'Dhenkanal', 'Jajpur', 'Kendujhar', 'Mayurbhanj', 'Kendrapara', 'Jagatsinghpur', 'Khordha', 'Nayagarh', 'Ganjam', 'Gajapati'],
  'Assam': ['Guwahati', 'Silchar', 'Dibrugarh', 'Jorhat', 'Tinsukia', 'Tezpur', 'Nagaon', 'Barpeta', 'Dhubri', 'Goalpara', 'Bongaigaon', 'Kokrajhar', 'Nalbari', 'Baksa', 'Chirang', 'Udalguri', 'Darrang', 'Sonitpur', 'Lakhimpur', 'Dhemaji', 'Sivasagar', 'Golaghat', 'Karbi Anglong', 'Dima Hasao', 'Cachar', 'Karimganj', 'Hailakandi'],
  'Jharkhand': ['Ranchi', 'Jamshedpur', 'Dhanbad', 'Bokaro', 'Hazaribagh', 'Giridih', 'Kodarma', 'Chatra', 'Palamu', 'Garhwa', 'Deoghar', 'Godda', 'Sahibganj', 'Pakur', 'Dumka', 'Jamtara'],
  'Chhattisgarh': ['Raipur', 'Bhilai', 'Korba', 'Bilaspur', 'Durg', 'Rajnandgaon', 'Raigarh', 'Jagdalpur', 'Ambikapur', 'Mahasamund', 'Gariaband', 'Dhamtari', 'Balod', 'Bemetara', 'Balodabazar'],
  'Himachal Pradesh': ['Shimla', 'Mandi', 'Solan', 'Kangra', 'Una', 'Hamirpur', 'Bilaspur', 'Chamba', 'Kullu', 'Kinnaur', 'Lahaul', 'Sirmaur'],
  'Uttarakhand': ['Dehradun', 'Haridwar', 'Roorkee', 'Haldwani', 'Rudrapur', 'Kashipur', 'Rishikesh', 'Mussoorie', 'Nainital', 'Almora', 'Pithoragarh', 'Champawat', 'Bageshwar', 'Chamoli', 'Rudraprayag', 'Tehri Garhwal', 'Uttarkashi', 'Pauri Garhwal'],
  'Goa': ['Panaji', 'Margao', 'Mapusa', 'Ponda', 'Mormugao', 'Pernem', 'Bardez', 'Salcete', 'Tiswadi', 'Bicholim', 'Sattari'],
  'Jammu and Kashmir': ['Srinagar', 'Jammu', 'Anantnag', 'Baramulla', 'Sopore', 'Udhampur', 'Kathua', 'Rajouri', 'Poonch', 'Kupwara', 'Pulwama', 'Shopian', 'Ganderbal', 'Bandipora', 'Kulgam'],
  'Delhi': ['Delhi', 'New Delhi', 'Dwarka', 'Rohini', 'Saket', 'Karol Bagh', 'Connaught Place', 'Lajpat Nagar', 'Janakpuri', 'Pitampura'],
  'Chandigarh': ['Chandigarh'],
  'Puducherry': ['Puducherry', 'Pondicherry', 'Karaikal', 'Mahe', 'Yanam'],
};

const CITY_LOOKUP = new Map<string, string>();
for (const [state, cities] of Object.entries(CITY_GROUPS)) {
  for (const city of cities) CITY_LOOKUP.set(normalize(city), state);
}
// SELL_LOCATIONS extra aliases
CITY_LOOKUP.set(normalize('Bengaluru'), 'Karnataka');
CITY_LOOKUP.set(normalize('Bangalore'), 'Karnataka');
CITY_LOOKUP.set(normalize('Navi Mumbai'), 'Maharashtra');
CITY_LOOKUP.set(normalize('Goa'), 'Goa');

const findStateByCity = (value: string): { lang: LangKey; native: string } | undefined => {
  const stateName = CITY_LOOKUP.get(normalize(value));
  return stateName ? STATES[stateName] : undefined;
};

// Real translations for common categories (value -> lang -> label).
const CATEGORY_TRANSLATIONS: Record<string, Partial<Record<LangKey, string>>> = {
  vehicles: {
    hi: 'वाहन', te: 'వాహనాలు', ta: 'வாகனங்கள்', kn: 'ವಾಹನಗಳು', ml: 'വാഹനങ്ങൾ', mr: 'वाहने',
    gu: 'વાહનો', bn: 'যানবাহন', or: 'ଯାନ', pa: 'ਵਾਹਨ', as: 'যান', ne: 'वाहन', kok: 'वाहनां',
    mni: 'যানবাহন', ur: 'گاڑیاں',
  },
  car: {
    hi: 'कार', te: 'కారు', ta: 'கார்', kn: 'ಕಾರು', ml: 'കാർ', mr: 'कार', gu: 'કાર',
    bn: 'গাড়ি', or: 'କାର', pa: 'ਕਾਰ', as: 'গাড়ী', ne: 'कार', kok: 'कार', mni: 'গাড়ী', ur: 'کار',
  },
  bike: {
    hi: 'मोटरसाइकिल', te: 'మోటార్ సైకిల్', ta: 'மோட்டார் சைக்கிள்', kn: 'ಮೋಟಾರ್‌ಸೈಕಲ್',
    ml: 'മോട്ടോർ സൈക്കിൾ', mr: 'मोटारसायकल', gu: 'મોટરસાયકલ', bn: 'মোটরসাইকেল', or: 'ମୋଟରସାଇକେଲ',
    pa: 'ਮੋਟਰਸਾਈਕਲ', as: 'মটৰ চাইকেল', ne: 'मोटरसाइकल', kok: 'मोटरसायकल', mni: 'মটৰ চাইকেল', ur: 'موٹر سائیکل',
  },
  electronics: {
    hi: 'इलेक्ट्रॉनिक्स', te: 'ఎలక్ట్రానిక్స్', ta: 'மின்னணுவியல்', kn: 'ಎಲೆಕ್ಟ್ರಾನಿಕ್ಸ್',
    ml: 'ഇലക്ട്രോണിക്സ്', mr: 'इलेक्ट्रॉनिक्स', gu: 'ઇલેક્ટ્રોનિક્સ', bn: 'ইলেকট্রনিক্স',
    or: 'ଇଲେକ୍ଟ୍ରୋନିକ୍ସ', pa: 'ਇਲੈਕਟ੍ਰੋਨਿਕਸ', as: 'ইলেকট্ৰনিক্স', ne: 'इलेक्ट्रोनिक्स',
    kok: 'इलेक्ट्रॉनिक्स', mni: 'ইলেকট্রনিক্স', ur: 'الیکٹرانکس',
  },
  mobiles: {
    hi: 'मोबाइल', te: 'మొబైల్స్', ta: 'மொபைல்கள்', kn: 'ಮೊಬೈಲ್ಸ್', ml: 'മൊബൈലുകൾ', mr: 'मोबाइल',
    gu: 'મોબાઇલ', bn: 'মোবাইল', or: 'ମୋବାଇଲ', pa: 'ਮੋਬਾਈਲ', as: 'মবাইল', ne: 'मोबाइल',
    kok: 'मोबाइल', mni: 'মবাইল', ur: 'موبائل',
  },
  furniture: {
    hi: 'फर्नीचर', te: 'ఫర్నిచర్', ta: 'தளபாடங்கள்', kn: 'ಪೀಠೋಪಕರಣಗಳು', ml: 'ഫർണിച്ചർ', mr: 'फर्निचर',
    gu: 'ફર્નિચર', bn: 'আসবাবপত্র', or: 'ଆସବାବପତ୍ର', pa: 'ਫਰਨੀਚਰ', as: 'আচবাব', ne: 'फर्निचर',
    kok: 'फर्निचर', mni: 'আচবাব', ur: 'فرنیچر',
  },
  home: {
    hi: 'घर', te: 'ఇల్లు', ta: 'வீடு', kn: 'ಮನೆ', ml: 'വീട്', mr: 'घर', gu: 'ઘર', bn: 'ঘর',
    or: 'ଘର', pa: 'ਘਰ', as: 'ঘৰ', ne: 'घर', kok: 'घर', mni: 'ঘৰ', ur: 'گھر',
  },
  fashion: {
    hi: 'फैशन', te: 'ఫ్యాషన్', ta: 'பேஷன்', kn: 'ಫ್ಯಾಷನ್', ml: 'ഫാഷൻ', mr: 'फॅशन', gu: 'ફેશન',
    bn: 'ফ্যাশন', or: 'ଫ୍ୟାସନ', pa: 'ਫੈਸ਼ਨ', as: 'ফেচন', ne: 'फेसन', kok: 'फॅशन', mni: 'ফেচন', ur: 'فیشن',
  },
  laptops: {
    hi: 'लैपटॉप', te: 'ల్యాప్‌టాప్', ta: 'லேப்டாப்', kn: 'ಲ್ಯಾಪ್‌ಟಾಪ್', ml: 'ലാപ്‌ടോപ്പ്', mr: 'लॅपटॉप',
    gu: 'લેપટોપ', bn: 'ল্যাপটপ', or: 'ଲ୍ୟାପଟପ', pa: 'ਲੈਪਟਾਪ', as: 'লেপটপ', ne: 'ल्यापटप',
    kok: 'लॅपटॉप', mni: 'লেপটপ', ur: 'لیپ ٹاپ',
  },
  business: {
    hi: 'व्यवसाय', te: 'వ్యాపారం', ta: 'வணிகம்', kn: 'ವ್ಯವಹಾರ', ml: 'ബിസിനസ്', mr: 'व्यवसाय', gu: 'વ્યવસાય',
    bn: 'ব্যবসা', or: 'ବ୍ୟବସାୟ', pa: 'ਕਾਰੋਬਾਰ', as: 'ব্যৱসায়', ne: 'व्यापार', kok: 'वेपार', mni: 'ব্যৱসায়', ur: 'کاروبار',
  },
  personal: {
    hi: 'व्यक्तिगत', te: 'వ్యక్తిగత', ta: 'தனிப்பட்ட', kn: 'ವೈಯಕ್ತಿಕ', ml: 'വ്യക്തിഗത', mr: 'वैयक्तिक',
    gu: 'વ્યક્તિગત', bn: 'ব্যক্তিগত', or: 'ବ୍ୟକ୍ତିଗତ', pa: 'ਨਿੱਜੀ', as: 'ব্যক্তিগত', ne: 'व्यक्तिगत',
    kok: 'वैयक्तिक', mni: 'ব্যক্তিগত', ur: 'ذاتی',
  },
  service: {
    hi: 'सेवा', te: 'సేవ', ta: 'சேவை', kn: 'ಸೇವೆ', ml: 'സേവനം', mr: 'सेवा', gu: 'સેવા', bn: 'সেবা',
    or: 'ସେବା', pa: 'ਸੇਵਾ', as: 'সেৱা', ne: 'सेवा', kok: 'सेवा', mni: 'সেৱা', ur: 'سروس',
  },
  other: {
    hi: 'अन्य', te: 'ఇతర', ta: 'மற்றவை', kn: 'ಇತರ', ml: 'മറ്റുള്ളവ', mr: 'इतर', gu: 'અન્ય', bn: 'অন্যান্য',
    or: 'ଅନ୍ୟ', pa: 'ਹੋਰ', as: 'অন্য', ne: 'अन्य', kok: 'हेर', mni: 'অন্য', ur: 'دیگر',
  },
  appliances: {
    hi: 'उपकरण', te: 'పరికరాలు', ta: 'சாதனங்கள்', kn: 'ಉಪಕರಣಗಳು', ml: 'ഉപകരണങ്ങൾ', mr: 'उपकरणे',
    gu: 'ઉપકરણો', bn: 'যন্ত্রপাতি', or: 'ଉପକରଣ', pa: 'ਉਪਕਰਣ', as: 'উপকৰণ', ne: 'उपकरण', kok: 'उपकरणां',
    mni: 'উপকৰণ', ur: 'آلات',
  },
  pets: {
    hi: 'पालतू जानवर', te: 'పెంపు జంతువులు', ta: 'செல்லப்பிராணிகள்', kn: 'ಸಾಕುಪ್ರಾಣಿಗಳು', ml: 'വളർത്തുമൃഗങ്ങൾ',
    mr: 'पाळीव प्राणी', gu: 'પાલતુ પ્રાણીઓ', bn: 'পোষা প্রাণী', or: 'ପୋଷା ପ୍ରାଣୀ', pa: 'ਪਾਲਤੂ ਜਾਨਵਰ',
    as: 'পোহনীয়া জন্তু', ne: 'पाल्तु जनावर', kok: 'पाळीव जनावरां', mni: 'পোহনীয়া জন্তু', ur: 'پالتو جانور',
  },
  watches: {
    hi: 'घड़ियाँ', te: 'గడియారాలు', ta: 'கடிகாரங்கள்', kn: 'ಗಡಿಯಾರಗಳು', ml: 'വാച്ചുകൾ', mr: 'घड्याळे',
    gu: 'ઘડિયાળો', bn: 'ঘড়ি', or: 'ଘଣ୍ଟା', pa: 'ਘੜੀਆਂ', as: 'ঘড়ী', ne: 'घडीहरू', kok: 'घड्याळां', mni: 'ঘড়ী', ur: 'گھڑیاں',
  },
  camera: {
    hi: 'कैमरा', te: 'కెమెరా', ta: 'கேமரா', kn: 'ಕ್ಯಾಮರಾ', ml: 'ക്യാമറ', mr: 'कॅमेरा', gu: 'કેમેરા',
    bn: 'ক্যামেরা', or: 'କ୍ୟାମେରା', pa: 'ਕੈਮਰਾ', as: 'কেমেৰা', ne: 'क्यामेरा', kok: 'कॅमेरा', mni: 'কেমেৰা', ur: 'کیمرا',
  },
  bicycles: {
    hi: 'साइकिल', te: 'సైకిల్', ta: 'சைக்கிள்', kn: 'ಸೈಕಲ್', ml: 'സൈക്കിൾ', mr: 'सायकल', gu: 'સાયકલ',
    bn: 'সাইকেল', or: 'ସାଇକେଲ', pa: 'ਸਾਈਕਲ', as: 'চাইকেল', ne: 'साइकल', kok: 'सायकल', mni: 'চাইকেল', ur: 'سائیکل',
  },
  real_estate: {},
};

// Fix key name: APP_CATEGORIES uses 'real-estate'
CATEGORY_TRANSLATIONS['real-estate'] = {
  hi: 'रियल एस्टेट', te: 'రియల్ ఎస్టేట్', ta: 'ரியல் எஸ்டேட்', kn: 'ರಿಯಲ್ ಎಸ್ಟೇಟ್',
  ml: 'റിയൽ എസ്റ്റേറ്റ്', mr: 'रिअल इस्टेट', gu: 'રિયલ એસ્ટેટ', bn: 'রিয়েল এস্টেট',
  or: 'ରିଅଲ ଏଷ୍ଟେଟ', pa: 'ਰੀਅਲ ਅਸਟੇਟ', as: 'ৰিয়েল এষ্টেট', ne: 'रियल इस्टेट',
  kok: 'रिअल इस्टेट', mni: 'ৰিয়েল এষ্টেট', ur: 'رئیل اسٹیٹ',
};

export const translateCategory = (value: string, label: string, lang: LangKey): string => {
  const hit = CATEGORY_TRANSLATIONS[value]?.[lang];
  if (hit) return hit;
  return localizePosterText(label, lang);
};

const capitalise = (value?: string) => value ? value.charAt(0).toUpperCase() + value.slice(1).toLowerCase() : '';

const money = (value?: number | null) => '₹' + Number(value ?? 0).toLocaleString('en-IN');

export function resolveRegion(location: string): { lang: LangKey; native: string; place: string } {
  const placeParts = (location || '')
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part && part.toLowerCase() !== 'india' && !/^\d{4,8}$/.test(part));

  let stateInfo: { lang: LangKey; native: string } | undefined;
  let stateIndex = -1;
  let resolvedCity: string | null = null;
  for (let i = placeParts.length - 1; i >= 0; i -= 1) {
    const part = placeParts[i];
    let hit = findState(part);
    if (!hit) {
      const cityHit = findStateByCity(part);
      if (cityHit) { hit = cityHit; resolvedCity = part; }
    }
    if (hit) { stateInfo = hit; stateIndex = i; break; }
  }

  const lang = stateInfo?.lang || 'en';
  const native = stateInfo?.native || '';
  let place = placeParts.slice(-2).join(', ');
  if (stateInfo && stateIndex >= 0) {
    const cityParts = resolvedCity ? [resolvedCity] : placeParts.slice(0, stateIndex);
    const city = cityParts.join(', ');
    const localizedCity = city ? localizePosterText(city, lang) : '';
    place = localizedCity ? `${localizedCity}, ${stateInfo.native}` : stateInfo.native;
  } else if (placeParts.length) {
    place = localizePosterText(placeParts.slice(-2).join(', '), lang);
  }
  return { lang, native, place };
}

export function buildRegionalListingPoster(listing: SellListing): RegionalPosterData {
  const details = (listing.details || {}) as Record<string, string>;
  const { lang, place } = resolveRegion(listing.location || '');
  const labels = LABELS[lang];

  const categoryLabel =
    APP_CATEGORIES.find((category) => category.value === listing.category)?.label
    || capitalise((listing.category || '').replace(/[-_]/g, ' '));
  const translatedCategory = translateCategory(listing.category || '', categoryLabel, lang);
  const brand = details.brand?.trim()
    ? details.brand.trim()
    : translatedCategory;

  const conditionKey = (listing.condition || '').toLowerCase();
  const conditionValue = conditionKey === 'new'
    ? labels.new
    : conditionKey === 'used'
      ? labels.used
      : localizePosterText(capitalise(listing.condition), lang);

  const year = details.year || details.modelYear || details.registrationYear || details.manufactureYear || '';
  const facts: { label: string; value: string }[] = [];
  if (year) {
    facts.push({ label: labels.year, value: String(year) });
  } else if (translatedCategory) {
    facts.push({ label: labels.category, value: translatedCategory });
  }
  if (conditionValue) {
    facts.push({ label: labels.condition, value: conditionValue });
  } else if (translatedCategory && !facts.some((fact) => fact.label === labels.category)) {
    facts.push({ label: labels.category, value: translatedCategory });
  }

  let price = '—';
  if (listing.priceType === 'fixed' && listing.price != null) {
    price = money(listing.price);
  } else if (listing.priceType === 'range' && (listing.priceMin != null || listing.priceMax != null)) {
    price = `${money(listing.priceMin)} – ${money(listing.priceMax)}`;
  } else if (listing.price != null) {
    price = money(listing.price);
  }

  return {
    forSale: labels.forSale,
    place,
    brand,
    title: listing.title || '',
    priceLabel: labels.price,
    price,
    facts: facts.slice(0, 2),
    cta: labels.cta,
    language: lang,
  };
}