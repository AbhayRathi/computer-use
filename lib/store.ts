// AutoPilot AI - Local CRUD Store (JSON file persistence)

import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";
import { RepairJob, Customer, OrderReview } from "./types";
import { mockJob, mockCustomer } from "./mock-data";

const DATA_DIR = path.join(process.cwd(), "data");
const JOBS_FILE = path.join(DATA_DIR, "jobs.json");
const CUSTOMERS_FILE = path.join(DATA_DIR, "customers.json");
const ORDERS_FILE = path.join(DATA_DIR, "orders.json");

// --- Helpers ---

async function ensureDataDir(): Promise<void> {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch {
    // directory already exists
  }
}

async function readJsonFile<T>(filePath: string, fallback: T[]): Promise<T[]> {
  try {
    const content = await fs.readFile(filePath, "utf-8");
    return JSON.parse(content) as T[];
  } catch {
    // File doesn't exist or is invalid; return fallback
    return fallback;
  }
}

async function writeJsonFile<T>(filePath: string, data: T[]): Promise<void> {
  await ensureDataDir();
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf-8");
}

// --- Jobs ---

export async function getJobs(): Promise<RepairJob[]> {
  const jobs = await readJsonFile<RepairJob>(JOBS_FILE, [mockJob]);
  return jobs;
}

export async function getJobById(id: string): Promise<RepairJob | undefined> {
  const jobs = await getJobs();
  return jobs.find((job) => job.id === id);
}

export async function createJob(
  payload: Omit<RepairJob, "id" | "createdAt" | "updatedAt">
): Promise<RepairJob> {
  const jobs = await getJobs();
  const newJob: RepairJob = {
    ...payload,
    id: `job-${crypto.randomUUID()}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  jobs.push(newJob);
  await writeJsonFile(JOBS_FILE, jobs);
  return newJob;
}

export async function updateJob(
  id: string,
  updates: Partial<RepairJob>
): Promise<RepairJob | undefined> {
  const jobs = await getJobs();
  const index = jobs.findIndex((job) => job.id === id);
  if (index === -1) return undefined;

  jobs[index] = {
    ...jobs[index],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  await writeJsonFile(JOBS_FILE, jobs);
  return jobs[index];
}

// --- Customers ---

export async function getCustomers(): Promise<Customer[]> {
  const customers = await readJsonFile<Customer>(CUSTOMERS_FILE, [mockCustomer]);
  return customers;
}

export async function createCustomer(
  payload: Omit<Customer, "id" | "createdAt">
): Promise<Customer> {
  const customers = await getCustomers();
  const newCustomer: Customer = {
    ...payload,
    id: `cust-${crypto.randomUUID()}`,
    createdAt: new Date().toISOString(),
  };
  customers.push(newCustomer);
  await writeJsonFile(CUSTOMERS_FILE, customers);
  return newCustomer;
}

// --- Order Reviews ---

export async function getOrderReviews(): Promise<OrderReview[]> {
  return readJsonFile<OrderReview>(ORDERS_FILE, []);
}

export async function createOrderReview(
  jobId: string,
  payload: Omit<OrderReview, "id" | "jobId" | "createdAt">
): Promise<OrderReview> {
  const orders = await getOrderReviews();
  const newOrder: OrderReview = {
    ...payload,
    id: `order-${crypto.randomUUID()}`,
    jobId,
    createdAt: new Date().toISOString(),
  };
  orders.push(newOrder);
  await writeJsonFile(ORDERS_FILE, orders);
  return newOrder;
}
