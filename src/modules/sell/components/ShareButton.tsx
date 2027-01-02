import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Share2, Copy, Check, Smartphone, Mail, X } from 'lucide-react';
import { WhatsAppIcon, XIcon, FacebookIcon, InstagramIcon } from '@/components/BrandIcons';
import { toast } from '@/hooks/use-toast';
import { shareListing, generateShareMessage, getListingUrl } from '../services/shareService';
import StatusCardStudio, { type ShowcaseChip, type ShowcaseData } from '@/components/StatusCardStudio';
import { buildRegionalListingPoster } from '@/lib/regionalListingPoster';
import { usesSalaryWording } from '@/lib/salaryWording';
import { APP_CATEGORIES } from '@/constants/categories';
import { ShareRow } from '@/components/ShareMenu';
import type { SellListing } from '../types';

const capitalise = (v?: string) => (v ? v.charAt(0).toUpperCase() + v.slice(1).toLowerCase() : '');

/** District and state only — never the country or a pin code. */
function shortPlace(location?: string): string {
  if (!location) return '';
  const parts = location
    .split(',')
    .map((p) => p.trim())
    .filter((p) => p && p.toLowerCase() !== 'india' && !/^\d{4,8}$/.test(p));
  return parts.slice(-2).join(', ');
}

/**
 * The facts the listing share card is drawn from — only the listing's own
 * fields, so the card never claims anything the page does not say.
 */
function buildShowcase(listing: SellListing): ShowcaseData {
  const d = (listing.details || {}) as Record<string, string>;
  const cat = listing.category || '';
  const place = shortPlace(listing.location);
  const cond = capitalise(listing.condition);
  const isVehicle = ['car', 'vehicles', 'bike', 'bicycles'].includes(cat);
  const hasDealType = ['real-estate', 'real-estate-services', 'accommodations'].includes(cat);
  const listingFor = d.listingFor;

  let dealLabel = 'For Sale';
  if (hasDealType && listingFor === 'Rent') dealLabel = 'For Rent';
  else if (hasDealType && listingFor === 'Lease') dealLabel = 'For Lease';
  else if (cat === 'jobs' || cat.includes('service')) dealLabel = 'Available';
  else if (cat === 'thrift') dealLabel = 'To Thrift';

  const money = (n?: number | null) => '₹' + Number(n ?? 0).toLocaleString('en-IN');
  const salaryWording = usesSalaryWording(listing.category, listing.categories, d.subcategory, d);
  const moneyWord = salaryWording ? 'Salary Offered' : 'Price';
  let badge: ShowcaseData['badge'];
  if (d.ownership) badge = { label: 'Owner', value: d.ownership };
  else if (listing.priceType === 'fixed' && listing.price != null) badge = { label: moneyWord, value: money(listing.price) };
  else if (listing.priceType === 'range') badge = { label: moneyWord, value: money(listing.priceMin) + ' – ' + money(listing.priceMax) };
  else if (cond) badge = { label: 'Condition', value: cond };

  // Poster always leads with the price (or open to discussion) when present.
  const figureLabel = salaryWording ? 'Salary Offered' : 'Price';
  let posterFigure: { label: string; value: string } | undefined;
  if (listing.priceType === 'fixed' && listing.price != null) {
    posterFigure = { label: moneyWord, value: money(listing.price) };
  } else if (listing.priceType === 'range') {
    posterFigure = { label: moneyWord, value: money(listing.priceMin) + ' – ' + money(listing.priceMax) };
  } else if (listing.priceType === 'discussion') {
    posterFigure = { label: figureLabel, value: 'Open to discussion' };
  }

  const categoryLabel =
    APP_CATEGORIES.find((c) => c.value === cat)?.label || capitalise(cat.replace(/[-_]/g, ' '));
  const chips: ShowcaseChip[] = [];
  if (isVehicle) {
    if (cond) chips.push({ label: 'Condition', value: cond, icon: 'condition' });
    if (d.fuel) chips.push({ label: 'Fuel', value: d.fuel, icon: 'fuel' });
    if (d.transmission) chips.push({ label: 'Gearbox', value: d.transmission, icon: 'gearbox' });
  } else {
    chips.push({ label: 'Category', value: categoryLabel, icon: 'category' });
    if (cond) chips.push({ label: 'Condition', value: cond, icon: 'condition' });
  }
  if (chips.length < 3 && place) chips.push({ label: 'Location', value: place, icon: 'location' });
  if (chips.length < 3 && d.ownership && badge?.label !== 'Owner') {
    chips.push({ label: 'Owner', value: d.ownership, icon: 'owner' });
  }

  // Extra specs from the listing detail page for the Poster design.
  const detailLabels: Record<string, string> = {
    transmission: 'Transmission', fuel: 'Fuel type', year: 'Year of manufacture', kmsDriven: 'KM driven',
    ownership: 'Owner', accidentHistory: 'Accident history', registrationState: 'Registration',
    vehicleType: 'Type', variant: 'Variant', brand: 'Brand', mobileBrand: 'Brand', model: 'Model',
    processor: 'Processor', ram: 'RAM', memory: 'Memory', storage: 'Storage', warranty: 'Warranty',
    facing: 'Facing', furnishing: 'Furnishing', sneakerBrand: 'Brand', sneakerModel: 'Model', sneakerSize: 'Size',
    salaryPeriod: 'Salary', education: 'Education', stream: 'Stream', experience: 'Experience required',
    cleaningTypes: 'Cleaning', bicycleFrames: 'Frames', bicycleParts: 'Parts', bicycleAccessories: 'Accessories',
    bicycleStorage: 'Storage', bicycleRepair: 'Repair', jobType: 'Job type', workMode: 'Work mode',
    skills: 'Skills required', serviceMode: 'Service mode', repairType: 'Service type',
    accommodationType: 'Stay type', petFriendly: 'Pet friendly', productCondition: 'Condition',
    visibleDamage: 'Visible damage', damageType: 'Damage', damageSeverity: 'Severity', functionalStatus: 'Working',
    thriftGender: 'For', thriftType: 'Type', thriftItem: 'Item', thriftSize: 'Size', diecastType: 'Die-cast type',
    houseBhk: 'BHK', houseArea: 'Area', builtUpArea: 'Area', landArea: 'Land area',
    departureDate: 'Departure', arrivalDate: 'Return', studyAbroadCountry: 'Country preference',
  };
  const posterDetails: ShowcaseChip[] = [];
  const usedDetailKeys = new Set<string>();
  const addDetail = (label: string, value: any, icon: ShowcaseChip['icon'] = 'category') => {
    const text = String(value ?? '').trim();
    if (!text || posterDetails.length >= 6) return;
    if (posterDetails.some((p) => p.label.toLowerCase() === label.toLowerCase() && p.value.toLowerCase() === text.toLowerCase())) return;
    posterDetails.push({ label, value: text, icon });
  };
  if (cond) addDetail('Condition', cond, 'condition');
  addDetail('Category', categoryLabel, 'category');
  const overviewOrder: Array<[string, string, NonNullable<ShowcaseChip['icon']>]> = [
    ['year', 'Year', 'calendar'],
    ['fuel', 'Fuel type', 'fuel'],
    ['fuelType', 'Fuel type', 'fuel'],
    ['transmission', 'Transmission', 'gearbox'],
    ['kmsDriven', 'KM driven', 'car'],
    ['houseBhk', 'BHK', 'category'],
    ['builtUpArea', 'Area', 'category'],
    ['houseArea', 'Area', 'category'],
    ['salaryPeriod', 'Salary', 'price'],
    ['experience', 'Experience', 'category'],
  ];
  for (const [key, label, icon] of overviewOrder) {
    if (usedDetailKeys.has(key)) continue;
    const val = d[key];
    if (!val) continue;
    usedDetailKeys.add(key);
    if (key === 'fuelType') usedDetailKeys.add('fuel');
    addDetail(label, val, icon);
  }
  for (const [key, val] of Object.entries(d)) {
    if (!val || usedDetailKeys.has(key)) continue;
    if (key === 'listingFor' || key === 'subcategory') continue;
    const label = detailLabels[key];
    if (!label) continue;
    const value =
      key === 'departureDate' || key === 'arrivalDate'
        ? new Date(String(val)).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
        : key === 'petFriendly'
          ? (val === true || val === 'true' ? 'Yes' : 'No')
          : val;
    const icon: ShowcaseChip['icon'] =
      key === 'ownership' ? 'owner'
        : key === 'fuel' ? 'fuel'
          : key === 'transmission' ? 'gearbox'
            : key === 'year' ? 'calendar'
              : 'category';
    addDetail(label, value, icon);
  }

  const lead = isVehicle && cond ? `${cond} ${listing.title}` : listing.title;
  const rest = place ? `${dealLabel.toLowerCase()} in ${place}` : dealLabel.toLowerCase();

  // Tutoring & Lessons: show the delivery mode before the title in status designs.
  const isTutoringListing = [listing.category, ...(listing.categories || [])].some(
    (c) => c && (c === 'tutoring-lessons' || String(c).toLowerCase().includes('tutoring'))
  );
  const modeRaw = isTutoringListing ? (d.tutoringMode || '') : '';
  const modeText = modeRaw ? (modeRaw === 'Both' ? 'Online & Offline' : modeRaw) : '';
  let baseTitle = listing.title || '';
  if (modeText && baseTitle.toLowerCase().endsWith(modeText.toLowerCase())) {
    baseTitle = baseTitle.slice(0, baseTitle.length - modeText.length).trim();
  }
  const statusTitle = modeText ? `${modeText} ${baseTitle}`.trim() : (listing.title || '');

  return {
    title: statusTitle,
    location: place,
    dealLabel,
    lead,
    rest,
    badge,
    chips: chips.slice(0, 3),
    posterFigure,
    posterDetails,
  };
}

interface ShareButtonProps {
  listing: SellListing;
  variant?: 'icon' | 'full';
  className?: string;
}

export default function ShareButton({ listing, variant = 'icon', className = '' }: ShareButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0 });
  const [studioOpen, setStudioOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);

  const hasNativeShare = typeof navigator !== 'undefined' && !!navigator.share;
  const showcase = useMemo(() => buildShowcase(listing), [listing]);
  const regional = useMemo(() => buildRegionalListingPoster(listing), [listing]);

  // Phones get a bottom sheet; wider screens get an anchored popover.
  useEffect(() => {
    const sync = () => setIsMobile(window.innerWidth < 640);
    sync();
    window.addEventListener('resize', sync);
    return () => window.removeEventListener('resize', sync);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen]);

  // Close on outside click
  useEffect(() => {
    if (!isOpen) return;
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      // Don't close if clicking inside the button or the portal menu
      if (btnRef.current?.contains(target)) return;
      if (target.closest('[data-share-menu]')) return;
      setIsOpen(false);
    };
    // Use setTimeout to avoid catching the same click that opened the menu
    const id = setTimeout(() => {
      document.addEventListener('click', handleClick);
    }, 0);
    return () => {
      clearTimeout(id);
      document.removeEventListener('click', handleClick);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && !isMobile && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      const menuHeight = 560;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const margin = 8;

      // Vertical: below anchor, else above, else pin inside viewport (menu scrolls)
      const spaceBelow = vh - rect.bottom;
      const spaceAbove = rect.top;
      let top: number;
      if (spaceBelow >= menuHeight + margin) {
        top = rect.bottom + 4;
      } else if (spaceAbove >= menuHeight + margin) {
        top = rect.top - menuHeight - 4;
      } else {
        top = Math.min(Math.max(rect.bottom + 4, margin), Math.max(margin, vh - menuHeight - margin));
      }

      // Align the popover's right edge with the share button.
      const left = Math.min(Math.max(rect.right - 272, margin), Math.max(margin, vw - 272 - margin));
      setMenuPos({ top, left });
    }
  }, [isOpen, isMobile]);

  const handleShare = useCallback(async (platform: 'whatsapp' | 'twitter' | 'facebook' | 'copy' | 'native' | 'whatsapp_status' | 'instagram_dm' | 'instagram_story' | 'email') => {
    setIsOpen(false);

    // Status gets the card image, not the coloured text block — open the studio
    // so a design can be picked before sharing.
    if (platform === 'whatsapp_status') {
      setStudioOpen(true);
      return;
    }

    // Small delay to ensure menu closes before opening share window
    setTimeout(async () => {
      try {
        const result = await shareListing(listing, platform);
        if (result.success) {
          toast({ title: 'Shared!', description: result.message });
          if (platform === 'copy') {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }
        } else {
          toast({ title: 'Failed', description: result.message, variant: 'destructive' });
        }
      } catch (err) {
        // Same failure surface as a rejected share — never an unhandled throw.
        console.error('Share failed:', err);
        toast({
          title: 'Failed',
          description: 'Sharing is unavailable right now — please copy the link instead.',
          variant: 'destructive',
        });
      }
    }, 100);
  }, [listing]);

  const menu = isOpen ? createPortal(
    <>
      {/* Dim backdrop — tap anywhere to close */}
      <div
        className={`fixed inset-0 backdrop-fade ${isMobile ? 'bg-black/40' : 'bg-transparent'}`}
        style={{ zIndex: 9998 }}
        aria-hidden="true"
        onClick={() => setIsOpen(false)}
      />
      <div
        data-share-menu
        role="dialog"
        aria-label="Share listing"
        className={
          isMobile
            ? 'sheet-rise fixed inset-x-0 bottom-0 overflow-y-auto rounded-t-[26px] border-t border-gray-200 bg-white px-3 pb-6 pt-2 shadow-[0_-16px_50px_rgba(0,0,0,0.18)]'
            : 'menu-pop fixed w-[272px] overflow-y-auto rounded-2xl border border-gray-200/80 bg-white/95 p-1.5 shadow-[0_18px_50px_-12px_rgba(0,0,0,0.35)] backdrop-blur-xl'
        }
        style={
          isMobile
            ? { zIndex: 9999, maxHeight: '82vh' }
            : { zIndex: 9999, top: menuPos.top, left: menuPos.left, maxHeight: 'calc(100vh - 16px)' }
        }
      >
        {isMobile && (
          <div className="mx-auto mb-2 h-1 w-9 rounded-full bg-gray-300" aria-hidden="true" />
        )}

        {/* Header */}
        <div className="flex items-center justify-between px-2.5 pb-1.5 pt-1">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-gray-400">Share</p>
            <p className="mt-0.5 text-[13px] font-semibold text-gray-900">Send this listing</p>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            aria-label="Close"
            className="flex h-7 w-7 items-center justify-center rounded-full text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-1 space-y-0.5">
          <ShareRow
            icon={<WhatsAppIcon className="h-[18px] w-[18px] text-white" />}
            tile="bg-[#128C7E]"
            label="Share as status"
            hint="WhatsApp or Instagram story"
            adjacent={
              <span className="flex h-9 w-9 items-center justify-center rounded-[11px] bg-gradient-to-br from-[#f9ce34] via-[#ee2a7b] to-[#6228d7] shadow-sm">
                <InstagramIcon className="h-[18px] w-[18px] text-white" />
              </span>
            }
            onClick={() => handleShare('whatsapp_status')}
          />
          <ShareRow
            icon={<WhatsAppIcon className="h-[18px] w-[18px] text-white" />}
            tile="bg-[#25D366]"
            label="WhatsApp"
            hint="Send the link in a chat"
            onClick={() => handleShare('whatsapp')}
          />
          <ShareRow
            icon={<FacebookIcon className="h-[18px] w-[18px] text-white" />}
            tile="bg-[#1877F2]"
            label="Facebook"
            hint="Share to your feed"
            onClick={() => handleShare('facebook')}
          />
          <ShareRow
            icon={<InstagramIcon className="h-[18px] w-[18px] text-white" />}
            tile="bg-gradient-to-br from-[#f9ce34] via-[#ee2a7b] to-[#6228d7]"
            label="Instagram"
            hint="Send it in a DM"
            onClick={() => handleShare('instagram_dm')}
          />
          <ShareRow
            icon={<XIcon className="h-[16px] w-[16px] text-white" />}
            tile="bg-black"
            label="X"
            hint="Post to your timeline"
            onClick={() => handleShare('twitter')}
          />
          <ShareRow
            icon={<Mail className="h-[18px] w-[18px] text-white" />}
            tile="bg-slate-500"
            label="Email"
            hint="Open a mail draft"
            onClick={() => handleShare('email')}
          />
        </div>

        <div className="mx-2.5 my-1.5 border-t border-gray-100" />

        <div className="space-y-0.5">
          {hasNativeShare && (
            <ShareRow
              icon={<Smartphone className="h-[18px] w-[18px] text-white" />}
              tile="bg-blue-600"
              label="More options"
              hint="Your phone's share sheet"
              onClick={() => handleShare('native')}
            />
          )}
          <ShareRow
            icon={
              copied ? <Check className="h-[18px] w-[18px] text-white" /> : <Copy className="h-[18px] w-[18px] text-white" />
            }
            tile={copied ? 'bg-emerald-500' : 'bg-gray-700'}
            label={copied ? 'Link copied' : 'Copy link'}
            hint={copied ? 'Paste it anywhere' : 'Copy to clipboard'}
            onClick={() => handleShare('copy')}
          />
        </div>
    </div>
    </>,
    document.body
  ) : null;

  return (
    <div className="relative" onClick={(e) => e.stopPropagation()}>
      <button
        ref={btnRef}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsOpen((v) => !v);
        }}
        className={`
          ${variant === 'full'
            ? 'flex items-center gap-2 px-3 py-2 text-xs font-bold bg-white border-2 border-black rounded-xl shadow-[0_4px_0_0_rgba(0,0,0,0.2)] hover:shadow-[0_6px_0_0_rgba(0,0,0,0.2)] active:shadow-[0_2px_0_0_rgba(0,0,0,0.2)] active:translate-y-0.5 transition-all'
            : 'p-1 text-gray-600 hover:text-black hover:bg-gray-100 rounded-lg active:scale-95 transition-all'
          }
          ${className}
        `}
        aria-label="Share listing"
      >
        <Share2 className={variant === 'full' ? 'h-4 w-4 text-black' : 'h-4 w-4'} />
        {variant === 'full' && <span>Share</span>}
      </button>
      {menu}
      {studioOpen && (
        <StatusCardStudio
          open={studioOpen}
          onClose={() => setStudioOpen(false)}
          title={showcase.title || listing.title}
          text={generateShareMessage(listing)}
          url={getListingUrl(listing.id)}
          imageUrl={listing.images?.[0]}
          showcase={showcase}
          regional={regional}
        />
      )}
    </div>
  );
}
