'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  ArrowLeft,
  Car,
  User,
  CheckCircle,
  Clock,
  Wrench,
  ShoppingCart,
  Search,
  Terminal,
  AlertCircle,
  Check,
  ShieldCheck,
  RotateCcw,
  FileDown,
  UserCog,
  PackageCheck,
} from 'lucide-react';
import { JobViewModel, BudgetPreference } from '@/lib/ui-types';
import { PartOption, Recommendation, Estimate, RepairJob } from '@/lib/types';
import { LABOR_RATE, SHOP_FEES, TAX_RATE } from '@/lib/prompts';
import { motion, AnimatePresence } from 'motion/react';
import VehicleHealthSummary from './VehicleHealthSummary';

interface JobDetailViewProps {
  job: JobViewModel;
  onBack: () => void;
  onJobUpdated: (job: RepairJob) => void;
  onOrderCreated: () => void;
}

type Stage = 'plan' | 'search' | 'recommend' | 'done' | 'error';

const TIER_OPTIONS: BudgetPreference[] = ['economy', 'best-value', 'premium'];

const STAGE_LABEL: Record<'plan' | 'search' | 'recommend', string> = {
  plan: 'Running diagnostic assessment via Nemotron...',
  search: 'Sourcing parts from RockAuto...',
  recommend: 'Generating tier recommendation...',
};

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function recomputeEstimate(
  parts: PartOption[],
  laborHours: number,
  recommendations: Recommendation[]
): Estimate {
  const partsTotal = round2(parts.reduce((sum, p) => sum + p.price, 0));
  const laborTotal = round2(laborHours * LABOR_RATE);
  const subtotal = partsTotal + laborTotal + SHOP_FEES;
  const tax = round2(subtotal * TAX_RATE);
  const grandTotal = round2(subtotal + tax);
  return {
    parts,
    partsTotal,
    laborRate: LABOR_RATE,
    laborHours,
    laborTotal,
    shopFees: SHOP_FEES,
    tax,
    grandTotal,
    recommendations,
  };
}

async function postJSON(url: string, body: unknown) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `Request to ${url} failed`);
  return data;
}

async function patchJSON(url: string, body: unknown) {
  const res = await fetch(url, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `Request to ${url} failed`);
  return data;
}

function initialStageFor(job: JobViewModel): 'plan' | 'search' | 'recommend' | 'done' {
  if (!job.repairPlan) return 'plan';
  if (!job.repairPlan.parts.length) return 'search';
  if (!job.estimate) return 'recommend';
  return 'done';
}

export default function JobDetailView({ job, onBack, onJobUpdated, onOrderCreated }: JobDetailViewProps) {
  const [stage, setStage] = useState<Stage>(() => initialStageFor(job));
  const [failedStage, setFailedStage] = useState<'plan' | 'search' | 'recommend'>('plan');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);
  const [selectedPartIds, setSelectedPartIds] = useState<string[]>(
    job.estimate?.parts.map((p) => p.id) ?? []
  );
  const [authorizing, setAuthorizing] = useState(false);
  const [switchingTier, setSwitchingTier] = useState(false);
  const [exportingCsv, setExportingCsv] = useState(false);
  const [updatingCustomerRecord, setUpdatingCustomerRecord] = useState(false);
  const [preparingOrder, setPreparingOrder] = useState(false);
  // Guards against React Strict Mode's dev-time double-invoked effects (and any
  // other re-render) firing the pipeline twice for the same job.
  const pipelineStartedForJobId = useRef<string | null>(null);

  const showToast = (msg: string) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(null), 4000);
  };

  useEffect(() => {
    setSelectedPartIds(job.estimate?.parts.map((p) => p.id) ?? []);
  }, [job.estimate]);

  const runPipeline = async (from: 'plan' | 'search' | 'recommend') => {
    setErrorMessage(null);
    try {
      if (from === 'plan') {
        setStage('plan');
        setFailedStage('plan');
        const r1 = await postJSON('/api/plan-repair', { jobId: job.id });
        onJobUpdated(r1.job);
      }

      if (from === 'plan' || from === 'search') {
        setStage('search');
        setFailedStage('search');
        const r2 = await postJSON('/api/run-holo-search', { jobId: job.id });
        if (r2.available === false) {
          setErrorMessage(r2.message);
          setStage('error');
          return;
        }
        onJobUpdated(r2.job);
      }

      setStage('recommend');
      setFailedStage('recommend');
      const r3 = await postJSON('/api/recommend', {
        jobId: job.id,
        preference: job.budgetPreference,
      });
      onJobUpdated(r3.job);
      setStage('done');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Pipeline step failed');
      setStage('error');
    }
  };

  useEffect(() => {
    const initial = initialStageFor(job);
    if (initial === 'done') {
      setStage('done');
      return;
    }
    if (pipelineStartedForJobId.current === job.id) return;
    pipelineStartedForJobId.current = job.id;
    runPipeline(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job.id]);

  const handleBudgetChange = async (pref: BudgetPreference) => {
    setSwitchingTier(true);
    try {
      const r = await postJSON('/api/recommend', { jobId: job.id, preference: pref });
      onJobUpdated(r.job);
      showToast(`AI aligned parts selection to: ${pref.toUpperCase()}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update recommendation');
    } finally {
      setSwitchingTier(false);
    }
  };

  const handleTogglePart = async (partId: string) => {
    if (!job.estimate || !job.repairPlan) return;
    const newSelected = selectedPartIds.includes(partId)
      ? selectedPartIds.filter((id) => id !== partId)
      : [...selectedPartIds, partId];
    setSelectedPartIds(newSelected);

    const parts = job.repairPlan.parts.filter((p) => newSelected.includes(p.id));
    const recommendations = job.estimate.recommendations.filter((r) =>
      newSelected.includes(r.partId)
    );
    const estimate = recomputeEstimate(parts, job.estimate.laborHours, recommendations);

    try {
      const updated = await patchJSON(`/api/jobs/${job.id}`, { estimate });
      onJobUpdated(updated);
    } catch {
      showToast('Failed to save part selection.');
    }
  };

  const handleLaborHoursChange = async (hours: number) => {
    if (!job.estimate) return;
    const estimate = recomputeEstimate(job.estimate.parts, hours, job.estimate.recommendations);
    try {
      const updated = await patchJSON(`/api/jobs/${job.id}`, { estimate });
      onJobUpdated(updated);
    } catch {
      showToast('Failed to save labor hours.');
    }
  };

  const handleAuthorize = async () => {
    if (selectedPartIds.length === 0) {
      alert('Please select at least one part to authorize and order.');
      return;
    }
    setAuthorizing(true);
    try {
      const data = await postJSON('/api/orders', { jobId: job.id, selectedPartIds });
      onJobUpdated(data.job);
      onOrderCreated();
      showToast('Estimate authorized. RockAuto purchase order recorded.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to authorize order');
    } finally {
      setAuthorizing(false);
    }
  };

  const handleExportToShopSystem = () => {
    setExportingCsv(true);
    try {
      const lines: string[] = [];
      lines.push(`Job ID,${job.id}`);
      lines.push(`Customer,"${job.customerName.replace(/"/g, '""')}"`);
      lines.push(`Phone,${job.customerPhone}`);
      lines.push(`Vehicle,"${`${job.vehicleYear} ${job.vehicleMake} ${job.vehicleModel} ${job.vehicleTrim}`.trim()}"`);
      lines.push(`Mileage,${job.mileage}`);
      lines.push(`Complaint,"${job.complaint.replace(/"/g, '""')}"`);
      lines.push('');
      lines.push('Part,Brand,Part Number,Tier,Price');
      (estimate?.parts ?? []).forEach((p) => {
        lines.push(`"${p.name.replace(/"/g, '""')}",${p.brand},${p.partNumber},${p.tier},${p.price.toFixed(2)}`);
      });
      lines.push('');
      lines.push(`Labor (${estimate?.laborHours ?? 0} hrs @ $${estimate?.laborRate ?? 0}/hr),,,,${(estimate?.laborTotal ?? 0).toFixed(2)}`);
      lines.push(`Tax,,,,${(estimate?.tax ?? 0).toFixed(2)}`);
      lines.push(`Total,,,,${(estimate?.grandTotal ?? 0).toFixed(2)}`);

      const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `shop-export-${job.id}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('Exported workorder to Shop System (CSV downloaded).');
    } finally {
      setExportingCsv(false);
    }
  };

  const handleUpdateCustomerRecord = async () => {
    setUpdatingCustomerRecord(true);
    try {
      const data = await postJSON(`/api/jobs/${job.id}/customer-record`, {});
      onJobUpdated(data.job);
      showToast('Customer record updated with this visit.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update customer record');
    } finally {
      setUpdatingCustomerRecord(false);
    }
  };

  const handlePreparePartsOrder = async () => {
    setPreparingOrder(true);
    try {
      await postJSON(`/api/jobs/${job.id}/prepare-order`, { selectedPartIds });
      showToast('Parts order prepared and staged for review.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to prepare parts order');
    } finally {
      setPreparingOrder(false);
    }
  };

  const isPipelineRunning = stage === 'plan' || stage === 'search' || stage === 'recommend';
  const estimate = job.estimate;

  return (
    <div className="space-y-6">

      {/* SUCCESS TOAST MESSAGE */}
      <AnimatePresence>
        {successToast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-5 right-5 bg-brand-surface border border-brand-accent text-brand-text px-4 py-3 rounded shadow-2xl flex items-center gap-3 z-50 text-sm font-sans"
          >
            <div className="p-1 bg-brand-primary rounded-full">
              <Check className="w-4 h-4 text-brand-surface" />
            </div>
            <div>
              <p className="font-serif font-bold">System Broadcast</p>
              <p className="text-xs text-brand-muted">{successToast}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header bar and Return back */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="flex items-center gap-4">
          <button
            id="detail-back-btn"
            onClick={onBack}
            className="p-3.5 rounded-xl border-2 border-brand-border bg-brand-surface text-brand-muted hover:text-brand-text hover:bg-brand-bg transition-colors cursor-pointer shadow-sm"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-serif font-black text-brand-text tracking-tight">
                Advisor Workorder Folder
              </h1>
              <span className="text-sm bg-brand-bg font-mono text-brand-muted px-3 py-1 rounded border border-brand-border font-black shadow-sm">
                {job.id}
              </span>
            </div>
            <p className="text-sm text-brand-muted font-bold mt-1">
              Diagnostic results, direct sourcing, and client authorization desk.
            </p>
          </div>
        </div>

        {/* Budget Switcher Tabs */}
        {stage === 'done' && (
          <div className="bg-brand-bg p-1.5 rounded-xl border-2 border-brand-border flex self-start shadow-sm">
            {TIER_OPTIONS.map((pref) => (
              <button
                key={pref}
                id={`budget-switch-${pref}`}
                onClick={() => handleBudgetChange(pref)}
                disabled={switchingTier}
                className={`px-4.5 py-2.5 rounded-lg text-sm font-black transition-all capitalize cursor-pointer disabled:opacity-60 ${
                  job.budgetPreference === pref
                    ? 'bg-brand-primary text-brand-surface shadow-md border border-brand-primary-dark/30'
                    : 'text-brand-muted hover:text-brand-text hover:bg-brand-border/10'
                }`}
              >
                {pref.replace('-', ' ')}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* CUSTOMER & VEHICLE BRIEF CARD */}
      <div className="bg-brand-surface rounded-xl border-2 border-brand-border p-7.5 shadow-md shadow-brand-muted/5 grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="space-y-2">
          <p className="text-xs font-mono font-black text-brand-muted uppercase tracking-widest">CUSTOMER</p>
          <p className="text-3xl font-black text-brand-text flex items-center gap-2.5">
            <User className="w-6 h-6 text-brand-primary" />
            <span>{job.customerName}</span>
          </p>
          <p className="text-base text-brand-muted font-bold">{job.customerPhone}</p>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-mono font-black text-brand-muted uppercase tracking-widest">VEHICLE SPECS</p>
          <p className="text-3xl font-black text-brand-text flex items-center gap-2.5">
            <Car className="w-6 h-6 text-brand-primary" />
            <span>{job.vehicleYear} {job.vehicleModel}</span>
          </p>
          <p className="text-base text-brand-muted font-bold">{job.mileage.toLocaleString()} miles &bull; {job.vehicleTrim}</p>
        </div>

        <div className="space-y-1.5 md:col-span-2">
          <p className="text-xs font-mono font-extrabold text-brand-muted uppercase tracking-widest">SERVICE INTAKE SYMPTOMS</p>
          <p className="text-sm font-bold text-brand-text bg-brand-bg p-3.5 rounded border border-brand-border">
            &ldquo;{job.complaint}&rdquo;
          </p>
        </div>
      </div>

      {/* PIPELINE IN PROGRESS */}
      {isPipelineRunning && (
        <div className="bg-brand-sidebar rounded border border-brand-primary/20 shadow-xl p-8 text-center text-brand-surface max-w-2xl mx-auto space-y-6">
          <div className="flex justify-center">
            <div className="w-16 h-16 rounded-full border-2 border-brand-accent border-t-transparent animate-spin flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-brand-accent animate-pulse" />
            </div>
          </div>
          <div className="space-y-2">
            <h3 className="text-lg font-serif font-extrabold text-brand-surface">AI Advisor Pipeline Active</h3>
            <p className="text-xs text-brand-muted max-w-md mx-auto">
              Diagnosing the complaint, sourcing catalog options, and computing a tiered estimate.
            </p>
          </div>

          <div className="text-left bg-[#191d18] border border-[#2d332b] rounded p-4 font-mono text-[11px] space-y-2 select-none">
            {(['plan', 'search', 'recommend'] as const).map((s) => {
              const order = { plan: 0, search: 1, recommend: 2 };
              const isCurrent = s === stage;
              const isDone = order[s] < order[stage as 'plan' | 'search' | 'recommend'];
              return (
                <div key={s} className="flex items-start gap-2">
                  {isDone && <CheckCircle className="w-3.5 h-3.5 text-brand-success shrink-0 mt-0.5" />}
                  {isCurrent && <span className="w-3.5 h-3.5 border-2 border-brand-accent border-t-transparent animate-spin shrink-0 mt-0.5" />}
                  {!isDone && !isCurrent && <div className="w-3.5 h-3.5 rounded-full border border-brand-muted shrink-0 mt-0.5" />}
                  <span className={isCurrent ? 'text-brand-accent font-bold' : 'text-brand-surface'}>{STAGE_LABEL[s]}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* PIPELINE ERROR */}
      {stage === 'error' && (
        <div className="bg-brand-surface rounded border-2 border-brand-danger/40 shadow-md p-8 text-center max-w-2xl mx-auto space-y-4">
          <AlertCircle className="w-10 h-10 text-brand-danger mx-auto" />
          <p className="text-base font-bold text-brand-text">{errorMessage}</p>
          <button
            onClick={() => runPipeline(failedStage)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-brand-primary hover:bg-brand-primary-dark text-brand-surface font-bold text-sm rounded transition-all cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* MAIN WORKSPACE (pipeline complete) */}
      {stage === 'done' && job.repairPlan && estimate && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Left Column: AI-Generated Repair Plan & Parts comparison */}
          <div className="lg:col-span-2 space-y-6">

            <div className="bg-brand-surface rounded-xl border-2 border-brand-border shadow-md shadow-brand-muted/5 overflow-hidden">
              <div className="p-6.5 border-b border-brand-border bg-brand-bg/40 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-brand-bg rounded-lg text-brand-primary border border-brand-border/80 shadow-inner">
                    <Wrench className="w-5.5 h-5.5" />
                  </div>
                  <h2 className="text-xl font-serif font-black text-brand-text">
                    Diagnostic Logic & Workorder Procedure
                  </h2>
                </div>
                <div className="flex items-center gap-2 text-sm text-brand-muted font-mono font-black">
                  <Clock className="w-4.5 h-4.5" />
                  <span>Urgency: {job.repairPlan.urgency}</span>
                </div>
              </div>

              <div className="p-6.5 space-y-6">
                <div className="space-y-2.5">
                  <h4 className="text-xs font-mono font-black text-brand-muted uppercase tracking-wider">DIAGNOSTIC LOGIC ASSESSMENT</h4>
                  <p className="text-base leading-relaxed text-brand-text bg-[#FAF8F5] border-2 border-brand-border p-5 rounded-xl font-bold">
                    {job.repairPlan.diagnosis}
                  </p>
                </div>

                <div className="space-y-3">
                  <h4 className="text-xs font-mono font-black text-brand-muted uppercase tracking-wider">RECOMMENDED ACTIONS</h4>
                  <ul className="space-y-4 text-base text-brand-text/90 font-bold">
                    {job.repairPlan.recommendedActions.map((action, index) => (
                      <li key={index} className="flex gap-3.5">
                        <span className="w-8 h-8 rounded-lg bg-brand-bg text-brand-text border-2 border-brand-border font-mono text-sm font-black flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                          {index + 1}
                        </span>
                        <span className="leading-relaxed">{action}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* PARTS COMPARISON TABLE */}
            <div className="bg-brand-surface rounded-xl border-2 border-brand-border shadow-md shadow-brand-muted/5 overflow-hidden">
              <div className="p-6.5 border-b border-brand-border bg-brand-bg/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-brand-bg rounded-lg text-brand-primary border border-brand-border/80 shadow-inner">
                    <Search className="w-5.5 h-5.5" />
                  </div>
                  <div>
                    <h2 className="text-xl font-serif font-black text-brand-text">
                      RockAuto Sourcing Matrix
                    </h2>
                    <p className="text-sm text-brand-muted font-bold mt-1">
                      Select catalog options below to update the live quote instantly.
                    </p>
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-brand-bg border-b border-brand-border text-sm font-black text-brand-muted uppercase tracking-wider font-mono">
                      <th className="px-6 py-5 text-center w-12">Procure</th>
                      <th className="px-4 py-5">Brand & Part #</th>
                      <th className="px-4 py-5">Part Description</th>
                      <th className="px-4 py-5">Quality Tier</th>
                      <th className="px-4 py-5 text-right">Price</th>
                      <th className="px-4 py-5">ETA to Shop</th>
                      <th className="px-6 py-5">Assurance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brand-border/60 text-sm">
                    {job.repairPlan.parts.map((part) => {
                      const isPartSelected = selectedPartIds.includes(part.id);
                      return (
                        <tr
                          key={part.id}
                          id={`part-row-${part.id}`}
                          className={`hover:bg-brand-bg/25 transition-colors ${isPartSelected ? 'bg-brand-bg/40' : ''}`}
                        >
                          <td className="px-6 py-5.5 text-center">
                            <input
                              id={`checkbox-part-${part.id}`}
                              type="checkbox"
                              checked={isPartSelected}
                              onChange={() => handleTogglePart(part.id)}
                              className="w-5 h-5 text-brand-primary rounded border-brand-border focus:ring-brand-primary focus:ring-offset-1 cursor-pointer bg-brand-bg"
                            />
                          </td>
                          <td className="px-4 py-5.5">
                            <div>
                              <p className="font-black text-brand-text text-lg">{part.brand}</p>
                              <p className="text-xs text-brand-muted font-mono font-black mt-1">{part.partNumber}</p>
                            </div>
                          </td>
                          <td className="px-4 py-5.5 max-w-[200px] font-black text-brand-text text-sm leading-snug">
                            {part.name}
                          </td>
                          <td className="px-4 py-5.5 whitespace-nowrap">
                            {part.tier === 'premium' && (
                              <span className="text-xs font-mono font-black uppercase tracking-wider bg-[#FDFBF7] text-[#B08968] border border-[#EBE1D5] px-3 py-1 rounded-lg">
                                Premium OEM
                              </span>
                            )}
                            {part.tier === 'best-value' && (
                              <span className="text-xs font-mono font-black uppercase tracking-wider bg-[#ECEFF1]/50 text-brand-muted border border-brand-border px-3 py-1 rounded-lg">
                                Best-Value
                              </span>
                            )}
                            {part.tier === 'economy' && (
                              <span className="text-xs font-mono font-black uppercase tracking-wider bg-[#FAF5F0] text-[#B08A45] border border-[#EADCC4] px-3 py-1 rounded-lg">
                                Economy
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-5.5 text-right font-mono font-black text-brand-primary text-lg">
                            ${part.price.toFixed(2)}
                          </td>
                          <td className="px-4 py-5.5 text-base font-black text-brand-text whitespace-nowrap font-mono">
                            {part.estimatedDelivery ?? '—'}
                          </td>
                          <td className="px-6 py-5.5 whitespace-nowrap text-xs">
                            <span className="inline-flex items-center gap-1.5 font-black text-brand-success bg-brand-success/10 px-3 py-1.5 rounded-lg border border-brand-success/30">
                              <ShieldCheck className="w-4 h-4" />
                              {part.inStock ? 'In Stock' : 'Backordered'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

          </div>

          {/* Right Column: AI recommendation, estimate summary, order review, traces */}
          <div className="space-y-6">

            <VehicleHealthSummary job={job} />

            {/* AI RECOMMENDATION CARD */}
            <div className="bg-[#FAF8F5] text-brand-text rounded-xl border-2 border-brand-accent p-6.5 shadow-md shadow-brand-muted/5 space-y-4 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-brand-accent/5 rounded-full blur-2xl pointer-events-none" />

              <div className="flex items-center gap-2">
                <Sparkles className="w-5.5 h-5.5 text-brand-accent" />
                <span className="text-sm font-mono font-black text-brand-accent uppercase tracking-wider">
                  ADVISOR RECOMMENDATION
                </span>
              </div>

              <div className="space-y-2.5">
                {estimate.recommendations.map((rec) => {
                  const part = estimate.parts.find((p) => p.id === rec.partId);
                  return (
                    <p key={rec.partId} className="text-base leading-relaxed text-brand-text font-bold font-sans">
                      {part ? `${part.brand} ${part.name}: ` : ''}{rec.reason}
                    </p>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-brand-border/80 flex items-center justify-between text-sm text-brand-muted font-bold">
                <span>Aligned Budget: <strong className="text-brand-primary font-black uppercase tracking-wide">{job.budgetPreference.replace('-', ' ')}</strong></span>
              </div>
            </div>

            {/* ESTIMATE BREAKDOWN CARD */}
            <div className="bg-brand-surface rounded-xl border-2 border-brand-border p-6.5 shadow-md shadow-brand-muted/5 space-y-6">
              <div className="flex items-center justify-between border-b border-brand-border pb-4">
                <h3 className="text-lg font-serif font-black text-brand-text">
                  Repair Quote Estimate
                </h3>
              </div>

              <div className="space-y-4 text-sm">
                <div>
                  <p className="font-mono font-extrabold text-xs text-brand-muted uppercase tracking-wider mb-2">PARTS SUMMARY</p>
                  {estimate.parts.length > 0 ? (
                    <div className="space-y-2">
                      {estimate.parts.map((part) => (
                        <div key={part.id} className="flex justify-between items-start text-brand-text font-semibold">
                          <span className="truncate pr-4 leading-relaxed max-w-[210px]">{part.brand} - {part.name}</span>
                          <span className="font-mono shrink-0">${part.price.toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-brand-muted italic">No parts selected for quotation.</p>
                  )}
                </div>

                <div className="pt-3 border-t border-brand-border">
                  <div className="flex justify-between items-center">
                    <p className="font-mono font-extrabold text-xs text-brand-muted uppercase tracking-wider">LABOR</p>
                    <div className="flex items-center gap-1.5 text-xs font-mono">
                      <input
                        id="input-labor-hours"
                        type="number"
                        step="0.5"
                        min="0"
                        defaultValue={estimate.laborHours}
                        onBlur={(e) => {
                          const hours = parseFloat(e.target.value);
                          if (!isNaN(hours) && hours >= 0 && hours !== estimate.laborHours) {
                            handleLaborHoursChange(hours);
                          }
                        }}
                        className="w-16 px-2 py-1 border border-brand-border rounded bg-brand-bg text-brand-text font-bold text-right"
                      />
                      <span className="text-brand-muted font-bold">hrs @ ${estimate.laborRate}/hr</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-brand-border space-y-2 font-semibold text-brand-muted text-sm">
                  <div className="flex justify-between">
                    <span>Parts Subtotal</span>
                    <span className="font-mono text-brand-text font-bold">${estimate.partsTotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Labor Subtotal</span>
                    <span className="font-mono text-brand-text font-bold">${estimate.laborTotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-xs font-mono">
                    <span>Shop Fees</span>
                    <span>${estimate.shopFees.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-xs font-mono">
                    <span>Sales Tax</span>
                    <span>${estimate.tax.toFixed(2)}</span>
                  </div>

                  <div className="flex justify-between items-center text-lg font-black text-brand-text pt-4 border-t-2 border-brand-border">
                    <span className="font-serif text-lg">Total Repair Estimate</span>
                    <span className="font-mono text-3xl text-brand-primary font-black">${estimate.grandTotal.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* ORDER REVIEW & OPERATIONS PANEL */}
            <div className="bg-brand-surface rounded-xl border-2 border-brand-border p-6.5 shadow-md shadow-brand-muted/5 space-y-4">
              <h3 className="text-lg font-serif font-black text-brand-text border-b border-brand-border pb-3.5">
                Workorder Approvals & Dispatch
              </h3>

              <div className="space-y-3.5">
                {job.status !== 'approved' && job.status !== 'in-progress' && job.status !== 'complete' ? (
                  <button
                    id="approve-order-btn"
                    onClick={handleAuthorize}
                    disabled={authorizing}
                    className="w-full py-5.5 bg-brand-primary hover:bg-brand-primary-dark disabled:opacity-60 text-brand-surface font-black text-lg rounded-xl shadow-lg shadow-brand-primary/20 flex items-center justify-center gap-2.5 transition-all cursor-pointer border border-brand-primary-dark/30"
                  >
                    <ShoppingCart className="w-6 h-6 text-brand-accent" />
                    <span>{authorizing ? 'Authorizing...' : 'Authorize Estimate & Issue PO'}</span>
                  </button>
                ) : (
                  <div className="p-5 bg-[#F2F5F0] border-2 border-[#D5DDD1] text-[#3F4935] text-base font-black rounded-xl flex items-center gap-2.5 justify-center shadow-inner">
                    <Check className="w-6 h-6 text-[#3F4935]" />
                    <span>Estimate Authorized & Parts Ordered</span>
                  </div>
                )}
              </div>

              <div className="text-xs text-brand-muted font-bold text-center font-mono">
                Human authorization is required before any order is recorded. No purchase is transmitted automatically.
              </div>
            </div>

            {/* AGENT TRACE PANEL */}
            <div className="bg-brand-sidebar text-brand-surface rounded border-2 border-[#3f473c] shadow-lg p-6 space-y-4">
              <div className="flex items-center justify-between pb-2.5 border-b border-[#3f473c]">
                <div className="flex items-center gap-2">
                  <Terminal className="w-5 h-5 text-brand-accent" />
                  <span className="text-sm font-mono font-extrabold text-brand-surface uppercase tracking-wider">
                    Agent Computer-Use Trace
                  </span>
                </div>
              </div>

              <div className="space-y-3 font-mono text-xs leading-relaxed max-h-[210px] overflow-y-auto text-brand-muted pr-1 select-none">
                {job.agentTrace && job.agentTrace.length > 0 ? (
                  job.agentTrace.map((step, index) => (
                    <div key={step.id} className="flex gap-2.5 p-2.5 bg-[#191d18] rounded border border-[#3f473c] hover:border-brand-accent/30 transition-colors">
                      <span className="text-brand-accent font-extrabold shrink-0 font-mono">{index + 1}.</span>
                      <span className="text-brand-surface/90 leading-normal font-mono font-bold">
                        {step.description}{step.result ? ` — ${step.result}` : ''}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-brand-muted italic">No active telemetry logged for this operation.</p>
                )}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* NEXT ACTIONS - demonstrates the computer-use workflow extending beyond browser automation */}
      {stage === 'done' && job.repairPlan && estimate && (
        <div className="bg-brand-surface rounded-xl border-2 border-brand-border shadow-md shadow-brand-muted/5 p-6.5 space-y-4">
          <h3 className="text-lg font-serif font-black text-brand-text">Next Actions</h3>
          <div className="flex flex-wrap gap-3">
            <button
              id="export-shop-system-btn"
              onClick={handleExportToShopSystem}
              disabled={exportingCsv}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-brand-bg hover:bg-brand-border/20 disabled:opacity-60 text-brand-text font-bold text-sm rounded-lg border-2 border-brand-border transition-all cursor-pointer"
            >
              <FileDown className="w-4 h-4 text-brand-primary" />
              <span>{exportingCsv ? 'Exporting...' : 'Export to Shop System'}</span>
            </button>

            <button
              id="update-customer-record-btn"
              onClick={handleUpdateCustomerRecord}
              disabled={updatingCustomerRecord}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-brand-bg hover:bg-brand-border/20 disabled:opacity-60 text-brand-text font-bold text-sm rounded-lg border-2 border-brand-border transition-all cursor-pointer"
            >
              <UserCog className="w-4 h-4 text-brand-primary" />
              <span>{updatingCustomerRecord ? 'Updating...' : 'Update Customer Record'}</span>
            </button>

            <button
              id="prepare-parts-order-btn"
              onClick={handlePreparePartsOrder}
              disabled={preparingOrder}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-brand-bg hover:bg-brand-border/20 disabled:opacity-60 text-brand-text font-bold text-sm rounded-lg border-2 border-brand-border transition-all cursor-pointer"
            >
              <PackageCheck className="w-4 h-4 text-brand-primary" />
              <span>{preparingOrder ? 'Preparing...' : 'Prepare Parts Order'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
