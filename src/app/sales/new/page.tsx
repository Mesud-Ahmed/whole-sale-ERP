"use client";
import React, { useEffect, useMemo, useState } from "react";

type Product = {
  id: number;
  name: string;
  sku?: string;
  sellingPrice: number;
  currentStock: number;
};
type Customer = { id: number; name: string };

export default function NewSalePage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<any[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<
    number | "walkin" | null
  >("walkin");
  const [paidAmount, setPaidAmount] = useState(0);
  const [method, setMethod] = useState("CASH");
  const [status, setStatus] = useState("PAID");
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState<any>(null);

  useEffect(() => {
    fetchCustomers();
    fetchProducts();
  }, []);

  async function fetchCustomers() {
    const res = await fetch("/api/customers");
    setCustomers(await res.json());
  }

  async function fetchProducts(q = "") {
    const url = "/api/products" + (q ? "?search=" + encodeURIComponent(q) : "");
    const res = await fetch(url);
    setProducts(await res.json());
  }

  function addToCart(p: Product) {
    const exists = cart.find((c) => c.productId === p.id);
    if (exists) {
      // increment qty if stock allows
      updateQty(p.id, exists.quantity + 1);
      return;
    }
    setCart([
      ...cart,
      {
        productId: p.id,
        name: p.name,
        unitPrice: p.sellingPrice,
        quantity: 1,
        stock: p.currentStock,
      },
    ]);
  }

  function updateQty(pid: number, qty: number) {
    const prod = products.find((p) => p.id === pid);
    if (!prod) return;
    if (qty > prod.currentStock) {
      alert("Not enough stock");
      return;
    }
    setCart(
      cart.map((c) =>
        c.productId === pid
          ? { ...c, quantity: qty, subtotal: c.unitPrice * qty }
          : c,
      ),
    );
  }

  const total = useMemo(
    () =>
      cart.reduce((s, c) => s + Number(c.unitPrice) * Number(c.quantity), 0),
    [cart],
  );
  const outstanding = Math.max(0, total - Number(paidAmount || 0));

  useEffect(() => {
    // auto-set status
    if (paidAmount >= total) setStatus("PAID");
    else if (paidAmount > 0) setStatus("PARTIAL");
    else setStatus("CREDIT");
  }, [paidAmount, total]);

  async function saveSale() {
    if (cart.length === 0) {
      alert("Cart is empty");
      return;
    }
    if (selectedCustomer === null) {
      alert("Select customer or Walk-in");
      return;
    }

    setSaving(true);
    const payload = {
      customerId: selectedCustomer === "walkin" ? null : selectedCustomer,
      items: cart.map((c) => ({
        productId: c.productId,
        quantity: c.quantity,
        unitPrice: c.unitPrice,
      })),
      paidAmount: Number(paidAmount),
      method,
      paymentStatus: status,
    };

    const res = await fetch("/api/sales", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    setSaving(false);
    if (!res.ok) {
      alert(json.error || "Failed");
      return;
    }
    setSuccess(json);
    // clear cart for cashier
    setCart([]);
    setPaidAmount(0);
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold">New Sale</h1>
      <div className="mt-4 grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1 bg-white p-4 rounded shadow">
          <div>
            <label className="block text-sm text-gray-600">Customer</label>
            <select
              value={selectedCustomer as any}
              onChange={(e) =>
                setSelectedCustomer(
                  e.target.value === "walkin"
                    ? "walkin"
                    : Number(e.target.value),
                )
              }
              className="w-full border p-2 mt-1"
            >
              <option value={"walkin"}>Walk-in Customer</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-4">
            <label className="block text-sm text-gray-600">
              Search Products
            </label>
            <div className="flex gap-2 mt-1">
              <input
                placeholder="Search"
                onChange={(e) => setSearch(e.target.value)}
                className="border p-2 flex-1"
              />
              <button
                onClick={() => fetchProducts(search)}
                className="px-3 py-2 bg-gray-200 rounded"
              >
                Search
              </button>
            </div>
            <div className="mt-2 max-h-60 overflow-y-auto">
              {products.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between border-b py-2"
                >
                  <div>
                    <div className="font-medium">{p.name}</div>
                    <div className="text-xs text-gray-500">
                      ETB {Number(p.sellingPrice).toFixed(2)} — Stock:{" "}
                      {p.currentStock}
                    </div>
                  </div>
                  <div>
                    <button
                      onClick={() => addToCart(p)}
                      className="px-2 py-1 bg-blue-600 text-white rounded"
                    >
                      Add
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 bg-white p-4 rounded shadow">
          <h2 className="font-semibold mb-2">Cart</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left">Product</th>
                  <th className="px-3 py-2 text-right">Unit Price</th>
                  <th className="px-3 py-2 text-right">Qty</th>
                  <th className="px-3 py-2 text-right">Subtotal</th>
                  <th className="px-3 py-2"> </th>
                </tr>
              </thead>
              <tbody>
                {cart.map((c) => (
                  <tr
                    key={c.productId}
                    className={c.quantity > c.stock ? "bg-red-50" : ""}
                  >
                    <td className="px-3 py-2">{c.name}</td>
                    <td className="px-3 py-2 text-right">
                      ETB {Number(c.unitPrice).toFixed(2)}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <input
                        type="number"
                        value={c.quantity}
                        min={1}
                        max={c.stock}
                        onChange={(e) =>
                          updateQty(c.productId, Number(e.target.value))
                        }
                        className="w-20 border p-1"
                      />
                    </td>
                    <td className="px-3 py-2 text-right">
                      ETB{" "}
                      {(Number(c.unitPrice) * Number(c.quantity)).toFixed(2)}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button
                        onClick={() =>
                          setCart(
                            cart.filter((x) => x.productId !== c.productId),
                          )
                        }
                        className="px-2 py-1 bg-gray-100 rounded"
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex justify-end items-center gap-4">
            <div className="text-right">
              <div className="text-sm text-gray-500">Total</div>
              <div className="text-2xl font-semibold">
                ETB {total.toFixed(2)}
              </div>
            </div>
            <div className="w-64">
              <label className="block text-sm text-gray-600">
                Amount Paid (ETB)
              </label>
              <input
                type="number"
                value={paidAmount}
                onChange={(e) => setPaidAmount(Number(e.target.value))}
                className="w-full border p-2 mt-1"
              />
              <label className="block text-sm text-gray-600 mt-2">
                Payment Method
              </label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className="w-full border p-2 mt-1"
              >
                <option value="CASH">Cash</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
                <option value="TELEBIRR">Telebirr</option>
                <option value="OTHER">Other</option>
              </select>
              <label className="block text-sm text-gray-600 mt-2">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full border p-2 mt-1"
              >
                <option value="PAID">Paid</option>
                <option value="PARTIAL">Partial</option>
                <option value="CREDIT">Credit</option>
              </select>
            </div>
            <div className="text-right">
              <div className="text-sm text-gray-500">Outstanding</div>
              <div className="text-xl font-semibold">
                ETB {outstanding.toFixed(2)}
              </div>
              <div className="mt-2">
                <button
                  onClick={saveSale}
                  disabled={saving}
                  className="px-4 py-2 bg-green-600 text-white rounded"
                >
                  Save Sale
                </button>
              </div>
            </div>
          </div>

          {success && (
            <div className="mt-4 bg-green-50 border border-green-200 p-3 rounded">
              <div className="font-semibold">Sale saved successfully</div>
              <div className="text-sm">Sale ID: {success.sale.id}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
