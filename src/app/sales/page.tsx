"use client";
import React, { useEffect, useState } from "react";

type Sale = any;

export default function SalesPage() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [filter, setFilter] = useState("");
  const [customerId, setCustomerId] = useState<string | "">("");
  const [status, setStatus] = useState("");
  const [customers, setCustomers] = useState<any[]>([]);

  useEffect(() => {
    fetchCustomers();
    fetchSales();
  }, []);

  async function fetchCustomers() {
    const res = await fetch("/api/customers");
    setCustomers(await res.json());
  }

  async function fetchSales() {
    const params = new URLSearchParams();
    if (filter) params.set("filter", filter);
    if (customerId) params.set("customerId", customerId);
    if (status) params.set("status", status);
    const res = await fetch("/api/sales?" + params.toString());
    setSales(await res.json());
  }

  function fmt(n: any) {
    return "ETB " + Number(n || 0).toFixed(2);
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold">Sales History</h1>
      <div className="mt-3 flex gap-3 items-center">
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="border p-2"
        >
          <option value="">All</option>
          <option value="today">Today</option>
          <option value="week">This week</option>
          <option value="month">This month</option>
        </select>
        <select
          value={customerId}
          onChange={(e) => setCustomerId(e.target.value)}
          className="border p-2"
        >
          <option value="">All customers</option>
          {customers.map((c) => (
            <option key={c.id} value={String(c.id)}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="border p-2"
        >
          <option value="">All statuses</option>
          <option value="PAID">Paid</option>
          <option value="PARTIAL">Partial</option>
          <option value="CREDIT">Credit</option>
        </select>
        <button onClick={fetchSales} className="px-3 py-2 bg-gray-200 rounded">
          Filter
        </button>
      </div>

      <div className="mt-4 bg-white rounded shadow overflow-x-auto">
        <table className="min-w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-2 text-left">Sale #</th>
              <th className="px-4 py-2 text-left">Date/Time</th>
              <th className="px-4 py-2 text-left">Customer</th>
              <th className="px-4 py-2 text-right">Total</th>
              <th className="px-4 py-2 text-right">Paid</th>
              <th className="px-4 py-2 text-right">Outstanding</th>
              <th className="px-4 py-2 text-left">Status</th>
              <th className="px-4 py-2 text-left">Salesperson</th>
            </tr>
          </thead>
          <tbody>
            {sales.map((s) => (
              <tr key={s.id} className="border-t hover:bg-gray-50">
                <td className="px-4 py-3">
                  <a href={`/sales/${s.id}`} className="text-blue-600">
                    #{s.id}
                  </a>
                </td>
                <td className="px-4 py-3">
                  {new Date(s.createdAt).toLocaleString()}
                </td>
                <td className="px-4 py-3">
                  {s.customer ? s.customer.name : "Walk-in"}
                </td>
                <td className="px-4 py-3 text-right">{fmt(s.totalAmount)}</td>
                <td className="px-4 py-3 text-right">{fmt(s.paidAmount)}</td>
                <td className="px-4 py-3 text-right">
                  {fmt(s.outstandingAmount)}
                </td>
                <td className="px-4 py-3">{s.paymentStatus}</td>
                <td className="px-4 py-3">{s.user ? s.user.name : "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
