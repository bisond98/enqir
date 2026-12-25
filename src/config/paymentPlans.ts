export interface PaymentPlan {
  id: string;
  name: string;
  price: number;
  responses: number; // -1 means unlimited
  description: string;
  features: string[];
  isPopular?: boolean;
  isPro?: boolean;
}

export const POSTING_FEE_LOW = 10;
export const POSTING_FEE_HIGH = 20;
export const POSTING_FEE_THRESHOLD = 1000000;

/** Fee for posting or replying: ₹10 up to ₹10,00,000, ₹20 above. Open to discussion is ₹10. */
export const getPostingFee = (amount?: number | string | null): number => {
  const value = typeof amount === 'string'
    ? Number(amount.replace(/[^0-9.]/g, ''))
    : Number(amount);
  return Number.isFinite(value) && value > POSTING_FEE_THRESHOLD ? POSTING_FEE_HIGH : POSTING_FEE_LOW;
};

export const PAYMENT_PLANS: PaymentPlan[] = [
  {
    id: 'premium',
    name: 'Premium',
    price: 10,
    responses: -1,
    description: 'Post your enquiry to connect with sellers',
    features: ['Post your enquiry', 'Connect with all sellers', 'AI-powered matching'],
    isPopular: true
  }
];

export const getPostingPlan = (amount?: number | string | null): PaymentPlan | undefined => {
  const base = PAYMENT_PLANS.find(plan => plan.id === 'premium');
  return base ? { ...base, price: getPostingFee(amount) } : undefined;
};

export const getUpgradeOptions = (
  currentPlanId: string,
  userCurrentPlan?: string,
  enquiryCreatedAt?: any,
  proActivationDate?: any
): PaymentPlan[] => {
  return [];
};

export const getPlanById = (planId: string): PaymentPlan | undefined => {
  return PAYMENT_PLANS.find(plan => plan.id === planId);
};

export const getPlanByPrice = (price: number): PaymentPlan | undefined => {
  return PAYMENT_PLANS.find(plan => plan.price === price);
};

export const getResponsesText = (responses: number): string => {
  if (responses === -1) return 'Unlimited';
  return `${responses} ${responses === 1 ? 'response' : 'responses'}`;
};
