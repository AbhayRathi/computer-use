import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getJobs, createJob, getCustomers, createCustomer } from "@/lib/store";
import { Vehicle, Customer } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const jobs = await getJobs();
  return NextResponse.json(jobs);
}

interface CreateJobBody {
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  preferredBudget?: Customer["preferredBudget"];
  vehicle?: {
    year?: number;
    make?: string;
    model?: string;
    trim?: string;
    mileage?: number;
    vin?: string;
    licensePlate?: string;
    previousVisits?: number;
    previousRepairs?: string[];
    tireCondition?: string;
    brakeHistory?: string;
    batteryAge?: string;
  };
  complaint?: string;
}

export async function POST(request: NextRequest) {
  const body: CreateJobBody = await request.json();

  const missing: string[] = [];
  if (!body.customerName) missing.push("customerName");
  if (!body.vehicle?.make) missing.push("vehicle.make");
  if (!body.vehicle?.model) missing.push("vehicle.model");
  if (!body.vehicle?.year) missing.push("vehicle.year");
  if (!body.complaint) missing.push("complaint");
  if (missing.length > 0) {
    return NextResponse.json(
      { error: `Missing required fields: ${missing.join(", ")}` },
      { status: 400 }
    );
  }

  const customerName = body.customerName!.trim();
  const customerEmail = body.customerEmail?.trim();
  const preferredBudget = body.preferredBudget ?? "best-value";

  const existingCustomers = await getCustomers();
  let customer = existingCustomers.find((c) => {
    const nameMatches = c.name.toLowerCase() === customerName.toLowerCase();
    if (!customerEmail) return nameMatches;
    return nameMatches && c.email?.toLowerCase() === customerEmail.toLowerCase();
  });

  if (!customer) {
    customer = await createCustomer({
      name: customerName,
      email: customerEmail || undefined,
      phone: body.customerPhone?.trim() || undefined,
      preferredBudget,
    });
  }

  const vehicle: Vehicle = {
    id: `veh-${crypto.randomUUID()}`,
    customerId: customer.id,
    year: body.vehicle!.year!,
    make: body.vehicle!.make!.trim(),
    model: body.vehicle!.model!.trim(),
    trim: body.vehicle!.trim?.trim() || undefined,
    mileage: body.vehicle!.mileage,
    vin: body.vehicle!.vin?.trim() || undefined,
    licensePlate: body.vehicle!.licensePlate?.trim() || undefined,
    previousVisits: body.vehicle!.previousVisits,
    previousRepairs: body.vehicle!.previousRepairs,
    tireCondition: body.vehicle!.tireCondition?.trim() || undefined,
    brakeHistory: body.vehicle!.brakeHistory?.trim() || undefined,
    batteryAge: body.vehicle!.batteryAge?.trim() || undefined,
  };

  const job = await createJob({
    customerId: customer.id,
    vehicleId: vehicle.id,
    customer,
    vehicle,
    complaint: body.complaint!.trim(),
    status: "intake",
  });

  return NextResponse.json({ job }, { status: 201 });
}
