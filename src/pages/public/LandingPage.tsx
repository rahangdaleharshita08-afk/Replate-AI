import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Sparkles,
  Truck,
  Utensils,
} from 'lucide-react';
import { PublicLayout } from '@/layouts/PublicLayout';
import { Badge, Button, Card } from '@/components/ui';
import { BrandMark } from '@/assets/Logo';

const SAMPLE_PREVIEW_METRICS = [
  { label: 'Sample Weekly Rescue Target', value: '2,840 kg', note: 'Illustrative pilot scenario' },
  { label: 'Estimated Meals Redistributed', value: '7,100+', note: 'Sample kitchen cohort' },
  { label: 'Target NGO Match Window', value: '< 25 min', note: 'Proximity & capacity routing' },
  { label: 'Safety Gate Enforcement', value: '100%', note: 'Human checklist required' },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Predict & List Surplus',
    description:
      'Kitchens forecast daily surplus with ML models and log available trays with prep time, temperature, and allergens in under 60 seconds.',
    icon: <BrainCircuit className="h-5 w-5 text-[#14532D]" />,
  },
  {
    step: '02',
    title: 'Verify Food Safety',
    description:
      'Mandatory cold/hot-holding temperature checks and expiry gates block unsafe items before matching ever begins.',
    icon: <ShieldCheck className="h-5 w-5 text-[#14532D]" />,
  },
  {
    step: '03',
    title: 'Match Ranked NGOs',
    description:
      'Geospatial matching scores verified shelters by distance, remaining fridge capacity, food category, and pickup window.',
    icon: <MapPin className="h-5 w-5 text-[#14532D]" />,
  },
  {
    step: '04',
    title: 'Dispatch & Confirm Proof',
    description:
      'Volunteers collect, transport, and upload signed delivery proof so donors and regulators have a complete audit trail.',
    icon: <Truck className="h-5 w-5 text-[#14532D]" />,
  },
];

const SAMPLE_STORIES = [
  {
    org: 'GreenLeaf Bistro & Catering',
    role: 'Illustrative Donor Workflow',
    quote:
      'Logging post-event vegetarian trays takes less than a minute, and matching alerts reach nearby community kitchens before food leaves safe holding temps.',
    metric: '42 kg sample batch',
  },
  {
    org: 'Bay Area Harvest Kitchen',
    role: 'Illustrative NGO Workflow',
    quote:
      'Real-time fridge capacity controls prevent over-claiming while giving our volunteer coordinators predictable evening arrival windows.',
    metric: '120 servings matched',
  },
  {
    org: 'RePlate Rescue Fleet',
    role: 'Illustrative Volunteer Workflow',
    quote:
      'Turn-by-turn pickup details, temperature ranges, and digital delivery sign-off eliminate guesswork at the loading dock.',
    metric: '1.4 km route hop',
  },
];

export const LandingPage: React.FC = () => {
  return (
    <PublicLayout>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-[#E7E2D2] bg-[#FAF9F4]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <Badge tone="forest" className="mb-5">
                <Sparkles className="h-3.5 w-3.5" />
                Predict Surplus. Rescue Food. Redistribute Hope.
              </Badge>
              <h1 className="text-4xl font-semibold tracking-tight text-[#18181B] sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1]">
                Turn Surplus Food Into Someone&apos;s Hope.
              </h1>
              <p className="mt-5 max-w-2xl text-base sm:text-lg leading-relaxed text-[#52525B]">
                RePlate AI is an intelligent food waste prediction and redistribution platform uniting
                commercial kitchens, verified NGOs, food safety reviewers, and rescue volunteers in one
                auditable workflow.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link to="/register">
                  <Button size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                    Start Rescuing Food
                  </Button>
                </Link>
                <Link to="/login">
                  <Button variant="outline" size="lg">
                    Sign In to Workspace
                  </Button>
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#52525B]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Role-based portals for Donors, NGOs, Volunteers & Admins
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Human-verified food safety gates
                </span>
              </div>
            </div>

            {/* Hero Right Preview Card */}
            <div className="lg:col-span-5">
              <Card padding="lg" className="border-[#C5DAC0] bg-white">
                <div className="flex items-center justify-between border-b border-[#E7E2D2] pb-3.5">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-[#71717A]">
                      Sample Platform Preview
                    </p>
                    <p className="text-sm font-semibold text-[#18181B]">
                      Evening Surplus Dispatch
                    </p>
                  </div>
                  <Badge tone="emerald">Safety Verified</Badge>
                </div>

                <div className="mt-4 space-y-3">
                  <div className="rounded-xl border border-[#E7E2D2] bg-[#FAF9F4] p-3.5">
                    <div className="flex items-center justify-between text-xs text-[#52525B]">
                      <span>Predicted Kitchen Surplus</span>
                      <span className="font-semibold text-[#14532D]">42.0 kg (~120 meals)</span>
                    </div>
                    <div className="mt-2 h-2 w-full rounded-full bg-[#DCE8D8]">
                      <div className="h-2 w-3/4 rounded-full bg-[#14532D]" />
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#E7E2D2] p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[#52525B]">
                        Top Ranked NGO Match (Sample)
                      </span>
                      <Badge tone="forest">94% fit score</Badge>
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-[#18181B]">
                      Bay Area Harvest Kitchen
                    </p>
                    <p className="text-xs text-[#52525B]">
                      1.4 km away · 205 kg capacity open · Refrigerated van ready
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#F4F8F2] px-3.5 py-2.5 text-[11px] text-[#14532D]">
                    Note: Values shown above are an illustrative sample scenario. Connect your
                    organization to view live operational telemetry.
                  </div>
                </div>
              </Card>
            </div>
          </div>

          {/* Sample Impact Baseline Bar */}
          <div className="mt-14">
            <p className="mb-3 text-xs font-medium uppercase tracking-wider text-[#71717A]">
              Sample Pilot Preview Metrics (Illustrative Baseline — Not Live Network Totals)
            </p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {SAMPLE_PREVIEW_METRICS.map((item) => (
                <Card key={item.label} padding="sm" className="bg-white/90">
                  <p className="text-xs font-medium text-[#52525B]">{item.label}</p>
                  <p className="mt-1 text-2xl font-semibold tracking-tight text-[#14532D] tabular-nums">
                    {item.value}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#71717A]">{item.note}</p>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#14532D]">
            Workflow Architecture
          </p>
          <h2 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-[#18181B]">
            From surplus forecast to verified community meal
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#52525B]">
            Every rescue batch moves through deterministic safety checks, capacity-aware NGO matching,
            and volunteer chain-of-custody tracking.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS.map((item) => (
            <Card key={item.step} hoverable>
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#DCE8D8]">
                  {item.icon}
                </div>
                <span className="text-xs font-semibold text-[#71717A]">{item.step}</span>
              </div>
              <h3 className="mt-4 text-base font-semibold text-[#18181B]">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#52525B]">{item.description}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Platform Features & Dual AI / Matching Preview */}
      <section id="features" className="border-y border-[#E7E2D2] bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div id="ai-preview" className="grid gap-8 lg:grid-cols-2">
            <Card className="bg-[#FAF9F4]" padding="lg">
              <div className="flex items-center justify-between">
                <Badge tone="forest">ML Surplus Prediction Preview</Badge>
                <span className="text-xs text-[#71717A]">Sample Model Card</span>
              </div>
              <h3 className="mt-4 text-xl font-semibold text-[#18181B]">
                Anticipate surplus before service closes
              </h3>
              <p className="mt-2 text-sm text-[#52525B]">
                Feed expected covers, day of week, weather, and event flags to estimate surplus weight
                and servings with confidence bands. AI assists planning—never food safety certification.
              </p>
              <div className="mt-5 grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-[#E7E2D2] bg-white p-3">
                  <p className="text-[11px] text-[#71717A]">Sample MAE</p>
                  <p className="text-lg font-semibold text-[#18181B] tabular-nums">3.4 kg</p>
                </div>
                <div className="rounded-xl border border-[#E7E2D2] bg-white p-3">
                  <p className="text-[11px] text-[#71717A]">Sample RMSE</p>
                  <p className="text-lg font-semibold text-[#18181B] tabular-nums">4.8 kg</p>
                </div>
                <div className="rounded-xl border border-[#E7E2D2] bg-white p-3">
                  <p className="text-[11px] text-[#71717A]">Sample R²</p>
                  <p className="text-lg font-semibold text-[#14532D] tabular-nums">0.86</p>
                </div>
              </div>
            </Card>

            <Card className="bg-[#FAF9F4]" padding="lg">
              <div className="flex items-center justify-between">
                <Badge tone="emerald">NGO Matching Preview</Badge>
                <span className="text-xs text-[#71717A]">Estimated vs Confirmed</span>
              </div>
              <h3 className="mt-4 text-xl font-semibold text-[#18181B]">
                Distance, cold-chain, and capacity ranked clearly
              </h3>
              <p className="mt-2 text-sm text-[#52525B]">
                RePlate separates automated match recommendations from confirmed NGO claims so
                dispatchers never double-book limited shelter capacity.
              </p>
              <div className="mt-5 space-y-2.5">
                <div className="flex items-center justify-between rounded-xl border border-[#E7E2D2] bg-white px-3.5 py-2.5 text-sm">
                  <span className="font-medium text-[#18181B]">Bay Area Harvest Kitchen</span>
                  <Badge tone="emerald">Confirmed Claim · 1.4 km</Badge>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-[#E7E2D2] bg-white px-3.5 py-2.5 text-sm">
                  <span className="font-medium text-[#18181B]">Tenderloin Community Table</span>
                  <Badge tone="amber">Estimated Match · 1.8 km</Badge>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* Impact Stories */}
      <section id="stories" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#14532D]">
              Illustrative Scenarios
            </p>
            <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-[#18181B]">
              Built for every participant in the rescue chain
            </h2>
          </div>
          <Link to="/register">
            <Button variant="secondary" size="sm">
              Join as Donor, NGO, or Volunteer
            </Button>
          </Link>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {SAMPLE_STORIES.map((story) => (
            <Card key={story.org} className="flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="neutral">{story.role}</Badge>
                  <span className="text-xs font-semibold text-[#14532D]">{story.metric}</span>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-[#52525B]">
                  &ldquo;{story.quote}&rdquo;
                </p>
              </div>
              <div className="mt-5 flex items-center gap-2 border-t border-[#E7E2D2] pt-3.5">
                <Utensils className="h-4 w-4 text-[#14532D]" />
                <span className="text-sm font-semibold text-[#18181B]">{story.org}</span>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E7E2D2] bg-white py-10">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <BrandMark size={28} />
            <div>
              <p className="text-sm font-semibold text-[#14532D]">RePlate AI</p>
              <p className="text-xs text-[#71717A]">
                Predict Surplus. Rescue Food. Redistribute Hope.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#52525B]">
            <Link to="/login" className="hover:text-[#14532D]">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-[#14532D]">
              Create Account
            </Link>
            <a href="/#how-it-works" className="hover:text-[#14532D]">
              Workflow
            </a>
            <a href="/#ai-preview" className="hover:text-[#14532D]">
              ML & Matching
            </a>
          </div>
        </div>
      </footer>
    </PublicLayout>
  );
};
