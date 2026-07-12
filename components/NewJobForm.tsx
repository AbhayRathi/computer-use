'use client';

import React, { useState } from 'react';
import {
  Sparkles,
  Plus,
  User,
  Phone,
  Mail,
  Car,
  Activity,
  ArrowRight,
  RotateCcw,
  ScanSearch,
} from 'lucide-react';
import { BudgetPreference, NewJobFormData } from '@/lib/ui-types';
import { lookupVehicleByVinOrPlate } from '@/lib/vin-lookup';

interface NewJobFormProps {
  demoMode: boolean;
  prefill?: Partial<NewJobFormData>;
  onAddJob: (jobData: NewJobFormData) => Promise<void>;
  onCancel: () => void;
}

const BUDGET_OPTIONS: { id: BudgetPreference; title: string; desc: string }[] = [
  {
    id: 'economy',
    title: 'Economy',
    desc: 'Prioritizes lowest parts cost. Recommended for older runabouts or tight budgets.',
  },
  {
    id: 'best-value',
    title: 'Best-Value',
    desc: 'AI sweet-spot pairing high-tier friction pads with protective coated rotors.',
  },
  {
    id: 'premium',
    title: 'Premium',
    desc: 'Original equipment equivalence for maximum life and clean braking.',
  },
];

export default function NewJobForm({ demoMode, prefill, onAddJob, onCancel }: NewJobFormProps) {
  const [customerName, setCustomerName] = useState(prefill?.customerName ?? '');
  const [customerPhone, setCustomerPhone] = useState(prefill?.customerPhone ?? '');
  const [customerEmail, setCustomerEmail] = useState(prefill?.customerEmail ?? '');
  const [vehicleYear, setVehicleYear] = useState(prefill?.vehicleYear ? String(prefill.vehicleYear) : '');
  const [vehicleMake, setVehicleMake] = useState(prefill?.vehicleMake ?? '');
  const [vehicleModel, setVehicleModel] = useState(prefill?.vehicleModel ?? '');
  const [vehicleTrim, setVehicleTrim] = useState(prefill?.vehicleTrim ?? '');
  const [mileage, setMileage] = useState(prefill?.mileage ? String(prefill.mileage) : '');
  const [complaint, setComplaint] = useState(prefill?.complaint ?? '');
  const [budgetPreference, setBudgetPreference] = useState<BudgetPreference>(prefill?.budgetPreference ?? 'best-value');
  const [submitting, setSubmitting] = useState(false);

  const [vin, setVin] = useState(prefill?.vin ?? '');
  const [licensePlate, setLicensePlate] = useState(prefill?.licensePlate ?? '');
  const [lookingUp, setLookingUp] = useState(false);
  const [lookupApplied, setLookupApplied] = useState(false);
  const [previousVisits, setPreviousVisits] = useState<number | undefined>(prefill?.previousVisits);
  const [previousRepairs, setPreviousRepairs] = useState<string[] | undefined>(prefill?.previousRepairs);
  const [tireCondition, setTireCondition] = useState(prefill?.tireCondition ?? '');
  const [brakeHistory, setBrakeHistory] = useState(prefill?.brakeHistory ?? '');
  const [batteryAge, setBatteryAge] = useState(prefill?.batteryAge ?? '');

  const handleLookupVehicle = () => {
    if (!vin && !licensePlate) {
      alert('Enter a VIN or license plate to look up.');
      return;
    }
    setLookingUp(true);
    const result = lookupVehicleByVinOrPlate(vin, licensePlate);
    setVehicleYear(String(result.year));
    setVehicleMake(result.make);
    setVehicleModel(result.model);
    setVehicleTrim(result.trim);
    setMileage(String(result.mileage));
    setPreviousVisits(result.previousVisits);
    setPreviousRepairs(result.previousRepairs);
    setTireCondition(result.tireCondition);
    setBrakeHistory(result.brakeHistory);
    setBatteryAge(result.batteryAge);
    setLookupApplied(true);
    setLookingUp(false);
  };

  const handlePrefillDemo = () => {
    setCustomerName('Marcus Vance');
    setCustomerPhone('(408) 555-0198');
    setCustomerEmail('marcus.vance@gmail.com');
    setVin('WBA5R7C50LFH12345');
    setLicensePlate('7BMW330');
    setVehicleYear('2020');
    setVehicleMake('BMW');
    setVehicleModel('330i');
    setVehicleTrim('M Sport');
    setMileage('42100');
    setPreviousVisits(2);
    setPreviousRepairs([
      'Oil service (Feb 2025)',
      'Brake fluid flush (Aug 2024)',
    ]);
    setTireCondition('Run-flat tires at 6/32 in, even wear');
    setBrakeHistory('Front pads last replaced ~35,000 miles ago');
    setBatteryAge('2 years');
    setLookupApplied(true);
    setComplaint('High-pitched squealing from the front of the vehicle when applying brakes. High heat noticed on rims after driving.');
    setBudgetPreference('best-value');
  };

  const handleClear = () => {
    setCustomerName('');
    setCustomerPhone('');
    setCustomerEmail('');
    setVin('');
    setLicensePlate('');
    setVehicleYear('');
    setVehicleMake('');
    setVehicleModel('');
    setVehicleTrim('');
    setMileage('');
    setPreviousVisits(undefined);
    setPreviousRepairs(undefined);
    setTireCondition('');
    setBrakeHistory('');
    setBatteryAge('');
    setLookupApplied(false);
    setComplaint('');
    setBudgetPreference('best-value');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName || !vehicleMake || !vehicleModel || !vehicleYear || !complaint) {
      alert('Please fill out Customer Name, Vehicle Year/Make/Model, and Intake Complaint.');
      return;
    }

    setSubmitting(true);
    try {
      await onAddJob({
        customerName,
        customerPhone: customerPhone || '(408) 555-0100',
        customerEmail: customerEmail || `${customerName.toLowerCase().replace(/\s+/g, '')}@gmail.com`,
        vehicleYear: parseInt(vehicleYear) || new Date().getFullYear(),
        vehicleMake,
        vehicleModel,
        vehicleTrim: vehicleTrim || '',
        mileage: parseInt(mileage) || 0,
        complaint,
        budgetPreference,
        vin: vin || undefined,
        licensePlate: licensePlate || undefined,
        previousVisits,
        previousRepairs,
        tireCondition: tireCondition || undefined,
        brakeHistory: brakeHistory || undefined,
        batteryAge: batteryAge || undefined,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">

      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif font-extrabold tracking-tight text-brand-text">
            Draft New Repair Workorder
          </h1>
          <p className="text-sm text-brand-muted font-medium">
            Register a vehicle, capture customer symptom diagnostics, and initialize catalog sourcing.
          </p>
        </div>

        {demoMode && (
          <button
            id="prefill-demo-btn"
            type="button"
            onClick={handlePrefillDemo}
            className="inline-flex items-center gap-2 px-4 py-2 bg-brand-surface hover:bg-brand-bg text-brand-text font-bold text-xs rounded border border-brand-border shadow-sm cursor-pointer self-start transition-all"
          >
            <Sparkles className="w-3.5 h-3.5 text-brand-accent animate-pulse" />
            <span>Load Demo Workorder (Marcus Vance / BMW 330i)</span>
          </button>
        )}
      </div>

      <form id="new-job-form" onSubmit={handleSubmit} className="space-y-6">

        {/* Row 1: Customer details card */}
        <div className="bg-brand-surface rounded border border-brand-border p-6 shadow-sm space-y-4">
          <h2 className="text-base font-serif font-bold text-brand-text flex items-center gap-2 border-b border-brand-border/60 pb-3">
            <User className="w-4 h-4 text-brand-primary" />
            <span>1. Customer Records</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-brand-muted uppercase tracking-wider font-mono block">
                Full Name *
              </label>
              <input
                id="input-customer-name"
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Marcus Vance"
                className="w-full px-3 py-2 border border-brand-border rounded text-sm text-brand-text placeholder-brand-muted/70 focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary transition-colors bg-brand-bg"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-brand-muted uppercase tracking-wider font-mono block">
                Phone Number
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-brand-muted">
                  <Phone className="w-3.5 h-3.5" />
                </span>
                <input
                  id="input-customer-phone"
                  type="text"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="(408) 555-0198"
                  className="w-full pl-9 pr-3 py-2 border border-brand-border rounded text-sm text-brand-text placeholder-brand-muted/70 focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary transition-colors bg-brand-bg"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-brand-muted uppercase tracking-wider font-mono block">
                Email Address
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-brand-muted">
                  <Mail className="w-3.5 h-3.5" />
                </span>
                <input
                  id="input-customer-email"
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="marcus.vance@gmail.com"
                  className="w-full pl-9 pr-3 py-2 border border-brand-border rounded text-sm text-brand-text placeholder-brand-muted/70 focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary transition-colors bg-brand-bg"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Row 2: Vehicle details card */}
        <div className="bg-brand-surface rounded border border-brand-border p-6 shadow-sm space-y-4">
          <h2 className="text-base font-serif font-bold text-brand-text flex items-center gap-2 border-b border-brand-border/60 pb-3">
            <Car className="w-4 h-4 text-brand-primary" />
            <span>2. Vehicle Specifications</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-4 items-end pb-1 border-b border-brand-border/40">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-brand-muted uppercase tracking-wider font-mono block">
                VIN
              </label>
              <input
                id="input-vin"
                type="text"
                value={vin}
                onChange={(e) => setVin(e.target.value)}
                placeholder="1HGCR2F30HA123456"
                className="w-full px-3 py-2 border border-brand-border rounded text-sm text-brand-text placeholder-brand-muted/70 focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary transition-colors bg-brand-bg"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-brand-muted uppercase tracking-wider font-mono block">
                License Plate
              </label>
              <input
                id="input-license-plate"
                type="text"
                value={licensePlate}
                onChange={(e) => setLicensePlate(e.target.value)}
                placeholder="8ABC123"
                className="w-full px-3 py-2 border border-brand-border rounded text-sm text-brand-text placeholder-brand-muted/70 focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary transition-colors bg-brand-bg"
              />
            </div>

            <button
              id="lookup-vehicle-btn"
              type="button"
              onClick={handleLookupVehicle}
              disabled={lookingUp}
              className="inline-flex items-center gap-2 px-4 py-2 bg-brand-text hover:bg-brand-text/90 disabled:opacity-60 text-brand-surface font-bold text-xs rounded shadow-sm cursor-pointer transition-all whitespace-nowrap"
            >
              <ScanSearch className="w-3.5 h-3.5" />
              <span>{lookingUp ? 'Looking up...' : 'Lookup Vehicle'}</span>
            </button>
          </div>

          {lookupApplied && (
            <p className="text-xs text-brand-primary font-bold flex items-center gap-1.5 -mt-1">
              <Sparkles className="w-3 h-3" />
              Vehicle specs and service history populated from lookup. Edit any field below if needed.
            </p>
          )}

          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="space-y-1.5 col-span-1">
              <label className="text-xs font-bold text-brand-muted uppercase tracking-wider font-mono block">
                Year *
              </label>
              <input
                id="input-vehicle-year"
                type="number"
                required
                value={vehicleYear}
                onChange={(e) => setVehicleYear(e.target.value)}
                placeholder="2017"
                className="w-full px-3 py-2 border border-brand-border rounded text-sm text-brand-text placeholder-brand-muted/70 focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary transition-colors bg-brand-bg"
              />
            </div>

            <div className="space-y-1.5 col-span-1">
              <label className="text-xs font-bold text-brand-muted uppercase tracking-wider font-mono block">
                Make *
              </label>
              <input
                id="input-vehicle-make"
                type="text"
                required
                value={vehicleMake}
                onChange={(e) => setVehicleMake(e.target.value)}
                placeholder="Honda"
                className="w-full px-3 py-2 border border-brand-border rounded text-sm text-brand-text placeholder-brand-muted/70 focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary transition-colors bg-brand-bg"
              />
            </div>

            <div className="space-y-1.5 col-span-1">
              <label className="text-xs font-bold text-brand-muted uppercase tracking-wider font-mono block">
                Model *
              </label>
              <input
                id="input-vehicle-model"
                type="text"
                required
                value={vehicleModel}
                onChange={(e) => setVehicleModel(e.target.value)}
                placeholder="Accord"
                className="w-full px-3 py-2 border border-brand-border rounded text-sm text-brand-text placeholder-brand-muted/70 focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary transition-colors bg-brand-bg"
              />
            </div>

            <div className="space-y-1.5 col-span-1">
              <label className="text-xs font-bold text-brand-muted uppercase tracking-wider font-mono block">
                Trim / Submodel
              </label>
              <input
                id="input-vehicle-trim"
                type="text"
                value={vehicleTrim}
                onChange={(e) => setVehicleTrim(e.target.value)}
                placeholder="LX"
                className="w-full px-3 py-2 border border-brand-border rounded text-sm text-brand-text placeholder-brand-muted/70 focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary transition-colors bg-brand-bg"
              />
            </div>

            <div className="space-y-1.5 col-span-2 md:col-span-1">
              <label className="text-xs font-bold text-brand-muted uppercase tracking-wider font-mono block">
                Odometer Mileage
              </label>
              <div className="relative">
                <input
                  id="input-vehicle-mileage"
                  type="number"
                  value={mileage}
                  onChange={(e) => setMileage(e.target.value)}
                  placeholder="82450"
                  className="w-full px-3 py-2 border border-brand-border rounded text-sm text-brand-text placeholder-brand-muted/70 focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary transition-colors bg-brand-bg"
                />
                <span className="absolute inset-y-0 right-3 flex items-center text-xs font-semibold text-brand-muted pointer-events-none font-mono">
                  mi
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Row 3: Complaint & Budget card */}
        <div className="bg-brand-surface rounded border border-brand-border p-6 shadow-sm space-y-5">
          <h2 className="text-base font-serif font-bold text-brand-text flex items-center gap-2 border-b border-brand-border/60 pb-3">
            <Activity className="w-4 h-4 text-brand-primary" />
            <span>3. Complaint Intake & Budget profile</span>
          </h2>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-brand-muted uppercase tracking-wider font-mono block">
              Primary Intake Complaint / Symptoms *
            </label>
            <textarea
              id="input-complaint"
              required
              rows={3}
              value={complaint}
              onChange={(e) => setComplaint(e.target.value)}
              placeholder="E.g., High-pitched squealing from front wheels when applying brakes..."
              className="w-full px-3 py-2 border border-brand-border rounded text-sm text-brand-text placeholder-brand-muted/70 focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary transition-colors bg-brand-bg resize-y"
            />
          </div>

          <div className="space-y-2 pt-1">
            <label className="text-xs font-bold text-brand-muted uppercase tracking-wider font-mono block">
              Sourcing Budget Formulation
            </label>
            <p className="text-xs text-brand-muted -mt-1 font-medium">
              This guides the AI advisor when filtering and ranking matching catalog elements on RockAuto.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1.5">
              {BUDGET_OPTIONS.map((pref) => {
                const isActive = budgetPreference === pref.id;
                return (
                  <button
                    key={pref.id}
                    id={`pref-btn-${pref.id}`}
                    type="button"
                    onClick={() => setBudgetPreference(pref.id)}
                    className={`p-3 rounded border text-left cursor-pointer transition-all ${
                      isActive
                        ? 'border-brand-primary bg-brand-bg/50 ring-1 ring-brand-primary/30 font-medium'
                        : 'border-brand-border bg-brand-surface hover:border-brand-accent/50 text-brand-text'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-brand-text">{pref.title}</span>
                      {isActive && <div className="w-2 h-2 rounded-full bg-brand-primary" />}
                    </div>
                    <p className="text-[10px] text-brand-muted leading-normal font-medium">{pref.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Form Actions footer */}
        <div className="flex items-center justify-between pt-2">
          <div className="flex gap-2">
            <button
              id="form-clear-btn"
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-brand-muted hover:text-brand-text bg-brand-bg hover:bg-brand-border/20 rounded border border-brand-border transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Form</span>
            </button>
          </div>

          <div className="flex gap-3">
            <button
              id="form-cancel-btn"
              type="button"
              onClick={onCancel}
              className="px-4 py-2 text-sm font-semibold text-brand-muted hover:text-brand-text transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              id="form-submit-btn"
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-primary hover:bg-brand-primary-dark disabled:opacity-60 text-brand-surface font-bold text-sm rounded transition-all cursor-pointer border border-brand-primary-dark/20 shadow-md shadow-brand-primary/10"
            >
              <span>{submitting ? 'Creating Workorder...' : 'Automate AI Sourcing'}</span>
              <ArrowRight className="w-4 h-4 text-brand-accent" />
            </button>
          </div>
        </div>

      </form>
    </div>
  );
}
