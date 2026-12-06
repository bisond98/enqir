import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Mail, MessageSquare, Shield, CreditCard, AlertCircle, HelpCircle, Clock, Check, ArrowLeft, type LucideIcon } from 'lucide-react';
import LogoHomeLink from '@/components/LogoHomeLink';

// The same six support channels the page has always listed — only the vessel
// around them changed.
const SUPPORT_TILES: { title: string; blurb: string; response: string; icon: LucideIcon }[] = [
  {
    title: 'General Support',
    blurb: 'For general queries and assistance',
    response: 'Response time: 24-48 hours',
    icon: Mail,
  },
  {
    title: 'Payment & Refunds',
    blurb: 'For payment and refund issues',
    response: 'Response time: 24 hours',
    icon: CreditCard,
  },
  {
    title: 'Privacy & Legal',
    blurb: 'For privacy and legal matters',
    response: 'Response time: 3-5 business days',
    icon: Shield,
  },
  {
    title: 'Data Privacy',
    blurb: 'For data protection requests',
    response: 'Response time: 5-7 business days',
    icon: HelpCircle,
  },
  {
    title: 'Report Issues',
    blurb: 'Report fraud or abuse',
    response: 'Response time: Immediate priority',
    icon: AlertCircle,
  },
  {
    title: 'Disputes',
    blurb: 'For escalated disputes',
    response: 'Response time: 2-3 business days',
    icon: MessageSquare,
  },
];

const SECTION_CLASS =
  'rounded-2xl border border-slate-200 bg-white p-3.5 sm:p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]';

const SectionTitle = ({ children }: { children: ReactNode }) => (
  <h2 className="mb-2.5 flex items-center gap-2 text-[13px] sm:text-sm font-bold tracking-tight text-slate-900">
    <span aria-hidden="true" className="h-3.5 w-[3px] flex-shrink-0 rounded-full bg-red-600" />
    {children}
  </h2>
);

const ContactUs = () => {
  const navigate = useNavigate();

  return (
    <Layout>
      <div className="min-h-screen bg-slate-200">
        <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-8 max-w-4xl">
          {/* Back to wherever the reader came from, with the Enqir logo centred above the page. */}
          <div className="mb-5 sm:mb-6 grid grid-cols-[2.25rem_1fr_2.25rem] items-center">
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Go back"
              title="Go back"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.06)] transition-all duration-200 hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/25 active:translate-y-px"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={2.25} />
            </button>
            <div className="flex items-center justify-center">
              <LogoHomeLink />
            </div>
          </div>
          <Card className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_20px_44px_-30px_rgba(15,23,42,0.35)]">
            <CardHeader className="bg-black px-4 py-4 sm:px-5 sm:py-5">
              <CardTitle className="text-lg sm:text-xl font-bold tracking-tight text-white">Contact Us</CardTitle>
              <p className="mt-1 text-[11px] sm:text-xs text-slate-300">
                We're here to help! Reach out to us for any queries or support.
              </p>
            </CardHeader>
            <CardContent className="p-3 sm:p-4 bg-white">
              <ScrollArea className="h-[calc(100vh-10rem)] sm:h-[calc(100vh-12rem)] md:h-[70vh] pr-2 sm:pr-4">
                <div className="space-y-3 sm:space-y-4">

                  <section>
                    <h2 className="mb-2.5 flex items-center gap-2 text-[13px] sm:text-sm font-bold tracking-tight text-slate-900">
                      <span aria-hidden="true" className="h-3.5 w-[3px] flex-shrink-0 rounded-full bg-red-600" />
                      Get in Touch
                    </h2>
                    <div className="grid md:grid-cols-2 gap-2.5 sm:gap-3">
                      {SUPPORT_TILES.map(({ title, blurb, response, icon: Icon }) => (
                        <Card
                          key={title}
                          className="rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-200 hover:border-slate-300 hover:shadow-[0_14px_28px_-20px_rgba(15,23,42,0.45)] active:translate-y-px"
                        >
                          <CardContent className="p-3.5 sm:p-4">
                            <div className="flex items-start gap-2.5">
                              <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600 ring-1 ring-red-100">
                                <Icon className="h-4 w-4" strokeWidth={2.25} />
                              </span>
                              <div className="min-w-0 flex-1">
                                <h3 className="text-[12.5px] sm:text-[13.5px] font-bold tracking-tight text-slate-900">{title}</h3>
                                <p className="mt-0.5 text-[10.5px] sm:text-[11.5px] leading-snug text-slate-500">{blurb}</p>
                                <a
                                  href="mailto:info@enqir.in"
                                  className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-white transition-colors duration-200 hover:bg-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/30"
                                >
                                  <Mail className="h-3 w-3" strokeWidth={2.5} />
                                  info@enqir.in
                                </a>
                                <p className="mt-2 flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                                  <Clock className="h-3 w-3 flex-shrink-0" strokeWidth={2.25} />
                                  {response}
                                </p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </section>

                  <section className={SECTION_CLASS}>
                    <SectionTitle>Business Information</SectionTitle>
                    <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
                      <div>
                        <dt className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">Company Name</dt>
                        <dd className="text-[11px] sm:text-[11.5px] font-semibold text-slate-800">Enqir</dd>
                      </div>
                      <div>
                        <dt className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">Owner Name</dt>
                        <dd className="text-[11px] sm:text-[11.5px] font-semibold text-slate-800">zeb</dd>
                      </div>
                      <div>
                        <dt className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">Owner Email</dt>
                        <dd className="text-[11px] sm:text-[11.5px]">
                          <a
                            href="mailto:zebhere4@gmail.com"
                            className="font-semibold text-slate-900 underline decoration-slate-300 underline-offset-2 hover:decoration-slate-900"
                          >
                            zebhere4@gmail.com
                          </a>
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">Website</dt>
                        <dd className="text-[11px] sm:text-[11.5px]">
                          <a
                            href="https://enqir.in"
                            className="font-semibold text-slate-900 underline decoration-slate-300 underline-offset-2 hover:decoration-slate-900"
                          >
                            https://enqir.in
                          </a>
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">Platform</dt>
                        <dd className="text-[11px] sm:text-[11.5px] font-semibold text-slate-800">AI-Powered Marketplace</dd>
                      </div>
                      <div>
                        <dt className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">Service</dt>
                        <dd className="text-[11px] sm:text-[11.5px] font-semibold text-slate-800">Connecting Buyers with Sellers</dd>
                      </div>
                    </dl>
                  </section>

                  <section className={SECTION_CLASS}>
                    <SectionTitle>Before You Email</SectionTitle>
                    <p className="mb-2 text-[10.5px] sm:text-[11.5px] text-slate-600">
                      To help us assist you faster, please include the following in your email:
                    </p>
                    <ul className="space-y-1.5 text-[10.5px] sm:text-[11.5px] text-slate-600">
                      <li className="flex items-start gap-1.5">
                        <Check className="mt-[1px] h-3 w-3 flex-shrink-0 text-red-600" strokeWidth={3} />
                        <span><strong className="font-bold text-slate-900">Your registered email address</strong> on Enqir.in</span>
                      </li>
                      <li className="flex items-start gap-1.5">
                        <Check className="mt-[1px] h-3 w-3 flex-shrink-0 text-red-600" strokeWidth={3} />
                        <span><strong className="font-bold text-slate-900">Transaction ID</strong> (for payment-related queries)</span>
                      </li>
                      <li className="flex items-start gap-1.5">
                        <Check className="mt-[1px] h-3 w-3 flex-shrink-0 text-red-600" strokeWidth={3} />
                        <span><strong className="font-bold text-slate-900">Screenshots or evidence</strong> (if reporting an issue)</span>
                      </li>
                      <li className="flex items-start gap-1.5">
                        <Check className="mt-[1px] h-3 w-3 flex-shrink-0 text-red-600" strokeWidth={3} />
                        <span><strong className="font-bold text-slate-900">Detailed description</strong> of your query or problem</span>
                      </li>
                      <li className="flex items-start gap-1.5">
                        <Check className="mt-[1px] h-3 w-3 flex-shrink-0 text-red-600" strokeWidth={3} />
                        <span><strong className="font-bold text-slate-900">Date and time</strong> when the issue occurred (if applicable)</span>
                      </li>
                    </ul>
                  </section>

                  <section className={SECTION_CLASS}>
                    <SectionTitle>Frequently Asked Questions</SectionTitle>
                    <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200">
                      <div className="p-2.5 sm:p-3">
                        <h3 className="text-[11px] sm:text-xs font-bold text-slate-900">How long does it take to get a response?</h3>
                        <p className="mt-1 text-[10.5px] sm:text-[11.5px] leading-relaxed text-slate-600">Most queries are answered within 24-48 hours. Payment and refund queries are prioritized and answered within 24 hours.</p>
                      </div>
                      <div className="p-2.5 sm:p-3">
                        <h3 className="text-[11px] sm:text-xs font-bold text-slate-900">Can I call for support?</h3>
                        <p className="mt-1 text-[10.5px] sm:text-[11.5px] leading-relaxed text-slate-600">Currently, we only provide email support. This helps us maintain detailed records and provide better assistance.</p>
                      </div>
                      <div className="p-2.5 sm:p-3">
                        <h3 className="text-[11px] sm:text-xs font-bold text-slate-900">What if my issue is urgent?</h3>
                        <p className="mt-1 text-[10.5px] sm:text-[11.5px] leading-relaxed text-slate-600">For payment failures or technical errors, email <a href="mailto:info@enqir.in" className="font-semibold text-slate-900 underline decoration-slate-300 underline-offset-2 hover:decoration-slate-900">info@enqir.in</a> with "URGENT" in the subject line.</p>
                      </div>
                      <div className="p-2.5 sm:p-3">
                        <h3 className="text-[11px] sm:text-xs font-bold text-slate-900">How do I track my refund status?</h3>
                        <p className="mt-1 text-[10.5px] sm:text-[11.5px] leading-relaxed text-slate-600">After submitting a refund request, you'll receive a tracking number. Email <a href="mailto:info@enqir.in" className="font-semibold text-slate-900 underline decoration-slate-300 underline-offset-2 hover:decoration-slate-900">info@enqir.in</a> with your tracking number for updates.</p>
                      </div>
                    </div>
                  </section>

                  <section className={SECTION_CLASS}>
                    <SectionTitle>📧 Email Template for Refund Requests</SectionTitle>
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-[10px] sm:text-[11px] leading-relaxed text-slate-700">
                      <p><strong className="font-bold text-slate-900">Subject:</strong> Refund Request - [Your Transaction ID]</p>
                      <p className="mt-2"><strong className="font-bold text-slate-900">Body:</strong></p>
                      <p className="mt-1">- Full Name: [Your Name]</p>
                      <p>- Registered Email: [Your Email]</p>
                      <p>- Transaction ID: [e.g., TXN123456789]</p>
                      <p>- Payment Amount: ₹[Amount]</p>
                      <p>- Payment Date: [DD/MM/YYYY]</p>
                      <p>- Reason for Refund: [Detailed explanation]</p>
                      <p>- Attachments: [Payment screenshot, issue screenshot]</p>
                    </div>
                  </section>

                  <section className="border-t border-slate-200 pt-3 pb-1 text-center text-[10px] sm:text-[11px] leading-relaxed text-slate-500">
                    <p>
                      For policy details, please review our{' '}
                      <a href="/terms-and-conditions" className="font-semibold text-slate-900 underline decoration-slate-300 underline-offset-2 hover:decoration-slate-900">Terms and Conditions</a>,{' '}
                      <a href="/privacy-policy" className="font-semibold text-slate-900 underline decoration-slate-300 underline-offset-2 hover:decoration-slate-900">Privacy Policy</a>, and{' '}
                      <a href="/refund-policy" className="font-semibold text-slate-900 underline decoration-slate-300 underline-offset-2 hover:decoration-slate-900">Refund Policy</a>.
                    </p>
                  </section>

                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
};

export default ContactUs;
