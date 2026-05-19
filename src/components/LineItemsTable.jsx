import React from "react";

export default function LineItemsTable({
  items,
  onAddItem,
  onRemoveItem,
  onUpdateItem,
  onFillItem,
  onOpenItemModal,
  calculateLineItem,
  formatCurrency,
}) {
  return (
    <section className="rounded-xl bg-surface-container-low p-1">
      <div className="overflow-hidden rounded-lg bg-white shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border px-6 py-5">
          <div>
            <h2 className="text-base font-black tracking-tight text-primary">Line Items</h2>
            <p className="mt-1 text-sm text-gray-500">Add goods or services, apply discounts, and verify GST totals.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onAddItem}
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-bold text-primary shadow-sm hover:bg-gray-50"
            >
              <span className="material-symbols-outlined text-lg">add_circle</span>
              Add Row
            </button>
            <button
              type="button"
              onClick={() => onOpenItemModal()}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-black/10 hover:scale-[1.01] transition-transform"
            >
              <span className="material-symbols-outlined text-lg">add</span>
              Create Item
            </button>
          </div>
        </div>

        <div className="overflow-x-auto bg-surface-container-lowest/60 p-2">
          <table className="min-w-[1200px] w-full border-separate border-spacing-y-2 text-left [&_tbody_tr>td]:bg-white [&_tbody_tr>td:first-child]:rounded-l-2xl [&_tbody_tr>td:last-child]:rounded-r-2xl [&_tbody_tr]:transition [&_tbody_tr]:duration-150 [&_tbody_tr:hover>td]:bg-surface-container-lowest/70">
            <thead>
              <tr className="sticky top-0 z-10 bg-surface-container-low text-[11px] font-extrabold uppercase tracking-wider text-gray-500">
                <th className="px-6 py-3 w-[200px]">Item</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">HSN/SAC</th>
                <th className="px-4 py-3">Qty</th>
                <th className="px-4 py-3">UQC</th>
                <th className="px-4 py-3">Rate</th>
                <th className="px-4 py-3">GST</th>
                <th className="px-4 py-3">Disc</th>
                <th className="px-4 py-3">Gross</th>
                <th className="px-4 py-3">Taxable</th>
                <th className="px-6 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Remove</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => {
                const computed = calculateLineItem(item);
                return (
                  <tr
                    key={index}
                    className="group"
                  >
                    <td className="px-6 py-3 min-w-[250px]">
                      <input
                        value={item.itemName}
                        list="catalog-items"
                        onChange={(e) =>
                          onFillItem
                            ? onFillItem(index, e.target.value)
                            : onUpdateItem(index, "itemName", e.target.value)
                        }
                        className="w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm font-semibold outline-none focus:ring-2 focus:ring-primary/15"
                        placeholder="Search or enter item name"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={item.isService ? "Y" : "N"}
                        onChange={(e) => onUpdateItem(index, "isService", e.target.value === "Y")}
                        className="rounded-xl border border-border bg-white px-3 py-2.5 text-sm font-semibold outline-none focus:ring-2 focus:ring-primary/15"
                      >
                        <option value="N">Goods</option>
                        <option value="Y">Service</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <input
                        list="hsn-sac-codes"
                        value={item.hsnSac}
                        onChange={(e) => onUpdateItem(index, "hsnSac", e.target.value)}
                        className="w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm font-semibold outline-none focus:ring-2 focus:ring-primary/15"
                        placeholder="HSN/SAC"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        value={item.quantity}
                        onChange={(e) =>
                          onUpdateItem(index, "quantity", e.target.value)
                        }
                        className="w-24 rounded-xl border border-border bg-white px-3 py-2.5 text-sm font-semibold outline-none focus:ring-2 focus:ring-primary/15"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        list="einvoice-units"
                        value={item.unit}
                        onChange={(e) => onUpdateItem(index, "unit", e.target.value.toUpperCase())}
                        className="w-24 rounded-xl border border-border bg-white px-3 py-2.5 text-sm font-semibold uppercase outline-none focus:ring-2 focus:ring-primary/15"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        value={item.price}
                        onChange={(e) => onUpdateItem(index, "price", e.target.value)}
                        className="w-32 rounded-xl border border-border bg-white px-3 py-2.5 text-sm font-semibold outline-none focus:ring-2 focus:ring-primary/15"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={item.taxRate}
                        onChange={(e) =>
                          onUpdateItem(index, "taxRate", e.target.value)
                        }
                        className="rounded-xl border border-border bg-white px-3 py-2.5 text-sm font-semibold outline-none focus:ring-2 focus:ring-primary/15"
                      >
                        <option value={18}>18% GST</option>
                        <option value={12}>12% GST</option>
                        <option value={5}>5% GST</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        value={item.discount}
                        onChange={(e) =>
                          onUpdateItem(index, "discount", e.target.value)
                        }
                        className="w-24 rounded-xl border border-border bg-white px-3 py-2.5 text-sm font-semibold outline-none focus:ring-2 focus:ring-primary/15"
                      />
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-gray-700">
                      {formatCurrency(Number(item.quantity || 0) * Number(item.price || 0))}
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-primary">
                      {formatCurrency(computed.taxableValue)}
                    </td>
                    <td className="px-6 py-3 text-right text-primary font-black">
                      {formatCurrency(computed.totalAmount)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onRemoveItem(index)}
                        className="inline-flex items-center justify-center rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-black text-red-700 hover:bg-red-100"
                        aria-label={`Remove item ${index + 1}`}
                      >
                        <span className="material-symbols-outlined text-base">delete</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
              <tr>
                <td colSpan="12" className="px-6 py-4 bg-surface-container-lowest">
                  <button
                    type="button"
                    onClick={onAddItem}
                    className="inline-flex items-center gap-2 rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-bold text-primary shadow-sm hover:bg-gray-50"
                  >
                    <span className="material-symbols-outlined text-lg">add_circle</span>
                    Add Another Item
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
