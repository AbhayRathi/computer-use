'use client';

import React from 'react';
import {
  Wrench,
  Sparkles,
  Coins,
  TrendingUp,
  ArrowRight,
  PlusCircle,
  Users,
  Clock,
  Bot,
  ShoppingCart
} from 'lucide-react';
import { JobViewModel, CustomerViewModel, EnrichedOrder, BudgetPreference } from '@/lib/ui-types';
import { RepairJob } from '@/lib/types';

interface DashboardViewProps {
  jobs: JobViewModel[];
  customers: CustomerViewModel[];
  orders: EnrichedOrder[];
  onSelectJob: (jobId: string) => void;
  onNewJobClick: () => void;
  onViewCustomersClick: () => void;
  onViewOrdersClick: () => void;
}

export default function DashboardView({
  jobs,
  customers,
  orders,
  onSelectJob,
  onNewJobClick,
  onViewCustomersClick,
  onViewOrdersClick
}: DashboardViewProps) {

  const activeJobsCount = jobs.filter(j => j.status !== 'complete').length;

  // Outstanding quote revenue: estimates ready but not yet approved/ordered
  const totalOutstanding = jobs
    .filter(j => j.status === 'quoting')
    .reduce((sum, job) => sum + (job.estimate?.grandTotal ?? 0), 0);

  const getStatusBadge = (status: RepairJob['status']) => {
    switch (status) {
      case 'intake':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs font-black bg-[#ECEFF1] text-[#546E7A] border border-[#CFD8DC] shadow-sm">
            Intake
          </span>
        );
      case 'diagnosing':
      case 'planning':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs font-black bg-[#FAF3E5] text-[#B08A45] border border-[#E8DCC4] shadow-sm">
            <span className="w-2 h-2 rounded-full bg-brand-warning animate-pulse" />
            AI Diagnosis Active
          </span>
        );
      case 'quoting':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs font-black bg-[#FAF5F0] text-[#B08968] border border-[#E9DFD3] shadow-sm">
            Draft Estimate Ready
          </span>
        );
      case 'approved':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs font-black bg-[#F2F5F0] text-[#3F4935] border border-[#D5DDD1] shadow-sm">
            Approved & Sourced
          </span>
        );
      case 'in-progress':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs font-black bg-[#F0F4F8] text-[#566246] border border-[#DCE4EC] shadow-sm">
            In Progress
          </span>
        );
      case 'complete':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs font-black bg-[#F3F2F0] text-[#7A7164] border border-[#E2E1DD] shadow-sm">
            Bay Closed
          </span>
        );
    }
  };

  const getBudgetBadge = (pref: BudgetPreference) => {
    switch (pref) {
      case 'economy':
        return <span className="text-[11px] uppercase font-mono font-black tracking-wider px-2.5 py-1 rounded bg-[#FAF5F0] text-[#B08A45] border border-[#EADCC4] shadow-sm">Economy Tier</span>;
      case 'premium':
        return <span className="text-[11px] uppercase font-mono font-black tracking-wider px-2.5 py-1 rounded bg-[#FFFDF7] text-[#B08968] border border-[#E6DBCF] shadow-sm">Premium OEM</span>;
      case 'best-value':
        return <span className="text-[11px] uppercase font-mono font-black tracking-wider px-2.5 py-1 rounded bg-[#F2F5F0] text-[#566246] border border-[#D5DDD1] shadow-sm">Best Value</span>;
    }
  };

  const getJobTotal = (job: JobViewModel) => (job.estimate?.grandTotal ?? 0).toFixed(2);

  // Get most recent agent trace steps to display as a dashboard "AI Activity Monitor"
  const recentTraces = jobs
    .flatMap(j => (j.agentTrace || []).map(t => ({
      jobName: j.customerName,
      vehicle: `${j.vehicleYear} ${j.vehicleModel}`,
      step: `${t.description}${t.result ? ' — ' + t.result : ''}`,
    })))
    .slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Upper Navigation and Greetings bar */}
      <div id="dashboard-header" className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-4xl font-serif font-black tracking-tight text-brand-text">
            Operations Control Desk
          </h1>
          <p className="text-base text-brand-muted font-sans font-bold mt-1">
            Sourcing agent is online and synced with RockAuto catalogs.
          </p>
        </div>
        <div className="flex gap-3">
          <button
            id="dashboard-new-job-btn"
            onClick={onNewJobClick}
            className="inline-flex items-center gap-3 px-6.5 py-4 rounded-xl bg-brand-primary hover:bg-brand-primary-dark text-brand-surface font-extrabold text-base transition-all shadow-md shadow-brand-primary/15 cursor-pointer border border-brand-primary-dark/30"
          >
            <PlusCircle className="w-5 h-5 text-brand-accent" />
            <span>Draft New Workorder</span>
          </button>
        </div>
      </div>

      {/* Unified Today at A-1 Auto Care summary card */}
      <div id="metrics-summary-card" className="bg-brand-surface rounded border-2 border-brand-border p-6 shadow-md shadow-brand-muted/5">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-brand-border/80 pb-4 mb-5 gap-2">
          <div>
            <h2 className="text-2xl font-serif font-black text-brand-text flex items-center gap-2.5">
              <span className="w-3.5 h-3.5 rounded bg-brand-primary" />
              Today at A-1 Auto Care
            </h2>
            <p className="text-sm text-brand-muted font-sans font-bold mt-0.5">
              Active floor metrics, parts procurement, and customer estimate authorizations.
            </p>
          </div>
          <span className="text-xs bg-brand-bg text-brand-muted font-mono px-3 py-1.5 rounded border border-brand-border font-extrabold">
            Shift: Day Operations
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-brand-bg rounded-lg border border-brand-border shrink-0">
              <Wrench className="w-6 h-6 text-brand-primary" />
            </div>
            <div>
              <p className="text-sm font-mono font-black text-brand-muted uppercase tracking-wider">Active Floor</p>
              <p className="text-4xl font-serif font-black text-brand-text mt-1">{activeJobsCount} Bays</p>
              <p className="text-xs text-brand-success font-extrabold mt-1">Active diagnostics & repair</p>
            </div>
          </div>

          <div className="flex items-start gap-4 md:border-l md:border-brand-border/40 md:pl-6">
            <div className="p-3 bg-brand-bg rounded-lg border border-brand-border shrink-0">
              <TrendingUp className="w-6 h-6 text-brand-warning" />
            </div>
            <div>
              <p className="text-sm font-mono font-black text-brand-muted uppercase tracking-wider">Customers</p>
              <p className="text-4xl font-serif font-black text-brand-text mt-1">{customers.length}</p>
              <p className="text-xs text-brand-success font-extrabold mt-1">On file</p>
            </div>
          </div>

          <div className="flex items-start gap-4 lg:border-l lg:border-brand-border/40 lg:pl-6">
            <div className="p-3 bg-[#FAF8F5] rounded-lg border border-brand-border shrink-0">
              <Coins className="w-6 h-6 text-brand-accent" />
            </div>
            <div>
              <p className="text-sm font-mono font-black text-brand-muted uppercase tracking-wider">Draft Quotes</p>
              <p className="text-4xl font-serif font-black text-brand-text mt-1">
                ${totalOutstanding.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
              <p className="text-xs text-brand-muted font-mono font-extrabold mt-1">Awaiting authorization</p>
            </div>
          </div>

          <div className="flex items-start gap-4 sm:border-l sm:border-brand-border/40 sm:pl-6 lg:border-l lg:pl-6">
            <div className="p-3 bg-brand-bg rounded-lg border border-brand-border shrink-0">
              <Clock className="w-6 h-6 text-brand-primary" />
            </div>
            <div>
              <p className="text-sm font-mono font-black text-brand-muted uppercase tracking-wider">Approved Orders</p>
              <p className="text-4xl font-serif font-black text-brand-text mt-1">{orders.length}</p>
              <p className="text-xs text-brand-success font-extrabold mt-1">Sent to RockAuto</p>
            </div>
          </div>
        </div>
      </div>

      {/* Two column breakdown of active files */}
      <div id="main-dashboard-grid" className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        <div className="lg:col-span-2 space-y-6">
          <div className="bg-brand-surface rounded border-2 border-brand-border shadow-md shadow-brand-muted/5 overflow-hidden">
            <div className="p-6 border-b border-brand-border/80 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-serif font-black text-brand-text">
                  Active Repair Workorders
                </h3>
                <p className="text-xs text-brand-muted font-bold mt-0.5">
                  Select a vehicle to view diagnostic recommendations and catalog options.
                </p>
              </div>
              <span className="text-sm font-mono font-black bg-brand-bg text-brand-muted px-4 py-2 rounded border border-brand-border shadow-sm">
                {jobs.length} in queue
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-brand-bg border-b border-brand-border/80 text-sm font-black text-brand-muted uppercase tracking-wider font-mono">
                    <th className="px-6 py-5">Customer & Vehicle</th>
                    <th className="px-4 py-5">Intake symptoms</th>
                    <th className="px-4 py-5">Budget Preference</th>
                    <th className="px-4 py-5">Advisor routing</th>
                    <th className="px-4 py-5 text-right">Estimate Total</th>
                    <th className="px-6 py-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border/60 text-sm">
                  {jobs.map((job) => (
                    <tr
                      key={job.id}
                      id={`job-row-${job.id}`}
                      className="hover:bg-brand-bg/50 transition-colors cursor-pointer group"
                      onClick={() => onSelectJob(job.id)}
                    >
                      <td className="px-6 py-5.5">
                        <div>
                          <p className="text-lg font-black text-brand-text group-hover:text-brand-primary transition-colors">
                            {job.customerName}
                          </p>
                          <p className="text-sm text-brand-muted font-black font-mono mt-1">
                            {job.vehicleYear} {job.vehicleMake} {job.vehicleModel} {job.vehicleTrim}
                          </p>
                        </div>
                      </td>
                      <td className="px-4 py-5.5 max-w-[180px] truncate">
                        <p className="text-brand-muted font-extrabold text-base truncate">
                          {job.complaint}
                        </p>
                      </td>
                      <td className="px-4 py-5.5 whitespace-nowrap">
                        {getBudgetBadge(job.budgetPreference)}
                      </td>
                      <td className="px-4 py-5.5 whitespace-nowrap">
                        {getStatusBadge(job.status)}
                      </td>
                      <td className="px-4 py-5.5 text-right font-black text-brand-primary font-mono text-lg">
                        ${getJobTotal(job)}
                      </td>
                      <td className="px-6 py-5.5 text-right">
                        <button
                          id={`open-workspace-btn-${job.id}`}
                          className="inline-flex items-center gap-2 text-sm text-brand-surface bg-brand-primary hover:bg-brand-primary-dark font-black px-4.5 py-3 rounded-xl shadow-md hover:shadow-lg transition-all border border-brand-primary-dark/30 cursor-pointer"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectJob(job.id);
                          }}
                        >
                          <span>Open Job</span>
                          <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform text-brand-accent" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {jobs.length === 0 && (
              <div className="p-10 text-center bg-brand-bg/50">
                <p className="text-base text-brand-muted font-bold">No active repair workorders in the queue.</p>
                <button
                  onClick={onNewJobClick}
                  className="mt-4 inline-flex items-center gap-2 text-sm text-brand-primary font-black hover:underline"
                >
                  Create one now
                </button>
              </div>
            )}
          </div>

          <div className="bg-[#FAF8F5] rounded border-2 border-brand-border p-6 flex gap-4 shadow-sm">
            <div className="p-3 bg-brand-surface rounded text-brand-accent border border-brand-border/60 flex items-center justify-center self-start shrink-0 shadow-sm">
              <Sparkles className="w-6 h-6 text-brand-accent" />
            </div>
            <div>
              <h4 className="text-base font-serif font-black text-brand-text flex items-center gap-2">
                <span>Operation Demonstration Guide</span>
              </h4>
              <p className="text-sm text-brand-muted mt-1 leading-relaxed font-sans font-bold">
                Draft a new workorder to watch the AI pipeline run: diagnosis, RockAuto sourcing, and tiered recommendations.
              </p>
            </div>
          </div>
        </div>

        {/* Right 1-col: Real-time Computer Agent Logs & Quick Links */}
        <div className="space-y-6">

          <div className="bg-brand-surface rounded border-2 border-brand-border p-6 flex flex-col justify-between text-brand-text h-[390px] shadow-md shadow-brand-muted/5">
            <div>
              <div className="flex items-center justify-between pb-3.5 border-b border-brand-border/80">
                <div className="flex items-center gap-2.5">
                  <Bot className="w-5 h-5 text-brand-primary" />
                  <div>
                    <h3 className="text-base font-serif font-black text-brand-text">
                      AI Sourcing Activity
                    </h3>
                  </div>
                </div>
                <span className="w-3 h-3 rounded-full bg-brand-success animate-pulse" />
              </div>

              <div className="space-y-2 mt-4 max-h-[220px] overflow-y-auto pr-1 font-mono text-[11px] leading-relaxed">
                {recentTraces.length > 0 ? (
                  recentTraces.map((trace, idx) => (
                    <div key={idx} className="p-2.5 bg-brand-bg rounded-lg border border-brand-border hover:border-brand-accent/40 transition-colors">
                      <div className="flex items-center justify-between text-[9px] text-brand-muted mb-1 font-bold">
                        <span className="font-black text-brand-accent truncate max-w-[140px]">{trace.jobName} ({trace.vehicle})</span>
                      </div>
                      <p className="text-brand-text/90 font-mono text-[10px] font-bold">{trace.step}</p>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-10 text-brand-muted">
                    <p className="text-sm">No agent scans performed.</p>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-2.5 border-t border-brand-border/60 flex items-center justify-between text-xs text-brand-muted">
              <span className="font-mono text-[10px] font-black">Status: Connected</span>
            </div>
          </div>

          <div className="bg-brand-surface rounded border-2 border-brand-border p-6 shadow-md shadow-brand-muted/5 space-y-4">
            <h3 className="text-base font-serif font-black text-brand-text pb-2.5 border-b border-brand-border/80">
              Operations Directory
            </h3>
            <div className="grid grid-cols-2 gap-3.5">
              <button
                id="shortcut-view-customers"
                onClick={onViewCustomersClick}
                className="p-4 bg-brand-bg hover:bg-brand-border/20 border-2 border-brand-border rounded-xl text-left transition-colors cursor-pointer group"
              >
                <Users className="w-5 h-5 text-brand-muted group-hover:text-brand-primary transition-colors mb-2" />
                <p className="text-sm font-black text-brand-text">Customers</p>
                <p className="text-xs text-brand-muted mt-0.5 font-mono font-black">{customers.length} on file</p>
              </button>

              <button
                id="shortcut-view-orders"
                onClick={onViewOrdersClick}
                className="p-4 bg-brand-bg hover:bg-brand-border/20 border-2 border-brand-border rounded-xl text-left transition-colors cursor-pointer group"
              >
                <ShoppingCart className="w-5 h-5 text-brand-muted group-hover:text-brand-primary transition-colors mb-2" />
                <p className="text-sm font-black text-brand-text">Procurements</p>
                <p className="text-xs text-brand-muted mt-0.5 font-mono font-black">{orders.length} Placed</p>
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
