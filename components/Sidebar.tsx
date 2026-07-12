'use client';

import React from 'react';
import {
  LayoutDashboard,
  PlusCircle,
  Users,
  ShoppingCart,
  Wrench,
  Sparkles,
  ChevronRight,
} from 'lucide-react';

interface SidebarProps {
  currentPage: 'dashboard' | 'new_job' | 'job_detail' | 'customers' | 'orders';
  setCurrentPage: (page: 'dashboard' | 'new_job' | 'job_detail' | 'customers' | 'orders') => void;
  activeJobLabel: string | null;
}

export default function Sidebar({ currentPage, setCurrentPage, activeJobLabel }: SidebarProps) {
  const menuItems = [
    { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard },
    { id: 'new_job', name: 'New Repair Job', icon: PlusCircle },
    { id: 'customers', name: 'Customers', icon: Users },
    { id: 'orders', name: 'Parts Orders', icon: ShoppingCart },
  ] as const;

  return (
    <aside id="sidebar-container" className="w-72 bg-brand-sidebar text-brand-surface flex flex-col justify-between border-r border-brand-primary/20 h-screen sticky top-0 shrink-0">
      <div className="flex flex-col">
        {/* Brand Logo Header */}
        <div
          id="brand-header"
          className="p-6 border-b border-[#3f473c] flex items-center gap-3.5 cursor-pointer hover:bg-[#191d18]/50 transition-colors"
          onClick={() => setCurrentPage('dashboard')}
        >
          <div className="p-2.5 bg-brand-accent rounded text-brand-sidebar shadow-md flex items-center justify-center">
            <Wrench className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-sans font-black tracking-tight text-xl text-brand-surface">A-1 Auto</span>
              <span className="text-[11px] bg-brand-accent/20 text-brand-accent font-mono px-2 py-0.5 rounded font-bold border border-brand-accent/30">AI</span>
            </div>
            <span className="text-xs text-brand-muted/80 font-mono uppercase tracking-wider block -mt-0.5">Shop Ops Platform</span>
          </div>
        </div>

        {/* Navigation Section */}
        <div className="px-4 py-8">
          <p className="text-xs font-black text-brand-muted uppercase tracking-widest px-3 mb-4 font-mono">
            SHOP REGISTERS
          </p>
          <nav className="space-y-1.5">
            {menuItems.map((item) => {
               const Icon = item.icon;
               const isActive = currentPage === item.id || (item.id === 'new_job' && currentPage === 'job_detail');
               let displayName: string = item.name;
               if (item.id === 'dashboard') displayName = 'Operations Desk';
               if (item.id === 'new_job') displayName = 'New Workorder';
               if (item.id === 'orders') displayName = 'Parts Procurement';
               if (item.id === 'customers') displayName = 'Customer Directory';

               return (
                <button
                  key={item.id}
                  id={`nav-link-${item.id}`}
                  onClick={() => setCurrentPage(item.id)}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-lg text-base font-extrabold transition-all group ${
                    isActive
                      ? 'bg-brand-primary text-brand-surface shadow-lg shadow-brand-primary/20 border border-brand-primary-dark/30'
                      : 'text-brand-muted hover:bg-[#2b3028] hover:text-brand-surface'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <Icon className={`w-5 h-5 transition-colors ${isActive ? 'text-brand-accent' : 'text-brand-muted group-hover:text-brand-surface'}`} />
                    <span>{displayName}</span>
                  </div>
                  {isActive && (
                    <div className="w-2 h-2 bg-brand-accent rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Current Active Advisor Sourcing shortcut if a job is loaded */}
        {activeJobLabel && (
          <div className="px-4 py-3 border-t border-[#3f473c] mt-2">
            <div className="p-4 bg-[#191d18]/70 rounded-lg border border-[#3f473c]">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-4 h-4 text-brand-accent animate-pulse" />
                <span className="text-xs font-mono font-black text-brand-accent uppercase tracking-wider">Active Workspace</span>
              </div>
              <p className="text-sm text-brand-surface font-extrabold truncate">{activeJobLabel}</p>
              <button
                id="sidebar-shortcut-btn"
                onClick={() => setCurrentPage('job_detail')}
                className="mt-2.5 text-xs text-brand-accent hover:text-brand-accent/80 font-extrabold flex items-center gap-1 transition-colors"
              >
                <span>View Advisor Workspace</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Shop Info Footer */}
      <div id="sidebar-footer" className="p-5 border-t border-[#3f473c] bg-[#191d18]/40 text-sm">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded bg-brand-primary-dark border border-brand-primary flex items-center justify-center font-serif font-extrabold text-brand-surface text-sm shadow-inner">
            A1
          </div>
          <div>
            <p className="font-serif font-extrabold text-brand-surface truncate">A-1 Auto Care</p>
            <p className="text-brand-muted text-[11px] font-mono uppercase tracking-wider font-bold">Est. 1984 · CA</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
