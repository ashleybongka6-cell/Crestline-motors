import type { MouseEvent } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, ChevronRight } from 'lucide-react';
import { BUYER_GUIDES, SEO_CATEGORIES, type BuyerGuide, type SeoCategoryDef } from '../seo/categoriesAndGuides';
import type { Discount, Vehicle } from '../types';
import { VehicleCard } from './VehicleCard';

interface CategoryLandingPageProps {
  category: SeoCategoryDef;
  vehicles: Vehicle[];
  discounts: Discount[];
  cartIds: string[];
  compareIds: string[];
  onNavigateUrl: (url: string) => void;
  onViewDetails: (vehicle: Vehicle) => void;
  onAddToCart: (vehicle: Vehicle) => void;
  onBuyNow: (vehicle: Vehicle) => void;
  onToggleCompare: (vehicle: Vehicle) => void;
}

export function CategoryLandingPage({
  category,
  vehicles,
  discounts,
  cartIds,
  compareIds,
  onNavigateUrl,
  onViewDetails,
  onAddToCart,
  onBuyNow,
  onToggleCompare,
}: CategoryLandingPageProps) {
  const handleLink = (e: MouseEvent<HTMLAnchorElement>, url: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigateUrl(url);
  };

  const publishedAvailable = vehicles.filter(
    (v) => v.publicationStatus === 'Published' && v.availability === 'Available' && category.matches(v),
  );

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[#52575E]">
        <a href="/" onClick={(e) => handleLink(e, '/')} className="hover:text-[#101214] underline-offset-2 hover:underline">
          Home
        </a>
        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
        <a href="/vehicles" onClick={(e) => handleLink(e, '/vehicles')} className="hover:text-[#101214] underline-offset-2 hover:underline">
          Inventory
        </a>
        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
        <span className="font-medium text-[#101214]">{category.name}</span>
      </nav>

      <header className="bg-[#FAF9F6] border border-[#E6E6E2] rounded-2xl p-6 sm:p-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#101214] tracking-tight">
            {category.h1}
          </h1>
          <span className="px-3 py-1 rounded-lg bg-white border border-[#E6E6E2] text-xs font-semibold text-[#047857] tabular-nums">
            {publishedAvailable.length} Available
          </span>
        </div>
        <p className="text-sm sm:text-[15px] text-[#383B40] max-w-3xl leading-relaxed">
          {category.intro}
        </p>
        <ul className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
          {category.highlights.map((item) => (
            <li key={item} className="flex items-start gap-2 text-xs text-[#383B40] bg-white border border-[#E6E6E2] rounded-xl p-3.5">
              <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </header>

      <section aria-label={category.name}>
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E6E6E2] mb-6">
          <h2 className="text-lg font-bold text-[#101214]">
            Available {category.shortLabel} Listings
          </h2>
          <a
            href="/vehicles"
            onClick={(e) => handleLink(e, '/vehicles')}
            className="text-xs font-semibold text-[#047857] hover:underline inline-flex items-center gap-1"
          >
            <span>Open Full Filter Inventory</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>

        {publishedAvailable.length === 0 ? (
          <div className="p-10 rounded-xl border border-[#E6E6E2] bg-[#FAF9F6] text-center space-y-3">
            <h3 className="text-base font-semibold text-[#101214]">
              No vehicles currently listed under {category.name}
            </h3>
            <p className="text-xs text-[#52575E]">
              Browse our full inventory of available cars between $2,000 and $8,500.
            </p>
            <a
              href="/vehicles"
              onClick={(e) => handleLink(e, '/vehicles')}
              className="inline-block px-4 py-2 rounded-lg bg-[#101214] text-white text-xs font-semibold"
            >
              Browse All Vehicles
            </a>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-8">
            {publishedAvailable.map((vehicle, idx) => (
              <VehicleCard
                key={vehicle.id}
                vehicle={vehicle}
                discounts={discounts}
                inCart={cartIds.includes(vehicle.id)}
                inCompare={compareIds.includes(vehicle.id)}
                onViewDetails={onViewDetails}
                onAddToCart={onAddToCart}
                onBuyNow={onBuyNow}
                onToggleCompare={onToggleCompare}
                prioritizeImage={idx < 4}
              />
            ))}
          </div>
        )}
      </section>

      <section aria-label="Explore other vehicle categories" className="pt-8 border-t border-[#E6E6E2]">
        <h2 className="text-base font-bold text-[#101214] mb-4">Explore Other Vehicle Categories</h2>
        <div className="flex flex-wrap gap-2.5">
          {SEO_CATEGORIES.filter((c) => c.slug !== category.slug).map((other) => (
            <a
              key={other.slug}
              href={`/cars/${other.slug}`}
              onClick={(e) => handleLink(e, `/cars/${other.slug}`)}
              className="px-3.5 py-2 rounded-lg border border-[#DCDCD7] bg-white text-xs font-medium text-[#101214] hover:border-[#047857] hover:text-[#047857] transition-colors"
            >
              {other.name}
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}

export function GuidesHubPage({ onNavigateUrl }: { onNavigateUrl: (url: string) => void }) {
  const handleLink = (e: MouseEvent<HTMLAnchorElement>, url: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigateUrl(url);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[#52575E]">
        <a href="/" onClick={(e) => handleLink(e, '/')} className="hover:text-[#101214] hover:underline">
          Home
        </a>
        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
        <span className="font-medium text-[#101214]">Buying Guides</span>
      </nav>

      <header className="space-y-3">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#047857]">
          <BookOpen className="w-4 h-4" aria-hidden="true" />
          <span>Crestline Cars Buyer Resources</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#101214] tracking-tight">
          Used Car Buying Guides &amp; Inspection Resources
        </h1>
        <p className="text-sm sm:text-[15px] text-[#4B5563] max-w-2xl leading-relaxed">
          Practical guides prepared by the Crestline Cars team to help buyers evaluate vehicle mileage, drivetrains, inspection notes, and safe direct payment coordination in the United States.
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {BUYER_GUIDES.map((guide) => (
          <article
            key={guide.slug}
            className="bg-white border border-[#E6E6E2] rounded-xl p-6 flex flex-col justify-between gap-4 hover:border-[#047857]/50 transition-colors"
          >
            <div className="space-y-2.5">
              <div className="text-xs text-[#52575E]">
                <time dateTime={guide.updatedAt}>Updated {guide.updatedAt}</time> · {guide.readTime}
              </div>
              <h2 className="text-lg font-bold text-[#101214]">
                <a
                  href={`/guides/${guide.slug}`}
                  onClick={(e) => handleLink(e, `/guides/${guide.slug}`)}
                  className="hover:text-[#047857] transition-colors"
                >
                  {guide.title}
                </a>
              </h2>
              <p className="text-sm text-[#4B5563] leading-relaxed">{guide.summary}</p>
            </div>
            <div>
              <a
                href={`/guides/${guide.slug}`}
                onClick={(e) => handleLink(e, `/guides/${guide.slug}`)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#047857] hover:underline"
              >
                <span>Read Guide</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function GuideDetailPage({
  guide,
  onNavigateUrl,
}: {
  guide: BuyerGuide;
  onNavigateUrl: (url: string) => void;
}) {
  const handleLink = (e: MouseEvent<HTMLAnchorElement>, url: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigateUrl(url);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[#52575E]">
        <a href="/" onClick={(e) => handleLink(e, '/')} className="hover:text-[#101214] hover:underline">
          Home
        </a>
        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
        <a href="/guides" onClick={(e) => handleLink(e, '/guides')} className="hover:text-[#101214] hover:underline">
          Buying Guides
        </a>
        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
        <span className="font-medium text-[#101214] truncate">{guide.title}</span>
      </nav>

      <article className="bg-white border border-[#E6E6E2] rounded-2xl p-6 sm:p-10 space-y-8">
        <header className="space-y-3 pb-6 border-b border-[#EFEFED]">
          <div className="text-xs text-[#52575E]">
            <span>By Crestline Cars Editorial Team</span> ·{' '}
            <time dateTime={guide.updatedAt}>Updated {guide.updatedAt}</time> · {guide.readTime}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#101214] tracking-tight text-balance">
            {guide.title}
          </h1>
          <p className="text-base text-[#383B40] leading-relaxed">{guide.summary}</p>
        </header>

        <div className="space-y-7">
          {guide.sections.map((section) => (
            <section key={section.heading} className="space-y-3">
              <h2 className="text-lg font-bold text-[#101214]">{section.heading}</h2>
              {section.paragraphs.map((p, idx) => (
                <p key={idx} className="text-[15px] text-[#383B40] leading-relaxed">
                  {p}
                </p>
              ))}
              {section.bullets && (
                <ul className="space-y-2 pl-4 list-disc text-sm text-[#383B40]">
                  {section.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        <footer className="pt-6 border-t border-[#EFEFED] space-y-3">
          <h2 className="text-sm font-bold text-[#101214]">Continue Exploring Crestline Cars</h2>
          <div className="flex flex-wrap gap-3">
            {guide.relatedLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => handleLink(e, link.href)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FAF9F6] border border-[#E6E6E2] text-xs font-semibold text-[#047857] hover:border-[#047857]"
              >
                <span>{link.label}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            ))}
          </div>
        </footer>
      </article>
    </div>
  );
}
