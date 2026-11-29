'use client';

import Link from 'next/link';
import { useAuth } from './AuthProvider';
import { isStaffRole } from '@/lib/auth';
import { useCart } from '@/lib/cart';
import { loginHref } from '@/lib/redirect';
import { usePathname } from 'next/navigation';
import { ThemeToggle } from './ThemeToggle';
import { Logo } from './Logo';
import { Button } from './ui/button';
import {
  Avatar,
  AvatarImage,
  AvatarFallback,
} from './ui/avatar';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from './ui/dropdown-menu';
import {
  Ticket,
  LogOut,
  Menu,
  X,
  Home,
  Compass,
  Building2,
  Store,
  Mail,
  Settings,
  LayoutDashboard,
  PlusCircle,
  Shield,
  ShoppingCart,
  Info,
  ChevronDown,
  Clapperboard,
  MapPin, ShoppingBag, BookOpen } from 'lucide-react';
import { NairaSign } from '@/components/icons/NairaSign';
import { useEffect, useState } from 'react';

// Kept inline in the desktop bar — the essentials for browsing/finding a
// ticket. Everything else lives in the "More" dropdown so the bar doesn't
// overflow and wrap onto two lines (it did, with 10 items inline).
const NAV_LINKS = [
  { href: '/events', label: 'Explore', icon: Compass },
  { href: '/movies', label: 'Movies', icon: Clapperboard },
  { href: '/venues', label: 'Venues', icon: MapPin },
  { href: '/find-tickets', label: 'Find My Ticket', icon: Ticket },
];

// Blog dropped from nav entirely (still reachable via the Footer/direct URL)
// per explicit feedback that the bar felt cluttered.
const MORE_LINKS = [
  { href: '/shop', label: 'Shop', icon: ShoppingBag },
  { href: '/organizers', label: 'Organizers', icon: Building2 },
  { href: '/vendors', label: 'Vendors', icon: Store },
  { href: '/pricing', label: 'Pricing', icon: NairaSign },
  { href: '/about', label: 'About Us', icon: Info },
  { href: '/docs', label: 'Docs', icon: BookOpen },
  { href: '/contact', label: 'Contact', icon: Mail },
];

const ALL_LINKS = [...NAV_LINKS, ...MORE_LINKS];

export function Navbar() {
  const { user, logout } = useAuth();
  const { itemCount } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  // "Log in" brings you back to this page afterwards.
  const pathname = usePathname();
  const [loginLink, setLoginLink] = useState('/login');
  useEffect(() => setLoginLink(loginHref()), [pathname]);

  return (
    <nav className="glass sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20 lg:h-24">
          <Link href="/" className="flex items-center space-x-2 group">
            <Logo
              className="h-16 lg:h-10 w-auto object-contain group-hover:scale-105 transition-transform"
              priority
            />
          </Link>

          <div className="hidden md:flex items-center space-x-6 lg:space-x-8">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-muted-foreground hover:text-foreground font-medium text-sm transition-colors whitespace-nowrap"
              >
                {link.label}
              </Link>
            ))}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-1 text-muted-foreground hover:text-foreground font-medium text-sm transition-colors whitespace-nowrap">
                  More <ChevronDown className="w-3.5 h-3.5" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {MORE_LINKS.map((link) => (
                  <DropdownMenuItem key={link.href} asChild>
                    <Link href={link.href}><link.icon className="w-4 h-4" /> {link.label}</Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div className="hidden md:flex items-center space-x-3">
            <Link href="/cart" className="relative">
              <Button variant="ghost" size="icon">
                <ShoppingCart className="w-5 h-5" />
              </Button>
              {itemCount > 0 && (
                <span className="absolute -top-1 -right-1 flex items-center justify-center w-4 h-4 rounded-full bg-primary text-primary-foreground text-[10px] font-bold">
                  {itemCount}
                </span>
              )}
            </Link>
            <ThemeToggle />

            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-full hover:bg-secondary/50 transition-colors max-w-[180px]">
                    <Avatar className="w-8 h-8">
                      {user.avatar_url && <AvatarImage src={user.avatar_url} alt={user.name} />}
                      <AvatarFallback>{user.name?.charAt(0)?.toUpperCase() || 'U'}</AvatarFallback>
                    </Avatar>
                    <span className="text-sm font-medium truncate">{user.name}</span>
                    <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="truncate">{user.email}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {isStaffRole(user.role) ? (
                    <DropdownMenuItem asChild>
                      <Link href="/admin"><Shield className="w-4 h-4" /> Dashboard</Link>
                    </DropdownMenuItem>
                  ) : user.role === 'organizer' ? (
                    <>
                      <DropdownMenuItem asChild>
                        <Link href="/organizer"><LayoutDashboard className="w-4 h-4" /> Dashboard</Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href="/create-event"><PlusCircle className="w-4 h-4" /> Create Event</Link>
                      </DropdownMenuItem>
                    </>
                  ) : user.role === 'vendor' ? (
                    <DropdownMenuItem asChild>
                      <Link href="/vendor"><Store className="w-4 h-4" /> My Listing</Link>
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem asChild>
                      <Link href="/dashboard"><LayoutDashboard className="w-4 h-4" /> Dashboard</Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem asChild>
                    <Link href="/my-tickets"><Ticket className="w-4 h-4" /> My Tickets</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/profile"><Settings className="w-4 h-4" /> Profile</Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive">
                    <LogOut className="w-4 h-4" /> Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="flex items-center space-x-2">
                <Button asChild variant="ghost">
                  <Link href={loginLink}>Log in</Link>
                </Button>
                <Button asChild variant="hero">
                  <Link href="/register">Sign up</Link>
                </Button>
              </div>
            )}
          </div>

          <div className="flex items-center space-x-4 md:hidden">
            <Link href="/cart" className="relative">
              <ShoppingCart className="w-5 h-5" />
              {itemCount > 0 && (
                <span className="absolute -top-2 -right-2 flex items-center justify-center w-4 h-4 rounded-full bg-primary text-primary-foreground text-[10px] font-bold">
                  {itemCount}
                </span>
              )}
            </Link>
            <ThemeToggle />
            <button
              className="text-foreground"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden fixed inset-x-0 top-20 h-[calc(100vh-5rem)] overflow-y-auto bg-background border-t border-border p-4 z-40 shadow-elevated">
            <div className="grid grid-cols-2 gap-2 mb-4">
              <Link href="/" className="flex items-center justify-center space-x-2 px-3 py-2 rounded-none bg-secondary/30 hover:bg-secondary/50 text-sm font-medium transition-colors" onClick={() => setMobileMenuOpen(false)}>
                <Home className="w-4 h-4" />
                <span>Home</span>
              </Link>
              {ALL_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="flex items-center justify-center space-x-2 px-3 py-2 rounded-none bg-secondary/30 hover:bg-secondary/50 text-sm font-medium transition-colors"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <link.icon className="w-4 h-4" />
                  <span>{link.label}</span>
                </Link>
              ))}
            </div>

            <div className="pt-4 border-t border-border">
              {user ? (
                <div className="space-y-3">
                  <div className="flex items-center space-x-3 px-2">
                    <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center text-primary font-bold text-sm">
                      {user.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm text-foreground truncate">{user.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-1">
                    {isStaffRole(user.role) ? (
                      <Link href="/admin" className="flex items-center space-x-3 px-3 py-2 rounded-none hover:bg-secondary/50 text-sm text-muted-foreground hover:text-primary font-medium transition-colors" onClick={() => setMobileMenuOpen(false)}>
                        <Shield className="w-4 h-4" />
                        <span>Admin Dashboard</span>
                      </Link>
                    ) : user.role === 'organizer' ? (
                      <>
                        <Link href="/organizer" className="flex items-center space-x-3 px-3 py-2 rounded-none hover:bg-secondary/50 text-sm text-muted-foreground hover:text-primary font-medium transition-colors" onClick={() => setMobileMenuOpen(false)}>
                          <LayoutDashboard className="w-4 h-4" />
                          <span>Organizer Dashboard</span>
                        </Link>
                        <Link href="/create-event" className="flex items-center space-x-3 px-3 py-2 rounded-none hover:bg-secondary/50 text-sm text-muted-foreground hover:text-primary font-medium transition-colors" onClick={() => setMobileMenuOpen(false)}>
                          <PlusCircle className="w-4 h-4" />
                          <span>Create Event</span>
                        </Link>
                      </>
                    ) : user.role === 'vendor' ? (
                      <Link href="/vendor" className="flex items-center space-x-3 px-3 py-2 rounded-none hover:bg-secondary/50 text-sm text-muted-foreground hover:text-primary font-medium transition-colors" onClick={() => setMobileMenuOpen(false)}>
                        <Store className="w-4 h-4" />
                        <span>My Listing</span>
                      </Link>
                    ) : (
                      <Link href="/dashboard" className="flex items-center space-x-3 px-3 py-2 rounded-none hover:bg-secondary/50 text-sm text-muted-foreground hover:text-primary font-medium transition-colors" onClick={() => setMobileMenuOpen(false)}>
                        <LayoutDashboard className="w-4 h-4" />
                        <span>Dashboard</span>
                      </Link>
                    )}
                    <Link href="/profile" className="flex items-center space-x-3 px-3 py-2 rounded-none hover:bg-secondary/50 text-sm text-muted-foreground hover:text-primary font-medium transition-colors" onClick={() => setMobileMenuOpen(false)}>
                      <Settings className="w-4 h-4" />
                      <span>Profile Settings</span>
                    </Link>
                    <Link href="/my-tickets" className="flex items-center space-x-3 px-3 py-2 rounded-none hover:bg-secondary/50 text-sm text-muted-foreground hover:text-primary font-medium transition-colors" onClick={() => setMobileMenuOpen(false)}>
                      <Ticket className="w-4 h-4" />
                      <span>My Tickets</span>
                    </Link>
                  </div>

                  <button
                    onClick={() => { logout(); setMobileMenuOpen(false); }}
                    className="w-full flex items-center justify-center space-x-2 bg-destructive/10 text-destructive font-medium py-2 rounded-none text-sm hover:bg-destructive/20 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Logout</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <Button asChild variant="outline" onClick={() => setMobileMenuOpen(false)}>
                    <Link href={loginLink}>Log in</Link>
                  </Button>
                  <Button asChild variant="hero" onClick={() => setMobileMenuOpen(false)}>
                    <Link href="/register">Sign up</Link>
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
