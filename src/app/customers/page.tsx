"use client";
import React, { useEffect, useState } from "react";

type Customer = {
  id: number;
  name: string;
  phone?: string;
};

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<any>(null);

  useEffect(() => {
    fetchCustomers();
  }, []);

  async function fetchCustomers(q = "") {
    const url =
      "/api/customers" + (q ? "?search=" + encodeURIComponent(q) : "");
    const res = await fetch(url);
    const data = await res.json();
    setCustomers(data);
  }

  function openNew() {
    setEditing({});
  }
  function openEdit(c: any) {
    setEditing(c);
  }
  function close() {
    setEditing(null);
  }

  async function save() {
    if (editing.id) {
      await fetch(`/api/customers/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing),
      });
    } else {
      await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing),
      });
    }
    close();
    fetchCustomers(search);
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Customers</h1>
        <div className="flex gap-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customers"
            className="border rounded px-3 py-2"
          />
          <button
            onClick={() => fetchCustomers(search)}
            className="bg-gray-200 px-3 py-2 rounded"
          >
            Search
          </button>
          <button
            onClick={openNew}
            className="bg-blue-600 text-white px-3 py-2 rounded"
          >
            Add Customer
          </button>
        </div>
      </div>

      <div className="mt-4 bg-white rounded shadow">
        <table className="min-w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-2 text-left">Name</th>
              <th className="px-4 py-2 text-left">Phone</th>
              <th className="px-4 py-2 text-left">Actions</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.id} className="border-t">
                <td className="px-4 py-3">
                  <a className="text-blue-600" href={`/customers/${c.id}`}>
                    {c.name}
                  </a>
                </td>
                <td className="px-4 py-3">{c.phone}</td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => openEdit(c)}
                    className="px-2 py-1 bg-yellow-100 rounded"
                  >
                    Edit
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="fixed inset-0 bg-black/30 flex items-start justify-center p-6">
          <div className="bg-white rounded p-4 w-full max-w-md">
            <h2 className="text-lg font-semibold">
              {editing.id ? "Edit" : "Add"} Customer
            </h2>
            <div className="mt-3 grid gap-2">
              <input
                placeholder="Name"
                value={editing.name || ""}
                onChange={(e) =>
                  setEditing({ ...editing, name: e.target.value })
                }
                className="border p-2"
              />
              <input
                placeholder="Phone"
                value={editing.phone || ""}
                onChange={(e) =>
                  setEditing({ ...editing, phone: e.target.value })
                }
                className="border p-2"
              />
              <input
                placeholder="Address"
                value={editing.address || ""}
                onChange={(e) =>
                  setEditing({ ...editing, address: e.target.value })
                }
                className="border p-2"
              />
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={close} className="px-3 py-2">
                Cancel
              </button>
              <button
                onClick={save}
                className="px-3 py-2 bg-blue-600 text-white rounded"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
