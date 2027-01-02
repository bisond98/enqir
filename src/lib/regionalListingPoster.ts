import { APP_CATEGORIES } from '@/constants/categories';
import type { SellListing } from '@/modules/sell/types';
import { localizePosterText, type PosterLang as LangKey } from './indicTransliteration';
import { usesSalaryWording } from './salaryWording';

export interface RegionalPosterData {
  forSale: string;
  /** Optional color override for the headline (e.g. red for "Wanted"). */
  headlineColor?: string;
  /** Show the place under the title instead of the top-right corner. */
  headlineTopRight?: boolean;
  /** For Sale listing: draw on the red page instead of the cream page. */
  red?: boolean;
  place: string;
  brand: string;
  /** English category shown small in the top-right corner ("Category - Food"). */
  category?: string;
  title: string;
  priceLabel: string;
  price: string;
  facts: { label: string; value: string; red?: boolean }[];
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

interface StateInfo {
  lang: LangKey;
  native: string;
  /** Regional word for "Salary" (first word when a state has more than one). */
  salary: string;
  /** Regional word for "Needed by" deadline (first word when more than one). */
  deadline: string;
  /** Regional word for "day" (first word when more than one). */
  day: string;
  /** Regional word for "month" (first word when more than one). */
  month: string;
}

/** Salary word used when no state is known, picked by poster language. */
const SALARY_BY_LANG: Record<LangKey, string> = {
  en: 'Salary', hi: 'वेतन', te: 'జీతం', ta: 'சம்பளம்', kn: 'ಸಂಬಳ', ml: 'ശമ്പളം',
  mr: 'पगार', gu: 'પગાર', bn: 'বেতন', or: 'ଦରମା', pa: 'ਤਨਖਾਹ', as: 'দৰমহা',
  ne: 'तलब', kok: 'पगार', mni: 'তলব', ur: 'تنخواہ',
};

/** Deadline word used when no state is known, picked by poster language. */
const DEADLINE_BY_LANG: Record<LangKey, string> = {
  en: 'Needed by', hi: 'समय सीमा', te: 'గడువు', ta: 'காலக்கெடு', kn: 'ಗಡುವು', ml: 'സമയപരിധി',
  mr: 'मुदत', gu: 'સમયમર્યાદા', bn: 'সময়সীমা', or: 'ସମୟସୀମା', pa: 'ਸਮਾਂ ਸੀਮਾ', as: 'সময়সীমা',
  ne: 'समय सीमा', kok: 'मुदत', mni: 'মতম লেপ্পা', ur: 'آخری تاریخ',
};

/** Day / month words used when no state is known, picked by poster language. */
const DAY_BY_LANG: Record<LangKey, string> = {
  en: 'day', hi: 'दिन', te: 'రోజు', ta: 'நாள்', kn: 'ದಿನ', ml: 'ദിവസം',
  mr: 'दिवस', gu: 'દિવસ', bn: 'দিন', or: 'ଦିନ', pa: 'ਦਿਨ', as: 'দিন',
  ne: 'दिन', kok: 'दीस', mni: 'নুমিৎ', ur: 'دن',
};
const MONTH_BY_LANG: Record<LangKey, string> = {
  en: 'month', hi: 'महीना', te: 'నెల', ta: 'மாதம்', kn: 'ತಿಂಗಳು', ml: 'മാസം',
  mr: 'महिना', gu: 'મહિનો', bn: 'মাস', or: 'ମାସ', pa: 'ਮਹੀਨਾ', as: 'মাহ',
  ne: 'महिना', kok: 'म्हयनो', mni: 'থা', ur: 'مہینہ',
};

const STATES: Record<string, StateInfo> = {
  'Andhra Pradesh': { lang: 'te', native: 'ఆంధ్రప్రదేశ్', salary: 'జీతం', deadline: 'గడువు', day: 'రోజు', month: 'నెల' },
  'Arunachal Pradesh': { lang: 'en', native: 'ཨ་རུ་ན་ཅལ་མངའ་སྡེ', salary: 'ཕོགས', deadline: 'དུས་བཀག', day: 'ཉིན་མ', month: 'ཟླ་བ' },
  Assam: { lang: 'as', native: 'অসম', salary: 'দৰমহা', deadline: 'সময়সীমা', day: 'দিন', month: 'মাহ' },
  Bihar: { lang: 'hi', native: 'बिहार', salary: 'वेतन', deadline: 'समय सीमा', day: 'दिन', month: 'महीना' },
  Chhattisgarh: { lang: 'hi', native: 'छत्तीसगढ़', salary: 'वेतन', deadline: 'समय सीमा', day: 'दिन', month: 'महीना' },
  Goa: { lang: 'kok', native: 'गोंय', salary: 'पगार', deadline: 'मुदत', day: 'दीस', month: 'म्हयनो' },
  Gujarat: { lang: 'gu', native: 'ગુજરાત', salary: 'પગાર', deadline: 'સમયમર્યાદા', day: 'દિવસ', month: 'મહિનો' },
  Haryana: { lang: 'hi', native: 'हरियाणा', salary: 'वेतन', deadline: 'समय सीमा', day: 'दिन', month: 'महीना' },
  'Himachal Pradesh': { lang: 'hi', native: 'हिमाचल प्रदेश', salary: 'वेतन', deadline: 'समय सीमा', day: 'दिन', month: 'महीना' },
  Jharkhand: { lang: 'hi', native: 'झारखंड', salary: 'वेतन', deadline: 'समय सीमा', day: 'दिन', month: 'महीना' },
  Karnataka: { lang: 'kn', native: 'ಕರ್ನಾಟಕ', salary: 'ಸಂಬಳ', deadline: 'ಗಡುವು', day: 'ದಿನ', month: 'ತಿಂಗಳು' },
  Kerala: { lang: 'ml', native: 'കേരളം', salary: 'ശമ്പളം', deadline: 'സമയപരിധി', day: 'ദിവസം', month: 'മാസം' },
  'Madhya Pradesh': { lang: 'hi', native: 'मध्य प्रदेश', salary: 'वेतन', deadline: 'समय सीमा', day: 'दिन', month: 'महीना' },
  Maharashtra: { lang: 'mr', native: 'महाराष्ट्र', salary: 'पगार', deadline: 'मुदत', day: 'दिवस', month: 'महिना' },
  Manipur: { lang: 'mni', native: 'ꯃꯅꯤꯄꯨꯔ', salary: 'তলব', deadline: 'মতম লেপ্পা', day: 'নুমিৎ', month: 'থা' },
  Meghalaya: { lang: 'en', native: 'মেঘালয়', salary: 'তুলোপ', deadline: 'পোর', day: 'স্ঙ্গি', month: 'ব্নাই' },
  Mizoram: { lang: 'en', native: 'মিজোরাম', salary: 'হ্লহ', deadline: 'হুন তিহ ত্লাম', day: 'নি', month: 'থ্লা' },
  Nagaland: { lang: 'en', native: 'নাগালেণ্ড', salary: 'দৰমহা', deadline: 'সময়সীমা', day: 'দিন', month: 'মাহ' },
  Odisha: { lang: 'or', native: 'ଓଡ଼ିଶା', salary: 'ଦରମା', deadline: 'ସମୟସୀମା', day: 'ଦିନ', month: 'ମାସ' },
  Punjab: { lang: 'pa', native: 'ਪੰਜਾਬ', salary: 'ਤਨਖਾਹ', deadline: 'ਸਮਾਂ ਸੀਮਾ', day: 'ਦਿਨ', month: 'ਮਹੀਨਾ' },
  Rajasthan: { lang: 'hi', native: 'राजस्थान', salary: 'वेतन', deadline: 'समय सीमा', day: 'दिन', month: 'महीना' },
  Sikkim: { lang: 'ne', native: 'सिक्किम', salary: 'तलब', deadline: 'समय सीमा', day: 'दिन', month: 'महिना' },
  'Tamil Nadu': { lang: 'ta', native: 'தமிழ்நாடு', salary: 'சம்பளம்', deadline: 'காலக்கெடு', day: 'நாள்', month: 'மாதம்' },
  Telangana: { lang: 'te', native: 'తెలంగాణ', salary: 'జీతం', deadline: 'గడువు', day: 'రోజు', month: 'నెల' },
  Tripura: { lang: 'bn', native: 'ত্রিপুরা', salary: 'বেতন', deadline: 'সময়সীমা', day: 'দিন', month: 'মাস' },
  'Uttar Pradesh': { lang: 'hi', native: 'उत्तर प्रदेश', salary: 'वेतन', deadline: 'समय सीमा', day: 'दिन', month: 'महीना' },
  Uttarakhand: { lang: 'hi', native: 'उत्तराखंड', salary: 'वेतन', deadline: 'समय सीमा', day: 'दिन', month: 'महीना' },
  'West Bengal': { lang: 'bn', native: 'পশ্চিমবঙ্গ', salary: 'বেতন', deadline: 'সময়সীমা', day: 'দিন', month: 'মাস' },
  'Andaman and Nicobar Islands': { lang: 'en', native: 'अंडमान और निकोबार द्वीपसमूह', salary: 'சம்பளம்', deadline: 'समय सीमा', day: 'दिन', month: 'महीना' },
  Chandigarh: { lang: 'pa', native: 'ਚੰਡੀਗੜ੍ਹ', salary: 'ਤਨਖਾਹ', deadline: 'ਸਮਾਂ ਸੀਮਾ', day: 'ਦਿਨ', month: 'ਮਹੀਨਾ' },
  'Dadra and Nagar Haveli and Daman and Diu': { lang: 'gu', native: 'દાદરા અને નગર હવેલી અને દમણ અને દીવ', salary: 'પગાર', deadline: 'સમયમર્યાદા', day: 'દિવસ', month: 'મહિનો' },
  Delhi: { lang: 'hi', native: 'दिल्ली', salary: 'वेतन', deadline: 'समय सीमा', day: 'दिन', month: 'महीना' },
  'Jammu and Kashmir': { lang: 'ur', native: 'جۆم تہٕ کٔشیٖر', salary: 'تنخواہ', deadline: 'آخری تاریخ', day: 'دۄہ', month: 'رٮ۪تھ' },
  Ladakh: { lang: 'en', native: 'ལ་དྭགས', salary: 'ཕོགས', deadline: 'དུས་བཀག', day: 'ཉིན་མ', month: 'ཟླ་བ' },
  Lakshadweep: { lang: 'ml', native: 'ലക്ഷദ്വീപ്', salary: 'ശമ്പളം', deadline: 'സമയപരിധി', day: 'ദിവസം', month: 'മാസം' },
  Puducherry: { lang: 'ta', native: 'புதுச்சேரி', salary: 'சம்பளம்', deadline: 'காலக்கெடு', day: 'நாள்', month: 'மாதம்' },
};

/** State and UT names, for search location parsing ("cars in kerala"). */
export const STATE_NAMES: string[] = Object.keys(STATES);

const STATE_ALIASES: Record<string, string> = {
  orissa: 'Odisha', 'nct of delhi': 'Delhi', 'new delhi': 'Delhi',
  'jammu kashmir': 'Jammu and Kashmir', 'andaman nicobar islands': 'Andaman and Nicobar Islands',
  'dadra nagar haveli daman diu': 'Dadra and Nagar Haveli and Daman and Diu',
  'dadra and nagar haveli': 'Dadra and Nagar Haveli and Daman and Diu', pondicherry: 'Puducherry',
  bombay: 'Maharashtra', calcutta: 'West Bengal', madras: 'Tamil Nadu',
};

const normalize = (value: string) => value.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();

const STATE_LOOKUP = new Map<string, StateInfo>();
for (const [name, info] of Object.entries(STATES)) STATE_LOOKUP.set(normalize(name), info);
const ALIAS_LOOKUP = new Map<string, StateInfo>();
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

// District names in the local language (English district -> local word), per
// state/UT. Used for the place line on regional posters. Meghalaya, Mizoram,
// Nagaland and Arunachal Pradesh have English district names, so they are not
// listed. Keys are normalised with `normalize` below.
const DISTRICTS: Record<string, Record<string, string>> = {
  'Andhra Pradesh': {
    'Alluri Sitharama Raju': 'అల్లూరి సీతారామరాజు', Anakapalli: 'అనకాపల్లి', Ananthapuramu: 'అనంతపురం',
    Annamayya: 'అన్నమయ్య', Bapatla: 'బాపట్ల', Chittoor: 'చిత్తూరు', Konaseema: 'కోనసీమ',
    'East Godavari': 'తూర్పు గోదావరి', Eluru: 'ఏలూరు', Guntur: 'గుంటూరు', Kakinada: 'కాకినాడ',
    Krishna: 'కృష్ణా', Kurnool: 'కర్నూలు', Nandyal: 'నంద్యాల', NTR: 'ఎన్టీఆర్', Palnadu: 'పల్నాడు',
    'Parvathipuram Manyam': 'పార్వతీపురం మన్యం', Prakasam: 'ప్రకాశం', 'YSR Kadapa': 'వైఎస్ఆర్ కడప',
    'Sri Sathya Sai': 'శ్రీ సత్యసాయి', Srikakulam: 'శ్రీకాకుళం', Tirupati: 'తిరుపతి',
    Visakhapatnam: 'విశాఖపట్నం', Vizianagaram: 'విజయనగరం', 'West Godavari': 'పశ్చిమ గోదావరి',
    'Sri Potti Sriramulu Nellore': 'శ్రీ పొట్టి శ్రీరాములు నెల్లూరు',
    // common uses
    Vizag: 'విశాఖపట్నం', Vijayawada: 'ఎన్‌టీఆర్', Nellore: 'శ్రీ పొట్టి శ్రీరాములు నెల్లూరు',
    Anantapur: 'అనంతపురం', Kadapa: 'వైఎస్ఆర్ కడప',
  },
  Assam: {
    Bajali: 'বজালী', Baksa: 'বাক্সা', Barpeta: 'বৰপেটা', Biswanath: 'বিশ্বনাথ', Bongaigaon: 'বঙাইগাঁও',
    Cachar: 'কাছাৰ', Charaideo: 'চৰাইদেউ', Chirang: 'চিৰাং', Darrang: 'দৰং', Dhemaji: 'ধেমাজি',
    Dhubri: 'ধুবৰী', Dibrugarh: 'ডিব্ৰুগড়', 'Dima Hasao': 'ডিমা হাচাও', Goalpara: 'গোৱালপাৰা',
    Golaghat: 'গোলাঘাট', Hailakandi: 'হাইলাকান্দি', Hojai: 'হোজাই', Jorhat: 'যোৰহাট', Kamrup: 'কামৰূপ',
    'Kamrup Metropolitan': 'কামৰূপ মহানগৰ', 'Karbi Anglong': 'কাৰ্বি আংলং', Kokrajhar: 'কোকৰাঝাৰ',
    Lakhimpur: 'লখিমপুৰ', Majuli: 'মাজুলী', Morigaon: 'মৰিগাঁও', Nagaon: 'নগাঁও', Nalbari: 'নলবাৰী',
    Sivasagar: 'শিৱসাগৰ', Sonitpur: 'শোণিতপুৰ', 'South Salmara-Mankachar': 'দক্ষিণ শালমাৰা-মানকাচৰ',
    Tinsukia: 'তিনিচুকীয়া', Tamulpur: 'তামুলপুৰ', Udalguri: 'ওদালগুৰি',
    'West Karbi Anglong': 'পশ্চিম কাৰ্বি আংলং',
    Guwahati: 'কামৰূপ মহানগৰ', Silchar: 'কাছাৰ', Tezpur: 'শোণিতপুৰ',
  },
  Bihar: {
    Araria: 'अररिया', Arwal: 'अरवल', Aurangabad: 'औरंगाबाद', Banka: 'बांका', Begusarai: 'बेगूसराय',
    Bhagalpur: 'भागलपुर', Bhojpur: 'भोजपुर', Buxar: 'बक्सर', Darbhanga: 'दरभंगा',
    'East Champaran': 'पूर्वी चंपारण', Gaya: 'गया', Gopalganj: 'गोपालगंज', Jamui: 'जमुई',
    Jehanabad: 'जहानाबाद', Kaimur: 'कैमूर', Katihar: 'कटिहार', Khagaria: 'खगड़िया', Kishanganj: 'किशनगंज',
    Lakhisarai: 'लखीसराय', Madhepura: 'मधेपुरा', Madhubani: 'मधुबनी', Munger: 'मुंगेर',
    Muzaffarpur: 'मुजफ्फरपुर', Nalanda: 'नालंदा', Nawada: 'नवादा', Patna: 'पटना', Purnia: 'पूर्णिया',
    Rohtas: 'रोहतास', Saharsa: 'सहरसा', Samastipur: 'समस्तीपुर', Saran: 'सारण', Sheikhpura: 'शेखपुरा',
    Sheohar: 'शिवहर', Sitamarhi: 'सीतामढ़ी', Siwan: 'सीवान', Supaul: 'सुपौल', Vaishali: 'वैशाली',
    'West Champaran': 'पश्चिम चंपारण',
  },
  Chandigarh: {
    Chandigarh: 'ਚੰਡੀਗੜ੍ਹ',
  },
  Chhattisgarh: {
    Balod: 'बलोद', 'Baloda Bazar-Bhatapara': 'बलौदाबाजार-भाटापारा',
    'Balrampur-Ramanujganj': 'बलरामपुर-रामानुजगंज', Bastar: 'बस्तर', Bemetara: 'बेमेतरा',
    Bijapur: 'बीजापुर', Bilaspur: 'बिलासपुर', Dantewada: 'दंतेवाड़ा', Dhamtari: 'धमतरी', Durg: 'दुर्ग',
    Gariaband: 'गरियाबंद', 'Gaurela-Pendra-Marwahi': 'गौरेला-पेंड्रा-मरवाही',
    'Janjgir-Champa': 'जांजगीर-चांपा', Jashpur: 'जशपुर', Kabirdham: 'कबीरधाम', Kanker: 'कांकेर',
    'Khairagarh-Chhuikhadan-Gandai': 'खैरागढ़-छुईखदान-गंडई', Kondagaon: 'कोंडागांव', Korba: 'कोरबा',
    Koriya: 'कोरिया', Mahasamund: 'महासमुंद',
    'Manendragarh-Chirmiri-Bharatpur': 'मनेन्द्रगढ़-चिरमिरी-भरतपुर',
    'Mohla-Manpur-Ambagarh Chowki': 'मोहला-मानपुर-अंबागढ़ चौकी', Mungeli: 'मुंगेली', Narayanpur: 'नारायणपुर',
    Raigarh: 'रायगढ़', Raipur: 'रायपुर', Rajnandgaon: 'राजनांदगांव', Sakti: 'सक्ती',
    'Sarangarh-Bilaigarh': 'सारंगढ़-बिलाईगढ़', Sukma: 'सुकमा', Surajpur: 'सूरजपुर', Surguja: 'सरगुजा',
    Bhilai: 'दुर्ग', Jagdalpur: 'बस्तर', Ambikapur: 'सरगुजा',
  },
  'Dadra and Nagar Haveli and Daman and Diu': {
    'Dadra and Nagar Haveli': 'દાદરા અને નગર હવેલી', Daman: 'દમણ', Diu: 'દીવ',
  },
  Delhi: {
    'Central Delhi': 'मध्य दिल्ली', 'East Delhi': 'पूर्वी दिल्ली', 'New Delhi': 'नई दिल्ली',
    'North Delhi': 'उत्तरी दिल्ली', 'North East Delhi': 'उत्तर पूर्वी दिल्ली',
    'North West Delhi': 'उत्तर पश्चिमी दिल्ली', Shahdara: 'शाहदरा', 'South Delhi': 'दक्षिणी दिल्ली',
    'South East Delhi': 'दक्षिण पूर्वी दिल्ली', 'South West Delhi': 'दक्षिण पश्चिमी दिल्ली',
    'West Delhi': 'पश्चिमी दिल्ली',
  },
  Goa: {
    'North Goa': 'उत्तर गोंय', 'South Goa': 'दक्षिण गोंय',
  },
  Gujarat: {
    Ahmedabad: 'અમદાવાદ', Amreli: 'અમરેલી', Anand: 'આણંદ', Aravalli: 'અરવલ્લી',
    Banaskantha: 'બનાસકાંઠા', Bharuch: 'ભરૂચ', Bhavnagar: 'ભાવનગર', Botad: 'બોટાદ',
    'Chhota Udaipur': 'છોટા ઉદેપુર', Dahod: 'દાહોદ', Dang: 'ડાંગ', 'Devbhumi Dwarka': 'દેવભૂમિ દ્વારકા',
    Gandhinagar: 'ગાંધીનગર', 'Gir Somnath': 'ગીર સોમનાથ', Jamnagar: 'જામનગર', Junagadh: 'જૂનાગઢ',
    Kachchh: 'કચ્છ', Kheda: 'ખેડા', Mahisagar: 'મહીસાગર', Mehsana: 'મહેસાણા', Morbi: 'મોરબી',
    Narmada: 'નર્મદા', Navsari: 'નવસારી', Panchmahal: 'પંચમહાલ', Patan: 'પાટણ', Porbandar: 'પોરબંદર',
    Rajkot: 'રાજકોટ', Sabarkantha: 'સાબરકાંઠા', Surat: 'સુરત', Surendranagar: 'સુરેન્દ્રનગર',
    Tapi: 'તાપી', Vadodara: 'વડોદરા', Valsad: 'વલસાડ', Baroda: 'વડોદરા',
  },
  Haryana: {
    Ambala: 'अंबाला', Bhiwani: 'भिवानी', 'Charkhi Dadri': 'चरखी दादरी', Faridabad: 'फरीदाबाद',
    Fatehabad: 'फतेहाबाद', Gurugram: 'गुरुग्राम', Hisar: 'हिसार', Jhajjar: 'झज्जर', Jind: 'जींद',
    Kaithal: 'कैथल', Karnal: 'करनाल', Kurukshetra: 'कुरुक्षेत्र', Mahendragarh: 'महेंद्रगढ़', Nuh: 'नूंह',
    Palwal: 'पलवल', Panchkula: 'पंचकूला', Panipat: 'पानीपत', Rewari: 'रेवाड़ी', Rohtak: 'रोहतक',
    Sirsa: 'सिरसा', Sonipat: 'सोनीपत', Yamunanagar: 'यमुनानगर', Gurgaon: 'गुरुग्राम',
  },
  'Himachal Pradesh': {
    Bilaspur: 'बिलासपुर', Chamba: 'चंबा', Hamirpur: 'हमीरपुर', Kangra: 'कांगड़ा', Kinnaur: 'किन्नौर',
    Kullu: 'कुल्लू', 'Lahaul and Spiti': 'लाहौल और स्पीति', Mandi: 'मंडी', Shimla: 'शिमला',
    Sirmaur: 'सिरमौर', Solan: 'सोलन', Una: 'ऊना',
  },
  'Jammu and Kashmir': {
    Anantnag: 'अनंतनाग', Bandipora: 'बांदीपोरा', Baramulla: 'बारामूला', Budgam: 'बडगाम', Doda: 'डोडा',
    Ganderbal: 'गांदरबल', Jammu: 'जम्मू', Kathua: 'कठुआ', Kishtwar: 'किश्तवाड़', Kulgam: 'कुलगाम',
    Kupwara: 'कुपवाड़ा', Poonch: 'पुंछ', Pulwama: 'पुलवामा', Rajouri: 'राजौरी', Ramban: 'रामबन',
    Reasi: 'रियासी', Samba: 'सांबा', Shopian: 'शोपियां', Srinagar: 'श्रीनगर', Udhampur: 'उधमपुर',
  },
  Jharkhand: {
    Bokaro: 'बोकारो', Chatra: 'चतरा', Deoghar: 'देवघर', Dhanbad: 'धनबाद', Dumka: 'दुमका',
    'East Singhbhum': 'पूर्वी सिंहभूम', Garhwa: 'गढ़वा', Giridih: 'गिरिडीह', Godda: 'गोड्डा', Gumla: 'गुमला',
    Hazaribagh: 'हजारीबाग', Jamtara: 'जामताड़ा', Khunti: 'खूंटी', Koderma: 'कोडरमा', Latehar: 'लातेहार',
    Lohardaga: 'लोहरदगा', Pakur: 'पाकुड़', Palamu: 'पलामू', Ramgarh: 'रामगढ़', Ranchi: 'रांची',
    Sahibganj: 'साहिबगंज', 'Saraikela-Kharsawan': 'सरायकेला-खरसावां', Simdega: 'सिमडेगा',
    'West Singhbhum': 'पश्चिमी सिंहभूम', Jamshedpur: 'पूर्वी सिंहभूम',
  },
  Karnataka: {
    Bagalkot: 'ಬಾಗಲಕೋಟೆ', Ballari: 'ಬಳ್ಳಾರಿ', Belagavi: 'ಬೆಳಗಾವಿ', 'Bengaluru Rural': 'ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ',
    'Bengaluru Urban': 'ಬೆಂಗಳೂರು ನಗರ', Bidar: 'ಬೀದರ್', Chamarajanagar: 'ಚಾಮರಾಜನಗರ',
    Chikkaballapur: 'ಚಿಕ್ಕಬಳ್ಳಾಪುರ', Chikkamagaluru: 'ಚಿಕ್ಕಮಗಳೂರು', Chitradurga: 'ಚಿತ್ರದುರ್ಗ',
    'Dakshina Kannada': 'ದಕ್ಷಿಣ ಕನ್ನಡ', Davanagere: 'ದಾವಣಗೆರೆ', Dharwad: 'ಧಾರವಾಡ', Gadag: 'ಗದಗ',
    Hassan: 'ಹಾಸನ', Haveri: 'ಹಾವೇರಿ', Kalaburagi: 'ಕಲಬುರಗಿ', Kodagu: 'ಕೊಡಗು', Kolar: 'ಕೋಲಾರ',
    Koppal: 'ಕೊಪ್ಪಳ', Mandya: 'ಮಂಡ್ಯ', Mysuru: 'ಮೈಸೂರು', Raichur: 'ರಾಯಚೂರು', Ramanagara: 'ರಾಮನಗರ',
    Shivamogga: 'ಶಿವಮೊಗ್ಗ', Tumakuru: 'ತುಮಕೂರು', Udupi: 'ಉಡುಪಿ', 'Uttara Kannada': 'ಉತ್ತರ ಕನ್ನಡ',
    Vijayanagara: 'ವಿಜಯನಗರ', Vijayapura: 'ವಿಜಯಪುರ', Yadgir: 'ಯಾದಗಿರಿ',
    Bangalore: 'ಬೆಂಗಳೂರು ನಗರ', Bengaluru: 'ಬೆಂಗಳೂರು ನಗರ', Mysore: 'ಮೈಸೂರು', Mangalore: 'ದಕ್ಷಿಣ ಕನ್ನಡ',
    Mangaluru: 'ದಕ್ಷಿಣ ಕನ್ನಡ', Belgaum: 'ಬೆಳಗಾವಿ', Gulbarga: 'ಕಲಬುರಗಿ', Bellary: 'ಬಳ್ಳಾರಿ',
    Bijapur: 'ವಿಜಯಪುರ', Shimoga: 'ಶಿವಮೊಗ್ಗ', Tumkur: 'ತುಮಕೂರು', Chikmagalur: 'ಚಿಕ್ಕಮಗಳೂರು', Coorg: 'ಕೊಡಗು',
    Hubli: 'ಧಾರವಾಡ', 'Hubli-Dharwad': 'ಧಾರವಾಡ',
  },
  Kerala: {
    Thiruvananthapuram: 'തിരുവനന്തപുരം', Kollam: 'കൊല്ലം', Pathanamthitta: 'പത്തനംതിട്ട',
    Alappuzha: 'ആലപ്പുഴ', Kottayam: 'കോട്ടയം', Idukki: 'ഇടുക്കി', Ernakulam: 'എറണാകുളം',
    Thrissur: 'തൃശ്ശൂർ', Palakkad: 'പാലക്കാട്', Malappuram: 'മലപ്പുറം', Kozhikode: 'കോഴിക്കോട്',
    Wayanad: 'വയനാട്', Kannur: 'കണ്ണൂർ', Kasaragod: 'കാസർഗോഡ്',
    Trivandrum: 'തിരുവനന്തപുരം', Calicut: 'കോഴിക്കോട്', Kochi: 'എറണാകുളം', Cochin: 'എറണാകുളം',
    Alleppey: 'ആലപ്പുഴ',
  },
  Ladakh: {
    Leh: 'लेह', Kargil: 'कारगिल', Nubra: 'नुब्रा', Changthang: 'चांगथांग', Drass: 'द्रास', Sham: 'शाम',
    Zanskar: 'ज़ांस्कर',
  },
  Lakshadweep: {
    Lakshadweep: 'ലക്ഷദ്വീപ്',
  },
  'Madhya Pradesh': {
    'Agar Malwa': 'आगर मालवा', Alirajpur: 'अलीराजपुर', Anuppur: 'अनूपपुर', Ashoknagar: 'अशोकनगर',
    Balaghat: 'बालाघाट', Barwani: 'बड़वानी', Betul: 'बैतूल', Bhind: 'भिंड', Bhopal: 'भोपाल',
    Burhanpur: 'बुरहानपुर', Chhatarpur: 'छतरपुर', Chhindwara: 'छिंदवाड़ा', Damoh: 'दमोह', Datia: 'दतिया',
    Dewas: 'देवास', Dhar: 'धार', Dindori: 'डिंडोरी', Guna: 'गुना', Gwalior: 'ग्वालियर', Harda: 'हरदा',
    Indore: 'इंदौर', Jabalpur: 'जबलपुर', Jhabua: 'झाबुआ', Katni: 'कटनी', Khandwa: 'खंडवा',
    Khargone: 'खरगोन', Maihar: 'मैहर', Mandla: 'मंडला', Mandsaur: 'मंदसौर', Mauganj: 'मऊगंज',
    Morena: 'मुरैना', Narmadapuram: 'नर्मदापुरम', Narsinghpur: 'नरसिंहपुर', Neemuch: 'नीमच', Niwari: 'निवाड़ी',
    Pandhurna: 'पांढुर्णा', Panna: 'पन्ना', Raisen: 'रायसेन', Rajgarh: 'राजगढ़', Ratlam: 'रतलाम',
    Rewa: 'रीवा', Sagar: 'सागर', Satna: 'सतना', Sehore: 'सीहोर', Seoni: 'सिवनी', Shahdol: 'शहडोल',
    Shajapur: 'शाजापुर', Sheopur: 'श्योपुर', Shivpuri: 'शिवपुरी', Sidhi: 'सीधी', Singrauli: 'सिंगरौली',
    Tikamgarh: 'टीकमगढ़', Ujjain: 'उज्जैन', Umaria: 'उमरिया', Vidisha: 'विदिशा',
  },
  Maharashtra: {
    Ahilyanagar: 'अहिल्यानगर', Akola: 'अकोला', Amravati: 'अमरावती', Beed: 'बीड', Bhandara: 'भंडारा',
    Buldhana: 'बुलढाणा', Chandrapur: 'चंद्रपूर', 'Chhatrapati Sambhajinagar': 'छत्रपती संभाजीनगर',
    Dharashiv: 'धाराशिव', Dhule: 'धुळे', Gadchiroli: 'गडचिरोली', Gondia: 'गोंदिया', Hingoli: 'हिंगोली',
    Jalgaon: 'जळगाव', Jalna: 'जालना', Kolhapur: 'कोल्हापूर', Latur: 'लातूर', 'Mumbai City': 'मुंबई शहर',
    'Mumbai Suburban': 'मुंबई उपनगर', Nagpur: 'नागपूर', Nanded: 'नांदेड', Nandurbar: 'नंदुरबार',
    Nashik: 'नाशिक', Palghar: 'पालघर', Parbhani: 'परभणी', Pune: 'पुणे', Raigad: 'रायगड',
    Ratnagiri: 'रत्नागिरी', Sangli: 'सांगली', Satara: 'सातारा', Sindhudurg: 'सिंधुदुर्ग', Solapur: 'सोलापूर',
    Thane: 'ठाणे', Wardha: 'वर्धा', Washim: 'वाशिम', Yavatmal: 'यवतमाळ',
    Mumbai: 'मुंबई शहर', 'Navi Mumbai': 'ठाणे', Aurangabad: 'छत्रपती संभाजीनगर', Osmanabad: 'धाराशिव',
  },
  Manipur: {
    'Imphal West': 'ইম্ফল পশ্চিম', 'Imphal East': 'ইম্ফল পূর্ব', Thoubal: 'থৌবল', Bishnupur: 'বিষ্ণুপুর',
    Kakching: 'কাকচিং', Jiribam: 'জিরিবাম', Chandel: 'চান্দেল', Churachandpur: 'চুরাচাঁদপুর',
    Senapati: 'সেনাপতি', Tamenglong: 'তামেংলং', Tengnoupal: 'তেংনৌপাল', Ukhrul: 'উখরুল',
    Kamjong: 'কামজং', Noney: 'ননি', Pherzawl: 'ফেরজল', Kangpokpi: 'কাংপোকপি', Imphal: 'ইম্ফল পশ্চিম',
  },
  Odisha: {
    Angul: 'ଅନୁଗୁଳ', Boudh: 'ବୌଦ୍ଧ', Balangir: 'ବଲାଙ୍ଗୀର', Bargarh: 'ବରଗଡ଼', Balasore: 'ବାଲେଶ୍ୱର',
    Bhadrak: 'ଭଦ୍ରକ', Cuttack: 'କଟକ', Deogarh: 'ଦେବଗଡ଼', Dhenkanal: 'ଢେଙ୍କାନାଳ', Ganjam: 'ଗଞ୍ଜାମ',
    Gajapati: 'ଗଜପତି', Jharsuguda: 'ଝାରସୁଗୁଡ଼ା', Jajpur: 'ଯାଜପୁର', Jagatsinghpur: 'ଜଗତସିଂହପୁର',
    Khordha: 'ଖୋର୍ଦ୍ଧା', Kendujhar: 'କେନ୍ଦୁଝର', Kalahandi: 'କଳାହାଣ୍ଡି', Kandhamal: 'କନ୍ଧମାଳ',
    Koraput: 'କୋରାପୁଟ', Kendrapara: 'କେନ୍ଦ୍ରାପଡ଼ା', Malkangiri: 'ମାଲକାନଗିରି', Mayurbhanj: 'ମୟୂରଭଞ୍ଜ',
    Nabarangpur: 'ନବରଙ୍ଗପୁର', Nuapada: 'ନୂଆପଡ଼ା', Nayagarh: 'ନୟାଗଡ଼', Puri: 'ପୁରୀ', Rayagada: 'ରାୟଗଡ଼ା',
    Sambalpur: 'ସମ୍ବଲପୁର', Subarnapur: 'ସୁବର୍ଣ୍ଣପୁର', Sundargarh: 'ସୁନ୍ଦରଗଡ଼', Bolangir: 'ବଲାଙ୍ଗୀର',
    Bhubaneswar: 'ଖୋର୍ଦ୍ଧା', Berhampur: 'ଗଞ୍ଜାମ', Brahmapur: 'ଗଞ୍ଜାମ', Rourkela: 'ସୁନ୍ଦରଗଡ଼',
  },
  Puducherry: {
    Puducherry: 'புதுச்சேரி', Karaikal: 'காரைக்கால்', Pondicherry: 'புதுச்சேரி',
  },
  Punjab: {
    Amritsar: 'ਅੰਮ੍ਰਿਤਸਰ', Barnala: 'ਬਰਨਾਲਾ', Bathinda: 'ਬਠਿੰਡਾ', Faridkot: 'ਫਰੀਦਕੋਟ',
    'Fatehgarh Sahib': 'ਫਤਿਹਗੜ੍ਹ ਸਾਹਿਬ', Fazilka: 'ਫਾਜ਼ਿਲਕਾ', Ferozepur: 'ਫਿਰੋਜ਼ਪੁਰ',
    Gurdaspur: 'ਗੁਰਦਾਸਪੁਰ', Hoshiarpur: 'ਹੁਸ਼ਿਆਰਪੁਰ', Jalandhar: 'ਜਲੰਧਰ', Kapurthala: 'ਕਪੂਰਥਲਾ',
    Ludhiana: 'ਲੁਧਿਆਣਾ', Malerkotla: 'ਮਲੇਰਕੋਟਲਾ', Mansa: 'ਮਾਨਸਾ', Moga: 'ਮੋਗਾ',
    'Sri Muktsar Sahib': 'ਸ੍ਰੀ ਮੁਕਤਸਰ ਸਾਹਿਬ', Pathankot: 'ਪਠਾਨਕੋਟ', Patiala: 'ਪਟਿਆਲਾ',
    Rupnagar: 'ਰੂਪਨਗਰ', 'Sahibzada Ajit Singh Nagar': 'ਸਾਹਿਬਜ਼ਾਦਾ ਅਜੀਤ ਸਿੰਘ ਨਗਰ',
    Sangrur: 'ਸੰਗਰੂਰ', 'Shaheed Bhagat Singh Nagar': 'ਸ਼ਹੀਦ ਭਗਤ ਸਿੰਘ ਨਗਰ',
    'Tarn Taran': 'ਤਰਨ ਤਾਰਨ', Mohali: 'ਸਾਹਿਬਜ਼ਾਦਾ ਅਜੀਤ ਸਿੰਘ ਨਗਰ', Muktsar: 'ਸ੍ਰੀ ਮੁਕਤਸਰ ਸਾਹਿਬ',
  },
  Rajasthan: {
    Ajmer: 'अजमेर', Alwar: 'अलवर', Anupgarh: 'अनूपगढ़', Balotra: 'बालोतरा', Banswara: 'बांसवाड़ा',
    Baran: 'बारां', Barmer: 'बाड़मेर', Beawar: 'ब्यावर', Bharatpur: 'भरतपुर', Bhilwara: 'भीलवाड़ा',
    Bikaner: 'बीकानेर', Bundi: 'बूंदी', Chittorgarh: 'चित्तौड़गढ़', Churu: 'चूरू', Dausa: 'दौसा', Deeg: 'डीग',
    Dholpur: 'धौलपुर', 'Didwana-Kuchaman': 'डीडवाना-कुचामन', Dudu: 'दूदू', Dungarpur: 'डूंगरपुर',
    'Gangapur City': 'गंगापुर सिटी', Hanumangarh: 'हनुमानगढ़', Jaipur: 'जयपुर', Jaisalmer: 'जैसलमेर',
    Jalore: 'जालौर', Jhalawar: 'झालावाड़', Jhunjhunu: 'झुंझुनूं', Jodhpur: 'जोधपुर', Karauli: 'करौली',
    Kekri: 'केकड़ी', 'Khairthal-Tijara': 'खैरथल-तिजारा', Kota: 'कोटा', 'Kotputli-Behror': 'कोटपूतली-बहरोड़',
    Nagaur: 'नागौर', 'Neem Ka Thana': 'नीम का थाना', Pali: 'पाली', Phalodi: 'फलोदी',
    Pratapgarh: 'प्रतापगढ़', Rajsamand: 'राजसमंद', Salumbar: 'सलूम्बर', Sanchore: 'सांचौर',
    'Sawai Madhopur': 'सवाई माधोपुर', Shahpura: 'शाहपुरा', Sikar: 'सीकर', Sirohi: 'सिरोही',
    'Sri Ganganagar': 'श्रीगंगानगर', Tonk: 'टोंक', Udaipur: 'उदयपुर',
  },
  Sikkim: {
    Gangtok: 'गान्तोक', Pakyong: 'पाक्योङ', Namchi: 'नाम्ची', Gyalshing: 'गेजिङ', Soreng: 'सोरेङ',
    Mangan: 'मंगन',
  },
  'Tamil Nadu': {
    Ariyalur: 'அரியலூர்', Chengalpattu: 'செங்கல்பட்டு', Chennai: 'சென்னை', Coimbatore: 'கோயம்புத்தூர்',
    Cuddalore: 'கடலூர்', Dharmapuri: 'தருமபுரி', Dindigul: 'திண்டுக்கல்', Erode: 'ஈரோடு',
    Kallakurichi: 'கள்ளக்குறிச்சி', Kanchipuram: 'காஞ்சிபுரம்', Karur: 'கரூர்', Krishnagiri: 'கிருஷ்ணகிரி',
    Madurai: 'மதுரை', Mayiladuthurai: 'மயிலாடுதுறை', Nagapattinam: 'நாகப்பட்டினம்', Namakkal: 'நாமக்கல்',
    Nilgiris: 'நீலகிரி', Perambalur: 'பெரம்பலூர்', Pudukkottai: 'புதுக்கோட்டை', Ramanathapuram: 'இராமநாதபுரம்',
    Ranipet: 'இராணிப்பேட்டை', Salem: 'சேலம்', Sivaganga: 'சிவகங்கை', Tenkasi: 'தென்காசி',
    Thanjavur: 'தஞ்சாவூர்', Theni: 'தேனி', Thoothukudi: 'தூத்துக்குடி', Tiruchirappalli: 'திருச்சிராப்பள்ளி',
    Tirunelveli: 'திருநெல்வேலி', Tirupattur: 'திருப்பத்தூர்', Tiruppur: 'திருப்பூர்', Tiruvallur: 'திருவள்ளூர்',
    Tiruvannamalai: 'திருவண்ணாமலை', Tiruvarur: 'திருவாரூர்', Vellore: 'வேலூர்', Viluppuram: 'விழுப்புரம்',
    Virudhunagar: 'விருதுநகர்', Kanniyakumari: 'கன்னியாகுமரி', Trichy: 'திருச்சிராப்பள்ளி',
    Tuticorin: 'தூத்துக்குடி', Villupuram: 'விழுப்புரம்', Ooty: 'நீலகிரி',
  },
  Telangana: {
    Adilabad: 'ఆదిలాబాద్', 'Bhadradri Kothagudem': 'భద్రాద్రి కొత్తగూడెం', Hanumakonda: 'హనుమకొండ',
    Hyderabad: 'హైదరాబాద్', Jagtial: 'జగిత్యాల', Jangaon: 'జనగామ',
    'Jayashankar Bhupalpally': 'జయశంకర్ భూపాలపల్లి', 'Jogulamba Gadwal': 'జోగులాంబ గద్వాల్',
    Kamareddy: 'కామారెడ్డి', Karimnagar: 'కరీంనగర్', Khammam: 'ఖమ్మం',
    'Kumuram Bheem Asifabad': 'కుమురం భీం ఆసిఫాబాద్', Mahabubabad: 'మహబూబాబాద్',
    Mahabubnagar: 'మహబూబ్‌నగర్', Mancherial: 'మంచిర్యాల', Medak: 'మెదక్',
    'Medchal-Malkajgiri': 'మేడ్చల్ మల్కాజిగిరి', Mulugu: 'ములుగు', Nagarkurnool: 'నాగర్‌కర్నూల్',
    Nalgonda: 'నల్గొండ', Narayanpet: 'నారాయణపేట', Nirmal: 'నిర్మల్', Nizamabad: 'నిజామాబాద్',
    Peddapalli: 'పెద్దపల్లి', 'Rajanna Sircilla': 'రాజన్న సిరిసిల్ల', Rangareddy: 'రంగారెడ్డి',
    Sangareddy: 'సంగారెడ్డి', Siddipet: 'సిద్ధిపేట', Suryapet: 'సూర్యాపేట', Vikarabad: 'వికారాబాద్',
    Wanaparthy: 'వనపర్తి', Warangal: 'వరంగల్', 'Yadadri Bhuvanagiri': 'యాదాద్రి భువనగిరి',
    Secunderabad: 'హైదరాబాద్',
  },
  Tripura: {
    Dhalai: 'ধলাই', Gomati: 'গোমতী', Khowai: 'খোয়াই', 'North Tripura': 'উত্তর ত্রিপুরা',
    Sepahijala: 'সিপাহীজলা', 'South Tripura': 'দক্ষিণ ত্রিপুরা', Unakoti: 'উনকোটি',
    'West Tripura': 'পশ্চিম ত্রিপুরা',
  },
  'Uttar Pradesh': {
    Agra: 'आगरा', Aligarh: 'अलीगढ़', 'Ambedkar Nagar': 'अंबेडकर नगर', Amethi: 'अमेठी', Amroha: 'अमरोहा',
    Auraiya: 'औरैया', Ayodhya: 'अयोध्या', Azamgarh: 'आजमगढ़', Baghpat: 'बागपत', Bahraich: 'बहराइच',
    Ballia: 'बलिया', Balrampur: 'बलरामपुर', Banda: 'बांदा', Barabanki: 'बाराबंकी', Bareilly: 'बरेली',
    Basti: 'बस्ती', Bhadohi: 'भदोही', Bijnor: 'बिजनौर', Budaun: 'बदायूं', Bulandshahr: 'बुलंदशहर',
    Chandauli: 'चंदौली', Chitrakoot: 'चित्रकूट', Deoria: 'देवरिया', Etah: 'एटा', Etawah: 'इटावा',
    Farrukhabad: 'फर्रुखाबाद', Fatehpur: 'फतेहपुर', Firozabad: 'फिरोजाबाद', 'Gautam Buddha Nagar': 'गौतम बुद्ध नगर',
    Ghaziabad: 'गाजियाबाद', Ghazipur: 'गाजीपुर', Gonda: 'गोंडा', Gorakhpur: 'गोरखपुर', Hamirpur: 'हमीरपुर',
    Hapur: 'हापुड़', Hardoi: 'हरदोई', Hathras: 'हाथरस', Jalaun: 'जालौन', Jaunpur: 'जौनपुर', Jhansi: 'झांसी',
    Kannauj: 'कन्नौज', 'Kanpur Dehat': 'कानपुर देहात', 'Kanpur Nagar': 'कानपुर नगर', Kasganj: 'कासगंज',
    Kaushambi: 'कौशांबी', Kushinagar: 'कुशीनगर', 'Lakhimpur Kheri': 'लखीमपुर खीरी', Lalitpur: 'ललितपुर',
    Lucknow: 'लखनऊ', Maharajganj: 'महाराजगंज', Mahoba: 'महोबा', Mainpuri: 'मैनपुरी', Mathura: 'मथुरा',
    Mau: 'मऊ', Meerut: 'मेरठ', Mirzapur: 'मिर्जापुर', Moradabad: 'मुरादाबाद', Muzaffarnagar: 'मुजफ्फरनगर',
    Pilibhit: 'पीलीभीत', Pratapgarh: 'प्रतापगढ़', Prayagraj: 'प्रयागराज', 'Rae Bareli': 'रायबरेली',
    Rampur: 'रामपुर', Saharanpur: 'सहारनपुर', Sambhal: 'संभल', 'Sant Kabir Nagar': 'संत कबीर नगर',
    Shahjahanpur: 'शाहजहांपुर', Shamli: 'शामली', Shravasti: 'श्रावस्ती', Siddharthnagar: 'सिद्धार्थनगर',
    Sitapur: 'सीतापुर', Sonbhadra: 'सोनभद्र', Sultanpur: 'सुल्तानपुर', Unnao: 'उन्नाव', Varanasi: 'वाराणसी',
    Noida: 'गौतम बुद्ध नगर', Kanpur: 'कानपुर नगर', Allahabad: 'प्रयागराज', Benares: 'वाराणसी',
  },
  Uttarakhand: {
    Almora: 'अल्मोड़ा', Bageshwar: 'बागेश्वर', Chamoli: 'चमोली', Champawat: 'चंपावत', Dehradun: 'देहरादून',
    Haridwar: 'हरिद्वार', Nainital: 'नैनीताल', 'Pauri Garhwal': 'पौड़ी गढ़वाल', Pithoragarh: 'पिथौरागढ़',
    Rudraprayag: 'रुद्रप्रयाग', 'Tehri Garhwal': 'टिहरी गढ़वाल', 'Udham Singh Nagar': 'उधम सिंह नगर',
    Uttarkashi: 'उत्तरकाशी', Roorkee: 'हरिद्वार', Haldwani: 'नैनीताल', Rudrapur: 'उधम सिंह नगर',
    Rishikesh: 'देहरादून',
  },
  'West Bengal': {
    Alipurduar: 'আলিপুরদুয়ার', Bankura: 'বাঁকুড়া', Birbhum: 'বীরভূম', 'Cooch Behar': 'কোচবিহার',
    'Dakshin Dinajpur': 'দক্ষিণ দিনাজপুর', Darjeeling: 'দার্জিলিং', Hooghly: 'হুগলি', Howrah: 'হাওড়া',
    Jalpaiguri: 'জলপাইগুড়ি', Jhargram: 'ঝাড়গ্রাম', Kalimpong: 'কালিম্পং', Kolkata: 'কলকাতা',
    Malda: 'মালদা', Murshidabad: 'মুর্শিদাবাদ', Nadia: 'নদিয়া',
    'North 24 Parganas': 'উত্তর ২৪ পরগনা', 'Paschim Bardhaman': 'পশ্চিম বর্ধমান',
    'Paschim Medinipur': 'পশ্চিম মেদিনীপুর', 'Purba Bardhaman': 'পূর্ব বর্ধমান',
    'Purba Medinipur': 'পূর্ব মেদিনীপুর', Purulia: 'পুরুলিয়া', 'South 24 Parganas': 'দক্ষিণ ২৪ পরগনা',
    'Uttar Dinajpur': 'উত্তর দিনাজপুর', Calcutta: 'কলকাতা', Siliguri: 'দার্জিলিং', Durgapur: 'পশ্চিম বর্ধমান',
    Asansol: 'পশ্চিম বর্ধমান', Bardhaman: 'পূর্ব বর্ধমান',
  },
  'Andaman and Nicobar Islands': {
    Nicobar: 'निकोबार', 'North and Middle Andaman': 'उत्तर एवं मध्य अंडमान',
    'South Andaman': 'दक्षिण अंडमान',
  },
};

const DISTRICT_LOOKUP = new Map<string, Map<string, string>>();
for (const [stateName, districts] of Object.entries(DISTRICTS)) {
  const map = new Map<string, string>();
  for (const [district, word] of Object.entries(districts)) map.set(normalize(district), word);
  DISTRICT_LOOKUP.set(stateName, map);
}

const STATE_NAME_BY_INFO = new Map<StateInfo, string>();
for (const [name, info] of Object.entries(STATES)) STATE_NAME_BY_INFO.set(info, name);

const findStateEntry = (value: string): { name: string; info: StateInfo } | undefined => {
  const info = findState(value);
  if (!info) return undefined;
  return { name: STATE_NAME_BY_INFO.get(info) || '', info };
};

const findStateByCity = (value: string): { name: string; info: StateInfo } | undefined => {
  const stateName = CITY_LOOKUP.get(normalize(value));
  if (!stateName) return undefined;
  const info = STATES[stateName];
  return info ? { name: stateName, info } : undefined;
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

export function resolveRegion(location: string): { lang: LangKey; native: string; place: string; salary: string; deadline: string; day: string; month: string } {
  const placeParts = (location || '')
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part && part.toLowerCase() !== 'india' && !/^\d{4,8}$/.test(part));

  let stateInfo: StateInfo | undefined;
  let stateName = '';
  let stateIndex = -1;
  let resolvedCity: string | null = null;
  for (let i = placeParts.length - 1; i >= 0; i -= 1) {
    const part = placeParts[i];
    const stateHit = findStateEntry(part);
    if (stateHit) {
      stateInfo = stateHit.info; stateName = stateHit.name; stateIndex = i;
      resolvedCity = null;
      break;
    }
    const cityHit = findStateByCity(part);
    if (cityHit) {
      stateInfo = cityHit.info; stateName = cityHit.name; stateIndex = i;
      resolvedCity = part;
      break;
    }
  }

  const lang = stateInfo?.lang || 'en';
  const native = stateInfo?.native || '';
  let place = placeParts.slice(-2).join(', ');
  if (stateInfo && stateIndex >= 0) {
    const cityParts = resolvedCity ? [resolvedCity] : placeParts.slice(0, stateIndex);
    const districtMap = DISTRICT_LOOKUP.get(stateName);
    let districtWord = '';
    if (districtMap) {
      for (let i = cityParts.length - 1; i >= 0; i -= 1) {
        const cleaned = cityParts[i].replace(/\s+district$/i, '').replace(/[.]+$/g, '').trim();
        const found = districtMap.get(normalize(cleaned));
        if (found) { districtWord = found; break; }
      }
    }
    // Unknown place: keep it in English as typed — no word-by-word guess.
    if (!districtWord) districtWord = cityParts.join(', ');
    place = districtWord ? `${districtWord}, ${stateInfo.native}` : stateInfo.native;
  } else if (placeParts.length) {
    place = placeParts.slice(-2).join(', ');
  }
  const salary = stateInfo?.salary || SALARY_BY_LANG[lang] || 'Salary';
  const deadline = stateInfo?.deadline || DEADLINE_BY_LANG[lang] || 'Needed by';
  const day = stateInfo?.day || DAY_BY_LANG[lang] || 'day';
  const month = stateInfo?.month || MONTH_BY_LANG[lang] || 'month';
  return { lang, native, place, salary, deadline, day, month };
}

export function buildRegionalListingPoster(listing: SellListing): RegionalPosterData {
  const details = (listing.details || {}) as Record<string, string>;
  const { lang, place, salary } = resolveRegion(listing.location || '');
  const labels = LABELS[lang];
  const salaryWording = usesSalaryWording(listing.category, listing.categories, details.subcategory, details);

  const categoryLabel =
    APP_CATEGORIES.find((category) => category.value === listing.category)?.label
    || capitalise((listing.category || '').replace(/[-_]/g, ' '));
  const brand = details.brand?.trim() ? details.brand.trim() : '';

  const isTutoringListing = [listing.category, ...(listing.categories || [])].some(
    (c) => c && (c === 'tutoring-lessons' || String(c).toLowerCase().includes('tutoring'))
  );
  const modeRaw = isTutoringListing ? (details.tutoringMode || '') : '';
  const modeText = modeRaw ? (modeRaw === 'Both' ? 'Online & Offline' : modeRaw) : '';
  let baseTitle = listing.title || '';
  if (modeText && baseTitle.toLowerCase().endsWith(modeText.toLowerCase())) {
    baseTitle = baseTitle.slice(0, baseTitle.length - modeText.length).trim();
  }
  const statusTitle = modeText ? `${modeText} ${baseTitle}`.trim() : (listing.title || '');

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
  }
  if (conditionValue) {
    facts.push({ label: labels.condition, value: conditionValue });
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
    red: true,
    place,
    brand,
    category: categoryLabel || undefined,
    title: statusTitle,
    priceLabel: salaryWording ? (lang === 'en' ? 'Salary Offered' : salary) : labels.price,
    price,
    facts: facts.slice(0, 2),
    cta: labels.cta,
    language: lang,
  };
}

// City -> district for the places in the location dropdown. Used only to order
// keyword-search results: chosen place first, then its district, then state.
const CITY_DISTRICT: Record<string, string> = {
  Mumbai: 'Mumbai', Delhi: 'New Delhi', Bengaluru: 'Bengaluru Urban',
  Hyderabad: 'Hyderabad', Chennai: 'Chennai', Kolkata: 'Kolkata',
  Pune: 'Pune', Ahmedabad: 'Ahmedabad', Jaipur: 'Jaipur', Lucknow: 'Lucknow',
  Kanpur: 'Kanpur Nagar', Nagpur: 'Nagpur', Indore: 'Indore', Thane: 'Thane',
  Bhopal: 'Bhopal', Visakhapatnam: 'Visakhapatnam', Patna: 'Patna',
  Vadodara: 'Vadodara', Ghaziabad: 'Ghaziabad', Ludhiana: 'Ludhiana',
  Agra: 'Agra', Nashik: 'Nashik', Surat: 'Surat', Varanasi: 'Varanasi',
  Srinagar: 'Srinagar', Aurangabad: 'Aurangabad', 'Navi Mumbai': 'Thane',
  Solapur: 'Solapur', Vijayawada: 'NTR', Ranchi: 'Ranchi', Howrah: 'Howrah',
  Coimbatore: 'Coimbatore', Kochi: 'Ernakulam', Cochin: 'Ernakulam',
  Mysuru: 'Mysuru', Mysore: 'Mysuru', Jodhpur: 'Jodhpur',
  Guwahati: 'Kamrup Metropolitan', Thiruvananthapuram: 'Thiruvananthapuram',
  Trivandrum: 'Thiruvananthapuram', Dehradun: 'Dehradun',
  Chandigarh: 'Chandigarh',
};

// Every known district name, keyed by its normalised form (state maps above
// also hold a few city aliases such as Kochi, so only exact parts are matched).
const DISTRICT_NAMES = new Map<string, string>();
for (const districts of Object.values(DISTRICTS)) {
  for (const name of Object.keys(districts)) {
    const key = normalize(name);
    if (key && !DISTRICT_NAMES.has(key)) DISTRICT_NAMES.set(key, name);
  }
}

/**
 * Label for the grid tile location: the district name when the location text
 * holds one ("Kochi, Ernakulam, Kerala" -> "Ernakulam"); otherwise the text
 * as it is (for example a state-only location).
 */
export function locationDistrictLabel(location: string): string {
  const text = String(location || '').trim();
  if (!text) return '';
  const parts = text.split(',').map((p) => p.trim()).filter(Boolean);
  for (const part of parts) {
    if (/^\d{4,8}$/.test(part) || part.toLowerCase() === 'india') continue;
    const hit = DISTRICT_NAMES.get(normalize(part));
    if (hit) return hit;
  }
  return text;
}

/**
 * Rank a listing/enquiry location against the chosen location filter.
 * 0 = same place as chosen, 1 = chosen place's district, 2 = its state,
 * 3 = the rest of India. Pure ordering helper — never hides a result.
 */
export function locationMatchTier(locationText: string, chosen: string): number {
  const chosenNorm = normalize(chosen || '');
  if (!chosenNorm) return 3;
  // Whole country chosen ("cars in india"): every listing ranks the same.
  if (chosenNorm === 'india') return 0;
  const text = String(locationText || '');
  const locationNorm = normalize(text);
  const parts = text.split(',').map((p) => normalize(p)).filter(Boolean);
  if (parts.some((p) => p === chosenNorm || p.includes(chosenNorm)) || locationNorm.includes(chosenNorm)) {
    return 0;
  }

  // State of the chosen place.
  let stateName: string | null = null;
  for (const key of Object.keys(STATES)) {
    if (normalize(key) === chosenNorm) { stateName = key; break; }
  }
  if (!stateName) {
    const info = findState(chosen);
    if (info) {
      for (const [key, val] of Object.entries(STATES)) {
        if (val === info) { stateName = key; break; }
      }
    }
  }
  if (!stateName) stateName = CITY_LOOKUP.get(chosenNorm) || null;
  if (!stateName) return 3;

  // Chosen place is a whole state ("cars in kerala"): every listing inside
  // that state ranks together, and other states fall below.
  if (normalize(stateName) === chosenNorm) {
    for (const p of parts) {
      if (CITY_LOOKUP.get(p) === stateName) return 0;
      const info = findState(p);
      if (info && info === STATES[stateName]) return 0;
    }
    const districtNames = Object.keys(DISTRICTS[stateName] || {}).map(normalize).filter((d) => d.length >= 3);
    if (districtNames.some((d) => parts.some((p) => p === d || p.includes(d)) || locationNorm.includes(d))) return 0;
    return 3;
  }

  // District of the chosen place: explicit city map, else the name itself when
  // it is a district in that state.
  const districtMap = DISTRICTS[stateName] || {};
  const districtKeys = Object.keys(districtMap);
  const chosenAsDistrict = districtKeys.find((k) => normalize(k) === chosenNorm)
    || Object.keys(CITY_DISTRICT).find((k) => normalize(k) === chosenNorm && CITY_DISTRICT[k]);
  const districtName = (Object.keys(CITY_DISTRICT).some((k) => normalize(k) === chosenNorm)
    ? CITY_DISTRICT[Object.keys(CITY_DISTRICT).find((k) => normalize(k) === chosenNorm) as string]
    : chosenAsDistrict) || '';
  const districtNorm = normalize(districtName);
  // A city that lies in the chosen district (e.g. Navi Mumbai -> Thane).
  const districtCities = Object.entries(CITY_DISTRICT)
    .filter(([, d]) => normalize(d) === districtNorm)
    .map(([c]) => normalize(c));
  if (districtNorm && (locationNorm.includes(districtNorm)
    || parts.some((p) => p.includes(districtNorm) || districtCities.includes(p)))) {
    return 1;
  }

  // State hit (canonical name or alias, or a city that lies in that state).
  const stateNorm = normalize(stateName);
  const aliasNorm = Object.entries(STATE_ALIASES)
    .filter(([, v]) => v === stateName)
    .map(([k]) => normalize(k));
  if (locationNorm.includes(stateNorm) || aliasNorm.some((a) => locationNorm.includes(a))
    || parts.some((p) => CITY_LOOKUP.get(p) === stateName)) {
    return 2;
  }
  return 3;
}
