import type { Metadata } from 'next';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { DocsToc, DocsSection } from '@/components/docs/DocsToc';
import { LiveFees } from '@/components/docs/LiveFees';
import {
  Briefcase, Ticket, Store, Megaphone, Users, Search, Wallet, Sparkles, Eye, ShieldCheck, HeartHandshake, Compass,
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'Documentation — Spotlighticket',
  description:
    'How Spotlighticket works: accounts, events and ticketing, promoters, the vendor marketplace, Ticket Finder, payments, wallets and payouts.',
  alternates: { canonical: '/docs' },
};

const SECTIONS: DocsSection[] = [
  { id: 'introduction', title: 'Introduction' },
  { id: 'accounts', title: 'Accounts' },
  { id: 'organizers', title: 'Event organizer features' },
  { id: 'promoters', title: 'Promoters and team sales' },
  { id: 'marketplace', title: 'Vendor marketplace' },
  { id: 'attendees', title: 'Attendee features' },
  { id: 'ticket-finder', title: 'Ticket Finder' },
  { id: 'payments', title: 'Payments and service charges' },
  { id: 'wallets', title: 'Wallets, withdrawals and payouts' },
  { id: 'security', title: 'Account security and verification' },
  { id: 'ecosystem', title: 'The Spotlighticket ecosystem' },
  { id: 'why', title: 'Why Spotlighticket?' },
  { id: 'vision', title: 'Our vision' },
  { id: 'help', title: 'Getting help' },
];

export default function DocsPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <section className="relative py-16 sm:py-20 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-hero" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <p className="text-sm font-medium text-primary mb-3">Platform documentation</p>
          <h1 className="text-4xl sm:text-5xl font-display font-bold mb-4 max-w-3xl">
            Everything you can do on <span className="text-gradient">Spotlighticket</span>
          </h1>
          <p className="text-lg sm:text-xl text-muted-foreground max-w-3xl">
            Where Event Meets Excitement. A guide to the platform for organizers, attendees, vendors and promoters:
            what each feature does and how to use it.
          </p>
          <p className="text-sm text-muted-foreground mt-6">First published 29 November 2026 · Last updated 1 December 2026</p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pb-20 grid lg:grid-cols-[260px_minmax(0,1fr)] gap-10">
        <aside>
          <DocsToc sections={SECTIONS} />
        </aside>

        <main className="min-w-0 space-y-16 text-muted-foreground leading-relaxed">
          <Section n={1} id="introduction" title="Introduction">
            <p>
              Spotlighticket is an event ticketing, discovery, management and marketplace platform. It makes it simpler to create,
              promote, manage and attend events and entertainment experiences.
            </p>
            <p>
              Organizers create events, sell tickets, manage attendees, work with promoters, find vendors, follow their sales and
              manage their money in one place. Attendees discover events, buy tickets and recover misplaced ones. Vendors and service
              providers showcase and sell their products through their own storefront.
            </p>
            <p>Tickets are available in three categories:</p>
            <div className="grid sm:grid-cols-3 gap-4">
              <Tile icon={Ticket} title="Events" text="Concerts, conferences, workshops, parties and more." href="/events" />
              <Tile icon={Compass} title="Locations & attractions" text="Admission to venues, parks and experience centres." href="/venues" />
              <Tile icon={Sparkles} title="Movies" text="Cinema screenings and premieres." href="/movies" />
            </div>
            <p>
              One objective runs through all of it: making event management, ticket distribution, discovery and ticket buying easier
              and more efficient.
            </p>
          </Section>

          <Section n={2} id="accounts" title="Accounts">
            <p>There are three kinds of account. You choose one when you sign up.</p>

            <Sub title="2.1 Organizer account">
              <p>For individuals, businesses, event companies and organizations that create and run events. From the organizer dashboard you can:</p>
              <List items={[
                'Create, edit, publish and unpublish events, movies and locations.',
                'Set up ticket types with their own prices and quantities, plus coupons.',
                'Follow ticket sales and earnings as they happen.',
                'See, update, sort and export attendee details.',
                'Add your lineup and special guests to the event page.',
                'Create promoter links and track each promoter’s sales.',
                'Accept donations, kept in a separate donations wallet.',
                'Scan tickets at the door.',
                'Withdraw earnings, or receive automatic payouts once verified.',
              ]} />
            </Sub>

            <Sub title="2.2 Attendee account">
              <p>For people who want to discover and attend experiences. Attendees can:</p>
              <List items={[
                'Discover events, movies and locations.',
                'Buy tickets for themselves or for other people.',
                'Find all their tickets under My Tickets, and shop orders under My Orders.',
                'Recover misplaced tickets with Ticket Finder.',
                'Promote events and track their own sales and earnings.',
              ]} />
              <Callout>
                You don’t need an organizer account to promote events or sell tickets for an organizer. Promoters and sales team members
                use their existing attendee (or organizer) account; see <a href="#promoters" className="text-primary hover:underline">Promoters and team sales</a>.
              </Callout>
            </Sub>

            <Sub title="2.3 Vendor account">
              <p>
                For businesses, service providers, suppliers and individuals who want to sell on Spotlighticket. Vendors get a dashboard to
                manage their listing, products, portfolio and orders, and a public storefront where customers can buy directly.
              </p>
            </Sub>

            <Sub title="2.4 Signing up">
              <p>
                To sign up, enter your email address and confirm it with the 6-digit code we send you. This makes sure nobody can open an account with
                someone else’s email. You can sign up as an attendee, an organizer or a vendor.
              </p>
            </Sub>
          </Section>

          <Section n={3} id="organizers" title="Event organizer features">
            <Sub title="3.1 Creating and managing events">
              <p>Create an event from your dashboard and give it:</p>
              <List items={[
                'A name and description.',
                'A banner and promotional images.',
                'The date and time.',
                'The venue and location, shown on a map.',
                'Its ticket types, prices and quantities.',
                'Whether you or your attendees cover the service charge.',
                'Whether it accepts donations.',
              ]} />
              <p>
                Every published event gets its own page to share. When the link is shared on WhatsApp, X, Instagram or elsewhere, the
                preview shows the event’s own image, title and description.
              </p>
            </Sub>

            <Sub title="3.2 Ticket types, coupons and codes">
              <p>
                Offer several ticket types per event, for example Regular, VIP and Table for 10, each with its own price and quantity.
                Buyers pick a type and quantity, and the event page shows when a type sells out.
              </p>
              <List items={[
                'Coupons: discount codes you create for an event, as a percentage or a fixed amount, with optional usage limits.',
                'Partnership and promoter codes: buyers can paste a code at checkout, and the sale is credited to that partner or promoter.',
              ]} />
            </Sub>

            <Sub title="3.3 Free and paid events">
              <p>
                Events can be paid or free. For free events, attendees register and get a ticket without paying. This suits concerts,
                conferences, workshops, networking events, community programmes, exhibitions, private gatherings and more.
              </p>
            </Sub>

            <Sub title="3.4 Publishing, unpublishing and stopping sales">
              <p>You decide when an event is public, and you can take it back down without deleting it.</p>
              <List items={[
                'Unpublish: hides the event from the public while keeping everything (tickets sold, attendees, earnings). Publish again whenever you’re ready.',
                'Stop sales: keeps the event visible but pauses ticket sales, for example while you change details or when you’ve reached capacity. Restart them with one tap. Only the organizer and Spotlighticket super-admins can do this.',
              ]} />
            </Sub>

            <Sub title="3.5 When tickets are on sale">
              <p>
                Tickets stay on sale through the event day, so latecomers can still buy at the door. Sales close automatically 24 hours
                after the end of the event date, and the event page shows when sales have ended.
              </p>
            </Sub>

            <Sub title="3.6 Verified organizer programme">
              <p>
                Organizers can verify their identity (KYC) from the Verification page. Verified organizers get a verified badge and more
                chances to have their events promoted by Spotlighticket, which helps them reach their audience and sell out. Benefits:
              </p>
              <List items={[
                'More visibility for your events.',
                'Extra promotional opportunities.',
                'More confidence for ticket buyers.',
                'Better reach to the right audiences.',
                'Eligibility for automatic payouts.',
              ]} />
              <p>You’ll get an email and a dashboard notice as soon as your verification is reviewed.</p>
            </Sub>

            <Sub title="3.7 Attendees and check-in">
              <p>
                The Attendees page lists everyone who has a ticket for each event: name, email, phone number, ticket type and status. You can:
              </p>
              <List items={[
                'Search, sort and update attendee details.',
                'Export the list to Excel (XLSX) or CSV for planning, communication and check-in.',
                'Scan ticket QR codes at the door with Scan Tickets. Each ticket checks in once, so copies are caught.',
              ]} />
              <p>Attendee information is only visible to the event’s organizer and authorised Spotlighticket staff, under our privacy policy.</p>
            </Sub>

            <Sub title="3.8 Lineup and guest list">
              <p>
                Add the artists, speakers, hosts and special guests appearing at your event, each with a photo and a role (for example
                Headliner or Keynote speaker). They appear on the event page to help sell it. Manage them from the event page or from
                Lineup &amp; Guests in your dashboard.
              </p>
            </Sub>

            <Sub title="3.9 Donations and voluntary contributions">
              <p>
                Turn on Accept donations for any event, free or paid, and a Donate to show support box appears on its page. It suits charity events,
                fundraisers, community programmes and social projects, and any event where fans want to give more. For example:
              </p>
              <List items={[
                'A free community event that accepts voluntary contributions.',
                'A paid concert where attendees can add a donation.',
                'A fundraiser that takes contributions alongside ticket sales.',
              ]} />
              <p>
                Donors can add a message or give anonymously. Spotlighticket’s donation fee is taken from the donated amount, and the rest
                goes to your <strong className="text-foreground">donations wallet</strong>. That wallet is separate from your ticket money, and you can withdraw from it on its own.
                The Donations page shows every donor, what they gave and what you received.
              </p>
            </Sub>

            <Sub title="3.10 Sales and earnings">
              <p>
                Your dashboard shows tickets sold, earnings per event, recent orders and your wallet balances. Use it to see which events
                and promoters are performing, keep an eye on tickets left, and decide what to do next.
              </p>
            </Sub>
          </Section>

          <Section n={4} id="promoters" title="Promoters and team sales">
            <Sub title="4.1 Promoter links">
              <p>
                Instead of one general link, give each promoter their own link to your event. This suits influencers, brand ambassadors,
                campus representatives, field agents, your own sales team, and partner organizations. Each promoter shares their link,
                and every ticket bought through it is credited to them. A promoter can also share their code to paste at checkout.
              </p>
            </Sub>

            <Sub title="4.2 Commission you set per event">
              <p>
                You set the commission percentage for each event, and you can give a particular promoter a different rate. Commission
                comes out of the organizer’s share of the ticket sale and goes to the promoter automatically. If an order is refunded or reversed,
                the commission is reversed too.
              </p>
            </Sub>

            <Sub title="4.3 Real-time tracking">
              <p>For every promoter you can see:</p>
              <List items={[
                'How many link clicks and tickets they have brought in.',
                'The sales value and the commission earned.',
                'Who your best performers are, so you know where to focus your promotion.',
              ]} />
            </Sub>

            <Sub title="4.4 No separate account needed">
              <p>
                Promoters and team members use their existing attendee or organizer account. In My Promotions they see their links, sales
                and commission, and their earnings go to their wallet like any other earnings.
              </p>
            </Sub>
          </Section>

          <Section n={5} id="marketplace" title="Vendor marketplace">
            <p>
              Spotlighticket goes beyond ticketing. Events need decorators, photographers, caterers, planners, equipment suppliers,
              entertainers and more, and the marketplace brings them into the same place as the events.
            </p>
            <Sub title="5.1 Vendor dashboard and storefront">
              <List items={[
                'Listing: your business, category, city, contact details and description.',
                'Products: items for sale, each with several photos, a price and stock.',
                'Portfolio: photos and descriptions of past work, to win bookings.',
                'Delivery: pickup, delivery, or both, and your delivery fee.',
              ]} />
              <p>Each vendor gets a public storefront, and products also appear in the Shop.</p>
            </Sub>
            <Sub title="5.2 Selling and orders">
              <p>
                Customers buy products with the same checkout as tickets, and can mix products and tickets in one cart. Vendors manage
                orders from their dashboard and mark each one as processing, shipped and delivered. Once an order is marked delivered, the
                vendor’s wallet is credited, minus Spotlighticket’s marketplace fee.
              </p>
            </Sub>
            <Sub title="5.3 Vendor verification">
              <p>
                Verification is encouraged but not required. Verified vendors get a badge and appear first in the vendor directory, which builds trust with buyers.
              </p>
            </Sub>
            <Sub title="5.4 Benefits">
              <div className="grid sm:grid-cols-2 gap-4">
                <Card title="For vendors" items={['A dedicated dashboard', 'An online storefront with checkout', 'Visibility to an events audience', 'Payment handled for you']} />
                <Card title="For organizers" items={['Easier vendor discovery', 'Many service providers in one place', 'Simpler sourcing for events', 'A connected planning ecosystem']} />
              </div>
            </Sub>
          </Section>

          <Section n={6} id="attendees" title="Attendee features">
            <Sub title="6.1 Discovery">
              <p>Browse and search events, movies and locations by category, city and date, and see what’s trending this week.</p>
            </Sub>
            <Sub title="6.2 Buying tickets">
              <p>
                Pick your tickets, add a coupon or partner code if you have one, and pay securely with the options shown at checkout (card, bank transfer and more). You can
                check out as a guest or signed in. Your tickets arrive by email as PDFs with QR codes and are saved under My Tickets.
              </p>
            </Sub>
            <Sub title="6.3 Tickets for other people">
              <p>
                Buying for friends, family or colleagues? Enter a name and email for each ticket at checkout. Each person gets their own
                ticket by email and can find it in their own account.
              </p>
            </Sub>
            <Sub title="6.4 Locations, attractions and movies">
              <p>
                Beyond events, buy admission to locations and attractions (recreation spots, parks and experience centres) and tickets for
                movie screenings, all with the same checkout and My Tickets.
              </p>
            </Sub>
          </Section>

          <Section n={7} id="ticket-finder" title="Ticket Finder">
            <p>
              Lost a confirmation email or changed phones? Ticket Finder lets you recover your tickets with the email address you used to buy them,
              without having to contact the organizer.
            </p>
            <ol className="list-decimal pl-6 space-y-2">
              <li>Go to <Link href="/find-tickets" className="text-primary hover:underline">Find My Ticket</Link>.</li>
              <li>Enter the email address you used when buying.</li>
              <li>Enter the one-time code we email to that address. This proves the email is yours.</li>
              <li>See every ticket bought with that email, and choose the ones you want sent to you again.</li>
            </ol>
          </Section>

          <Section n={8} id="payments" title="Payments and service charges">
            <p>
              Payments are processed by trusted, PCI-compliant payment providers: naira payments for local buyers and dollar card
              payments for international buyers. Spotlighticket never stores card details.
            </p>
            <Sub title="8.1 Standard service charges">
              <LiveFees />
              <p>
                For each event, the organizer chooses who pays the ticket service charge: they can absorb it, or add it to the buyer’s total.
                Try the <Link href="/pricing" className="text-primary hover:underline">pricing calculator</Link> to see exactly what you receive in naira or dollars.
              </p>
            </Sub>
          </Section>

          <Section n={9} id="wallets" title="Wallets, withdrawals and payouts">
            <Sub title="9.1 Your wallets">
              <List items={[
                'Main wallet: ticket sales, shop orders and promoter commission.',
                'Donations wallet: donations to your events, after the donation fee.',
              ]} />
              <p>Each wallet shows its available balance, total earned, total withdrawn, pending withdrawals and a full history.</p>
            </Sub>
            <Sub title="9.2 Withdrawals">
              <p>
                Withdraw from either wallet to a Nigerian (NGN) bank account. Pick your bank and enter the 10-digit account number, and we
                confirm the account name with the bank before anything is sent. Our finance team processes your request and you’re notified when it’s paid.
              </p>
            </Sub>
            <Sub title="9.3 Automatic payouts">
              <p>
                Verified organizers can qualify for automatic payouts: eligible withdrawals are paid straight away, without waiting
                for manual review.
              </p>
            </Sub>
            <Sub title="9.4 Refunds, reversals and adjustments">
              <p>
                If a payment turns out to be fraudulent, Spotlighticket can reverse it. The money goes back to the payer, the tickets are cancelled, and the
                earnings from that order (including any promoter commission) are taken back from the wallet they were paid into. If that
                money has already been withdrawn, the wallet shows an amount owed, which new earnings cover first. Any manual credit or
                debit by our team always comes with a stated purpose and shows in your history.
              </p>
            </Sub>
          </Section>

          <Section n={10} id="security" title="Account security and verification">
            <List items={[
              'Email verification: every new account confirms its email with a one-time code.',
              'Passkeys: sign in with your fingerprint, face or device PIN instead of a password. Set them up under Profile → Security.',
              'Inactivity lock: after a period of inactivity your session locks. Tap Continue and we email a code to unlock it.',
              'Identity verification (KYC): for organizers, and optionally vendors, to earn the verified badge and its benefits.',
              'Announcements: important notices and reminders appear at the top of your dashboard.',
            ]} />
          </Section>

          <Section n={11} id="ecosystem" title="The Spotlighticket ecosystem">
            <div className="grid sm:grid-cols-2 gap-4">
              <Tile icon={Briefcase} title="Organizers" text="Create events, sell tickets, manage attendees, work with promoters, find vendors and manage their money." />
              <Tile icon={Ticket} title="Attendees" text="Discover experiences, buy tickets for themselves and others, and recover misplaced tickets." />
              <Tile icon={Store} title="Vendors" text="Showcase and sell products and services through a dashboard and online storefront." />
              <Tile icon={Megaphone} title="Promoters & team members" text="Sell tickets through their own links and track their sales and earnings, using their existing account." />
            </div>
          </Section>

          <Section n={12} id="why" title="Why Spotlighticket?">
            <div className="grid sm:grid-cols-2 gap-4">
              {[
                { icon: Sparkles, t: 'More than ticketing', d: 'Event management, ticketing, a vendor marketplace and sales coordination in one place.' },
                { icon: Eye, t: 'Better visibility', d: 'Verified organizers get more promotion, and every shared link shows a rich preview.' },
                { icon: Search, t: 'Easy ticket recovery', d: 'Customers recover misplaced tickets with their purchase email.' },
                { icon: Users, t: 'Promoter accountability', d: 'Every promoter’s sales and commission are tracked to the ticket.' },
                { icon: HeartHandshake, t: 'Donations built in', d: 'Accept support on any event, with its own wallet.' },
                { icon: ShieldCheck, t: 'Flexible event controls', d: 'Unpublish events or stop sales at any time.' },
                { icon: Wallet, t: 'Simple money management', d: 'Clear wallets, verified bank withdrawals and automatic payouts.' },
                { icon: Compass, t: 'Every kind of ticket', d: 'Events, locations and movies in one checkout.' },
              ].map((x) => (
                <div key={x.t} className="glass rounded-2xl p-5 flex gap-4">
                  <x.icon className="w-6 h-6 text-primary shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-foreground">{x.t}</p>
                    <p className="text-sm">{x.d}</p>
                  </div>
                </div>
              ))}
            </div>
          </Section>

          <Section n={13} id="vision" title="Our vision">
            <p>
              Spotlighticket aims to be more than a ticketing website: a connected digital ecosystem that makes the business of events,
              entertainment and experiences simpler.
            </p>
            <p>
              Organizers should have the tools to create successful events, reach their audiences, coordinate their teams, find vendors
              and manage ticket sales. Attendees should have an easy way to discover and access experiences. Vendors should have a
              relevant audience for their products and services.
            </p>
            <p>
              From event creation and ticket purchases to vendor discovery, promoter management, sales tracking and ticket recovery,
              we’re making the whole event journey more connected.
            </p>
            <div className="glass rounded-2xl p-8 text-center">
              <p className="font-display font-bold text-2xl text-foreground">SPOTLIGHTICKET</p>
              <p className="text-gradient font-display font-semibold text-lg mt-1">Where Event Meets Excitement.</p>
            </div>
          </Section>

          <Section n={14} id="help" title="Getting help">
            <List items={[
              <>Answers to common questions: <Link href="/faq" className="text-primary hover:underline">FAQ</Link>.</>,
              <>Need a hand with an order, event or payout? Open a <Link href="/support" className="text-primary hover:underline">support ticket</Link>.</>,
              <>Anything else: <Link href="/contact" className="text-primary hover:underline">contact us</Link>.</>,
            ]} />
          </Section>
        </main>
      </div>

      <Footer />
    </div>
  );
}

function Section({ n, id, title, children }: { n: number; id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 space-y-4">
      <h2 className="font-display font-bold text-2xl sm:text-3xl text-foreground">
        <span className="text-primary">{n}.</span> {title}
      </h2>
      {children}
    </section>
  );
}

function Sub({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-3 pt-2">
      <h3 className="font-display font-semibold text-lg text-foreground">{title}</h3>
      {children}
    </div>
  );
}

function List({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="space-y-2">
      {items.map((item, i) => (
        <li key={i} className="flex gap-3">
          <span className="mt-2.5 w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function Callout({ children }: { children: React.ReactNode }) {
  return <div className="border-l-4 border-primary bg-primary/5 rounded-r-xl px-4 py-3 text-sm">{children}</div>;
}

function Tile({ icon: Icon, title, text, href }: { icon: any; title: string; text: string; href?: string }) {
  const body = (
    <>
      <Icon className="w-7 h-7 text-primary mb-3" />
      <p className="font-semibold text-foreground">{title}</p>
      <p className="text-sm mt-1">{text}</p>
    </>
  );
  return href ? (
    <Link href={href} className="glass rounded-2xl p-5 block hover:border-primary/50 transition-colors">{body}</Link>
  ) : (
    <div className="glass rounded-2xl p-5">{body}</div>
  );
}

function Card({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="glass rounded-2xl p-5">
      <p className="font-semibold text-foreground mb-3">{title}</p>
      <List items={items} />
    </div>
  );
}
