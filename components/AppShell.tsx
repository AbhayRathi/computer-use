'use client';

import React, { useState } from 'react';
import Sidebar from './Sidebar';
import DashboardView from './DashboardView';
import NewJobForm from './NewJobForm';
import JobDetailView from './JobDetailView';
import CustomersView from './CustomersView';
import OrdersView from './OrdersView';

import { RepairJob, Customer } from '@/lib/types';
import { EnrichedOrder, NewJobFormData, CustomerViewModel } from '@/lib/ui-types';
import { jobToViewModel, customersToViewModels } from '@/lib/view-models';

type Page = 'dashboard' | 'new_job' | 'job_detail' | 'customers' | 'orders';

interface AppShellProps {
  demoMode: boolean;
  initialJobs: RepairJob[];
  initialCustomers: Customer[];
  initialOrders: EnrichedOrder[];
}

export default function AppShell({
  demoMode,
  initialJobs,
  initialCustomers,
  initialOrders,
}: AppShellProps) {
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');
  const [jobs, setJobs] = useState<RepairJob[]>(initialJobs);
  const [customers, setCustomers] = useState<Customer[]>(initialCustomers);
  const [orders, setOrders] = useState<EnrichedOrder[]>(initialOrders);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [newJobPrefill, setNewJobPrefill] = useState<Partial<NewJobFormData> | undefined>(undefined);

  const selectedJob = jobs.find((j) => j.id === selectedJobId) ?? null;

  const refreshOrders = async () => {
    const res = await fetch('/api/orders');
    if (res.ok) setOrders(await res.json());
  };

  const handleSelectJob = (jobId: string) => {
    setSelectedJobId(jobId);
    setCurrentPage('job_detail');
  };

  const handleJobUpdated = (updatedJob: RepairJob) => {
    setJobs((prev) => prev.map((j) => (j.id === updatedJob.id ? updatedJob : j)));
  };

  const handleAddJob = async (formData: NewJobFormData) => {
    const res = await fetch('/api/jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: formData.customerName,
        customerPhone: formData.customerPhone,
        customerEmail: formData.customerEmail,
        preferredBudget: formData.budgetPreference,
        vehicle: {
          year: formData.vehicleYear,
          make: formData.vehicleMake,
          model: formData.vehicleModel,
          trim: formData.vehicleTrim || undefined,
          mileage: formData.mileage || undefined,
          vin: formData.vin,
          licensePlate: formData.licensePlate,
          previousVisits: formData.previousVisits,
          previousRepairs: formData.previousRepairs,
          tireCondition: formData.tireCondition,
          brakeHistory: formData.brakeHistory,
          batteryAge: formData.batteryAge,
        },
        complaint: formData.complaint,
      }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(data.error || 'Failed to create workorder.');
      return;
    }
    const { job } = await res.json();
    setJobs((prev) => [job, ...prev]);
    if (!customers.some((c) => c.id === job.customerId)) {
      setCustomers((prev) => [...prev, job.customer]);
    }
    setNewJobPrefill(undefined);
    setSelectedJobId(job.id);
    setCurrentPage('job_detail');
  };

  const handleNewJobForCustomer = (customer: CustomerViewModel) => {
    const match = customer.vehicle.match(/^(\d{4})\s+(\S+)\s+(.+)$/);
    setNewJobPrefill({
      customerName: customer.name,
      customerPhone: customer.phone,
      customerEmail: customer.email,
      vehicleYear: match ? parseInt(match[1], 10) : undefined,
      vehicleMake: match ? match[2] : undefined,
      vehicleModel: match ? match[3] : undefined,
    });
    setCurrentPage('new_job');
  };

  const customerViewModels = customersToViewModels(customers, jobs, orders);

  const renderActiveView = () => {
    switch (currentPage) {
      case 'dashboard':
        return (
          <DashboardView
            jobs={jobs.map(jobToViewModel)}
            customers={customerViewModels}
            orders={orders}
            onSelectJob={handleSelectJob}
            onNewJobClick={() => {
              setNewJobPrefill(undefined);
              setCurrentPage('new_job');
            }}
            onViewCustomersClick={() => setCurrentPage('customers')}
            onViewOrdersClick={() => setCurrentPage('orders')}
          />
        );
      case 'new_job':
        return (
          <NewJobForm
            demoMode={demoMode}
            prefill={newJobPrefill}
            onAddJob={handleAddJob}
            onCancel={() => {
              setNewJobPrefill(undefined);
              setCurrentPage('dashboard');
            }}
          />
        );
      case 'job_detail':
        if (!selectedJob) {
          return <div className="p-8 text-center">Repair workspace not found.</div>;
        }
        return (
          <JobDetailView
            job={jobToViewModel(selectedJob)}
            onBack={() => setCurrentPage('dashboard')}
            onJobUpdated={handleJobUpdated}
            onOrderCreated={refreshOrders}
          />
        );
      case 'customers':
        return (
          <CustomersView
            customers={customerViewModels}
            onNewJobForCustomer={handleNewJobForCustomer}
          />
        );
      case 'orders':
        return <OrdersView orders={orders} />;
      default:
        return <div className="p-8">Page not found.</div>;
    }
  };

  const activeJobLabel = selectedJob
    ? `${selectedJob.customer.name} - ${selectedJob.vehicle.year} ${selectedJob.vehicle.model}`
    : null;

  return (
    <div className="flex bg-brand-bg min-h-screen text-brand-text font-sans selection:bg-brand-accent/20">
      <Sidebar
        currentPage={currentPage}
        setCurrentPage={setCurrentPage}
        activeJobLabel={currentPage === 'job_detail' ? activeJobLabel : null}
      />

      <main id="main-content-view" className="flex-1 p-8 overflow-y-auto w-full">
        <div className="max-w-[1400px] mx-auto">
          {renderActiveView()}
        </div>
      </main>
    </div>
  );
}
