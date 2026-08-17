"use client";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function CustomerDetail({ params }: { params: { id: string } }) {
  const id = params.id;
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    fetchData();
  }, [id]);

  async function fetchData() {
    setLoading(true);
    const res = await fetch(`/api/customers/${id}`);
    const json = await res.json();
    setData(json);
    setLoading(false);
  }

  async function recordPayment() {
    const amountStr = prompt("Payment amount (ETB)");
    if (!amountStr) return;
    const amount = Number(amountStr);
    if (!amount || amount <= 0) {
      alert("Invalid amount");
      return;
    }

    // validate against outstanding
    const currentOutstanding = data?.totals?.outstanding || 0;
    if (amount > currentOutstanding) {
      alert("Amount exceeds outstanding balance");
      return;
    }

    // optional: ask for saleId to apply
    const applyToSale = confirm("Apply payment to a specific sale?");
    let saleId = null;
    if (applyToSale) {
      const sid = prompt("Sale ID (from transaction list)");
      if (sid) saleId = Number(sid);
    }

    const method =
      prompt("Payment method: Cash, Bank Transfer, Telebirr, Other", "Cash") ||
      "Cash";

    const res = await fetch(`/api/customers/${id}/payments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount,
        method: method.toUpperCase().replace(" ", "_"),
        saleId,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      alert(json.error || "Failed to record payment");
      return;
    }
    await fetchData();
    router.refresh();
    alert("Payment recorded successfully");
  }

  if (loading) return <div className="p-6">Loading...</div>;
  if (!data) return <div className="p-6">No data</div>;

  const { customer, totals, ledger } = data;

  return (
    <div className="p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{customer.name}</h1>
          <div className="text-sm text-gray-600">{customer.phone}</div>
        </div>
        <div className="flex gap-3">
          <div className="bg-white rounded p-3 shadow">
            <div className="text-xs text-gray-500">Outstanding</div>
            <div className="font-semibold text-lg">
              ETB {Number(totals.outstanding || 0).toFixed(2)}
            </div>
          </div>
          <button
            onClick={recordPayment}
            className="bg-green-600 text-white px-3 py-2 rounded"
          >
            Record Payment
          </button>
        </div>
      </div>

      <div className="mt-6">
        <h2 className="text-lg font-semibold mb-2">Ledger</h2>
        <div className="bg-white rounded shadow overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left">Date</th>
                <th className="px-4 py-2 text-left">Description</th>
                <th className="px-4 py-2 text-right">Debit (ETB)</th>
                <th className="px-4 py-2 text-right">Credit (ETB)</th>
                <th className="px-4 py-2 text-right">Balance (ETB)</th>
              </tr>
            </thead>
            <tbody>
              {ledger.map((row: any, idx: number) => (
                <tr key={idx} className="border-t">
                  <td className="px-4 py-3">
                    {new Date(row.date).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">{row.description}</td>
                  <td className="px-4 py-3 text-right">
                    {row.debit ? Number(row.debit).toFixed(2) : "-"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {row.credit ? Number(row.credit).toFixed(2) : "-"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {Number(row.balance).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
