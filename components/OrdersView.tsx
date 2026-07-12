'use client';

import React, { useState } from 'react';
import {
  ShoppingCart,
  Search,
  Calendar,
  Check,
  AlertCircle,
  Package
} from 'lucide-react';
import { EnrichedOrder } from '@/lib/ui-types';

interface OrdersViewProps {
  orders: EnrichedOrder[];
}

export default function OrdersView({ orders }: OrdersViewProps) {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredOrders = orders.filter(order => {
    const term = searchTerm.toLowerCase();
    return (
      order.id.toLowerCase().includes(term) ||
      order.customerName.toLowerCase().includes(term) ||
      order.vehicle.toLowerCase().includes(term) ||
      order.partsSummary.toLowerCase().includes(term)
    );
  });

  return (
    <div className="space-y-6">

      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-4xl font-serif font-black tracking-tight text-brand-text">
            Supplier Parts Orders
          </h1>
          <p className="text-sm text-brand-muted font-bold mt-1">
            Ledger of authorized parts procurement from RockAuto. Every order here was human-approved.
          </p>
        </div>
      </div>

      {/* Filtering Toolbar */}
      <div className="bg-brand-surface rounded-xl border-2 border-brand-border p-5 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-brand-muted">
            <Search className="w-5 h-5" />
          </span>
          <input
            id="order-search-input"
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by order ID, customer name..."
            className="w-full pl-10 pr-4 py-3 border-2 border-brand-border rounded-xl text-base text-brand-text placeholder-brand-muted/70 focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary transition-colors bg-brand-bg"
          />
        </div>
      </div>

      {/* ORDERS LIST */}
      <div className="bg-brand-surface rounded-xl border-2 border-brand-border shadow-sm overflow-hidden">
        <div className="p-6 border-b border-brand-border bg-brand-bg/50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Package className="w-5 h-5 text-brand-primary" />
            <h3 className="text-base font-serif font-black text-brand-text">
              RockAuto Procurement Ledger
            </h3>
          </div>
          <span className="text-xs font-mono font-black bg-brand-bg text-brand-muted px-3 py-1 rounded border border-brand-border">
            {filteredOrders.length} orders
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-brand-bg border-b border-brand-border text-xs font-black text-brand-muted uppercase tracking-wider font-mono">
                <th className="px-6 py-5">Purchase Order ID</th>
                <th className="px-4 py-5">Customer & Vehicle</th>
                <th className="px-4 py-5">Supplier Catalog Line Summary</th>
                <th className="px-4 py-5">Approved</th>
                <th className="px-4 py-5 text-right">PO Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border/60 text-sm">
              {filteredOrders.map((order) => (
                <tr
                  key={order.id}
                  id={`order-row-${order.id}`}
                  className="hover:bg-brand-bg/40 transition-colors"
                >
                  <td className="px-6 py-5.5 font-mono font-black text-brand-text text-sm">
                    {order.id}
                  </td>
                  <td className="px-4 py-5.5">
                    <div>
                      <p className="font-serif font-black text-brand-text text-base">{order.customerName}</p>
                      <p className="text-xs text-brand-muted font-black mt-0.5">{order.vehicle}</p>
                    </div>
                  </td>
                  <td className="px-4 py-5.5 max-w-[280px]">
                    <div className="text-sm font-black text-brand-text leading-normal">
                      {order.partsSummary}
                    </div>
                    <div className="text-xs text-brand-muted mt-1 font-mono font-bold">
                      {order.partsCount} catalog items &bull; Supplier: <strong className="font-black text-brand-text">{order.supplier}</strong>
                    </div>
                  </td>
                  <td className="px-4 py-5.5 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded border border-brand-success/25 bg-brand-success/10 text-brand-success text-xs font-mono font-bold">
                      <Check className="w-3 h-3" />
                      {order.approvedAt ? new Date(order.approvedAt).toLocaleDateString() : 'Yes'}
                    </span>
                  </td>
                  <td className="px-4 py-5.5 text-right font-mono font-black text-brand-text text-base whitespace-nowrap">
                    ${order.totalCost.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredOrders.length === 0 && (
          <div className="p-12 text-center bg-brand-bg/20">
            <ShoppingCart className="w-8 h-8 text-brand-muted mx-auto mb-3" />
            <p className="text-sm text-brand-muted font-medium">No purchase orders found in this queue.</p>
          </div>
        )}
      </div>

      {/* Info Notice */}
      <div className="p-4 bg-brand-surface/60 rounded border border-brand-border/60 flex items-start gap-3">
        <AlertCircle className="w-4 h-4 text-brand-muted shrink-0 mt-0.5" />
        <div className="text-xs text-brand-muted leading-normal">
          <strong className="font-bold text-brand-text">Note:</strong> Orders are recorded here only after a shop advisor authorizes the estimate on a job. No purchase is transmitted to RockAuto automatically.
        </div>
      </div>

    </div>
  );
}
