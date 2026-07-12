'use client';

import React, { useState } from 'react';
import {
  Users,
  Search,
  Phone,
  Mail,
  Car,
  Plus
} from 'lucide-react';
import { CustomerViewModel } from '@/lib/ui-types';
import { motion } from 'motion/react';

interface CustomersViewProps {
  customers: CustomerViewModel[];
  onNewJobForCustomer: (customer: CustomerViewModel) => void;
}

export default function CustomersView({ customers, onNewJobForCustomer }: CustomersViewProps) {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredCustomers = customers.filter(customer => {
    const term = searchTerm.toLowerCase();
    return (
      customer.name.toLowerCase().includes(term) ||
      customer.vehicle.toLowerCase().includes(term) ||
      customer.email.toLowerCase().includes(term) ||
      customer.phone.includes(term)
    );
  });

  return (
    <div className="space-y-6">

      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-4xl font-serif font-black tracking-tight text-brand-text">
            Customer Directory
          </h1>
          <p className="text-sm text-brand-muted font-bold mt-1">
            Maintain shop profiles, historic balances, and service assets.
          </p>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-brand-surface rounded-xl border-2 border-brand-border p-5.5 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-brand-muted">
            <Search className="w-5 h-5" />
          </span>
          <input
            id="customer-search-input"
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by customer name, vehicle, model..."
            className="w-full pl-10 pr-4 py-3 border-2 border-brand-border rounded-xl text-base text-brand-text placeholder-brand-muted/70 focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary transition-colors bg-brand-bg"
          />
        </div>

        <span className="text-sm text-brand-muted font-mono font-black uppercase tracking-wider">
          Matched {filteredCustomers.length} profiles
        </span>
      </div>

      {/* CUSTOMER PROFILES GRID */}
      <div id="customer-profiles-grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCustomers.map((customer) => (
          <motion.div
            key={customer.id}
            id={`customer-card-${customer.id}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-brand-surface rounded-xl border-2 border-brand-border p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-xl font-serif font-black text-brand-text">{customer.name}</h3>
                  <span className="text-xs font-mono font-black bg-brand-bg text-brand-muted px-2 py-0.5 rounded border border-brand-border mt-1.5 inline-block">
                    {customer.id}
                  </span>
                </div>

                {customer.status === 'Active' ? (
                  <span className="text-xs font-mono font-black text-brand-success bg-brand-success/10 px-2.5 py-1 rounded border border-brand-success/20 uppercase tracking-wider">
                    Active
                  </span>
                ) : (
                  <span className="text-xs font-mono font-black text-brand-muted bg-brand-bg px-2.5 py-1 rounded border border-brand-border uppercase tracking-wider">
                    Inactive
                  </span>
                )}
              </div>

              <div className="space-y-1.5 text-sm text-brand-text font-bold">
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-brand-muted" />
                  <span>{customer.phone || 'No phone on file'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-brand-muted" />
                  <span className="truncate max-w-[200px]">{customer.email || 'No email on file'}</span>
                </div>
                {customer.vehicle && (
                  <div className="flex items-center gap-2 pt-2.5 border-t border-brand-border/60 mt-2.5">
                    <Car className="w-4 h-4 text-brand-primary" />
                    <span className="font-black text-brand-text text-base">{customer.vehicle}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-3.5 border-t border-brand-border/60 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-mono font-black text-brand-muted uppercase tracking-wider">Lifetime Billing</p>
                <p className="text-base font-black text-brand-text font-mono">
                  ${customer.totalSpent.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </p>
                <p className="text-[10px] text-brand-muted font-bold">{customer.lifetimeJobs} Service Jobs</p>
              </div>

              <button
                id={`customer-new-job-btn-${customer.id}`}
                onClick={() => onNewJobForCustomer(customer)}
                className="inline-flex items-center gap-1 text-sm text-brand-primary font-mono font-black hover:text-brand-surface hover:bg-brand-primary px-3.5 py-2.5 rounded-xl border-2 border-brand-primary/40 transition-colors cursor-pointer bg-brand-bg/50"
              >
                <Plus className="w-4 h-4" />
                <span>New Job</span>
              </button>
            </div>
          </motion.div>
        ))}

        {filteredCustomers.length === 0 && (
          <div className="col-span-full py-12 text-center bg-brand-surface rounded border border-brand-border p-8">
            <Users className="w-8 h-8 text-brand-muted mx-auto mb-3" />
            <p className="text-sm text-brand-muted font-medium">No customers found matching your search term.</p>
          </div>
        )}
      </div>

    </div>
  );
}
