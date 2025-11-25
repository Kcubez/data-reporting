'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LayoutDashboard, FileText, LogOut, Lock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { logout } from '@/app/actions/auth';
import { Button } from '@/components/ui/button';
import { useSearchParams } from 'next/navigation';

const navItems = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, requiresData: false },
  { label: 'Daily/ Weekly/ Monthly Sales Report', href: '/dashboard?report=daily-sales', icon: FileText, requiresData: true },
  { label: 'Product-wise Sales Report', href: '/dashboard?report=product-sales', icon: FileText, requiresData: true },
  { label: 'Customer-wise Sales Report', href: '/dashboard?report=customer-sales', icon: FileText, requiresData: true },
  { label: 'Sales Vs Cost (Profit Report)', href: '/dashboard?report=profit-analysis', icon: FileText, requiresData: true },
];

interface SidebarProps {
  hasData?: boolean;
}

export function Sidebar({ hasData = false }: SidebarProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const currentReport = searchParams.get('report');

  const handleLogout = async () => {
    await logout();
    router.push('/login');
    router.refresh();
  };

  return (
    <div className="w-64 border-r border-blue-100 bg-gradient-to-b from-slate-900 via-blue-900 to-indigo-900 h-screen flex flex-col">
      <div className="p-6 border-b border-blue-800/30">
        <div className="h-12 w-full flex items-center justify-center">
          <img src="/mot-logo_cropped.png" alt="Company Logo" className="h-full object-contain" />
        </div>
      </div>
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map(item => {
          const isReportLink = item.href.includes('?report=');
          const itemReportType = isReportLink ? item.href.split('=')[1] : null;
          
          const isActive = isReportLink 
            ? currentReport === itemReportType
            : !currentReport;

          const isDisabled = item.requiresData && !hasData;

          if (isDisabled) {
            return (
              <div
                key={item.label}
                className="flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md text-blue-300/40 cursor-not-allowed opacity-50"
                title="Please upload data first"
              >
                <Lock className="h-4 w-4 flex-shrink-0" />
                {item.label}
              </div>
            );
          }

          return (
            <Link
              key={item.label}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md transition-all duration-200',
                isActive 
                  ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white shadow-lg shadow-blue-500/50' 
                  : 'text-blue-100 hover:bg-white/10 hover:text-white'
              )}
            >
              <item.icon className="h-4 w-4 flex-shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      
      {/* Logout Button */}
      <div className="p-4 border-t border-blue-800/30">
        <Button
          onClick={handleLogout}
          variant="ghost"
          className="w-full justify-start text-blue-100 hover:bg-white/10 hover:text-white"
        >
          <LogOut className="h-4 w-4 mr-3" />
          Logout
        </Button>
      </div>
    </div>
  );
}
