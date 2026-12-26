import { Link } from 'react-router-dom';
import { Mail, MapPin } from 'lucide-react';
import { Logo } from './Logo';

export function Footer() {
  return (
    <footer className="bg-navy-900 text-navy-200 border-t border-navy-800 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid gap-10 md:grid-cols-4">
        <div className="md:col-span-2 space-y-4">
          <Logo light />
          <p className="text-sm text-stone-400 max-w-md leading-relaxed">
            Don&apos;t just plan your trip — let AI manage it. Built to turn travel preferences
            into practical itineraries, structured INR budgets, interactive route maps, and
            approval-gated schedule adjustments.
          </p>
        </div>

        <div>
          <h3 className="text-white font-medium text-xs uppercase tracking-[0.12em] mb-4">
            Product
          </h3>
          <ul className="space-y-2.5 text-sm text-stone-400">
            <li><Link to="/" className="hover:text-white transition">Overview</Link></li>
            <li><Link to="/plan" className="hover:text-white transition">Plan a Trip</Link></li>
            <li><Link to="/recommend" className="hover:text-white transition">Destination Finder</Link></li>
            <li><Link to="/dashboard" className="hover:text-white transition">My Trips</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-white font-medium text-xs uppercase tracking-[0.12em] mb-4">
            Contact
          </h3>
          <ul className="space-y-2.5 text-sm text-stone-400">
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-stone-500" />
              hello@trippilot.ai
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-stone-500" />
              Bengaluru, India
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-navy-800 py-5 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-stone-500">
          <span>© {new Date().getFullYear()} TripPilot AI. All rights reserved.</span>
          <span>Demo estimates labelled clearly · INR currency</span>
        </div>
      </div>
    </footer>
  );
}
