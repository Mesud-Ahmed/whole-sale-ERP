"use client";
import React, { useEffect, useState } from "react";

type Product = {
  id: number;
  name: string;
  sku?: string;
  category?: string;
  unit?: string;
  sellingPrice: string | number;
  currentStock: number;
  minimumStock: number;
  active: boolean;
};

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<any>({});

  useEffect(() => {
    fetchProducts();
  }, []);

  async function fetchProducts(q = "") {
    setLoading(true);
    const url = "/api/products" + (q ? "?search=" + encodeURIComponent(q) : "");
    const res = await fetch(url);
    const data = await res.json();
    setProducts(data);
    setLoading(false);
  }

  function openNew() {
    setEditing({} as Product);
    setForm({ active: true });
  }
  function openEdit(p: Product) {
    setEditing(p);
    setForm(p);
  }
  function closeForm() {
    setEditing(null);
    setForm({});
  }

  async function save() {
    const method = editing && editing.id ? "PATCH" : "POST";
    const url =
      editing && editing.id ? `/api/products/${editing.id}` : "/api/products";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const saved = await res.json();
    await fetchProducts(search);
    closeForm();
  }

  async function toggleActive(p: Product) {
    await fetch(`/api/products/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggleActive" }),
    });
    fetchProducts(search);
  }

  async function doStockIn(p: Product) {
    const qtyStr = prompt("Stock in quantity for " + p.name);
    if (!qtyStr) return;
    const qty = Number(qtyStr);
    if (!qty || qty <= 0) {
      alert("Invalid quantity");
      return;
    }
    const note = prompt("Note (optional)");
    await fetch(`/api/products/${p.id}/stock-in`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantity: qty, note }),
    });
    fetchProducts(search);
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Products</h1>
        <div className="flex gap-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, SKU, category"
            className="border rounded px-3 py-2"
          />
          <button
            onClick={() => fetchProducts(search)}
            className="bg-gray-200 px-3 py-2 rounded"
          >
            Search
          </button>
          <button
            onClick={openNew}
            className="bg-blue-600 text-white px-3 py-2 rounded"
          >
            Add Product
          </button>
        </div>
      </div>

      <div className="mt-4">
        {loading ? (
          <div>Loading...</div>
        ) : (
          <table className="min-w-full bg-white">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left">Name</th>
                <th className="px-4 py-2 text-left">SKU</th>
                <th className="px-4 py-2 text-left">Category</th>
                <th className="px-4 py-2 text-left">Unit</th>
                <th className="px-4 py-2 text-right">Price (ETB)</th>
                <th className="px-4 py-2 text-right">Stock</th>
                <th className="px-4 py-2 text-right">Min</th>
                <th className="px-4 py-2 text-left">Status</th>
                <th className="px-4 py-2 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => {
                const low = p.currentStock <= p.minimumStock;
                return (
                  <tr key={p.id} className={low ? "bg-red-50" : ""}>
                    <td className="px-4 py-2">{p.name}</td>
                    <td className="px-4 py-2">{p.sku}</td>
                    <td className="px-4 py-2">{p.category}</td>
                    <td className="px-4 py-2">{p.unit}</td>
                    <td className="px-4 py-2 text-right">
                      {Number(p.sellingPrice).toFixed(2)}
                    </td>
                    <td className="px-4 py-2 text-right">{p.currentStock}</td>
                    <td className="px-4 py-2 text-right">{p.minimumStock}</td>
                    <td className="px-4 py-2">
                      {p.active ? "Active" : "Inactive"}
                    </td>
                    <td className="px-4 py-2">
                      <div className="flex gap-2">
                        <button
                          onClick={() => openEdit(p)}
                          className="text-sm px-2 py-1 bg-yellow-100 rounded"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => toggleActive(p)}
                          className="text-sm px-2 py-1 bg-gray-100 rounded"
                        >
                          Toggle
                        </button>
                        <button
                          onClick={() => doStockIn(p)}
                          className="text-sm px-2 py-1 bg-green-100 rounded"
                        >
                          Stock In
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {editing !== null && (
        <div className="fixed inset-0 bg-black/30 flex items-start justify-center p-6">
          <div className="bg-white rounded p-4 w-full max-w-lg">
            <h2 className="text-lg font-semibold">
              {editing.id ? "Edit" : "Add"} Product
            </h2>
            <div className="grid grid-cols-2 gap-3 mt-3">
              <input
                placeholder="Name"
                value={form.name || ""}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="border p-2 col-span-2"
              />
              <input
                placeholder="SKU"
                value={form.sku || ""}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                className="border p-2"
              />
              <input
                placeholder="Category"
                value={form.category || ""}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="border p-2"
              />
              <input
                placeholder="Unit"
                value={form.unit || ""}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                className="border p-2"
              />
              <input
                placeholder="Selling Price"
                type="number"
                value={form.sellingPrice || 0}
                onChange={(e) =>
                  setForm({ ...form, sellingPrice: Number(e.target.value) })
                }
                className="border p-2"
              />
              <input
                placeholder="Purchase Price"
                type="number"
                value={form.purchasePrice || 0}
                onChange={(e) =>
                  setForm({ ...form, purchasePrice: Number(e.target.value) })
                }
                className="border p-2"
              />
              <input
                placeholder="Current Stock"
                type="number"
                value={form.currentStock || 0}
                onChange={(e) =>
                  setForm({ ...form, currentStock: Number(e.target.value) })
                }
                className="border p-2"
              />
              <input
                placeholder="Minimum Stock"
                type="number"
                value={form.minimumStock || 0}
                onChange={(e) =>
                  setForm({ ...form, minimumStock: Number(e.target.value) })
                }
                className="border p-2"
              />
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={closeForm} className="px-3 py-2">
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
