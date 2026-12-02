'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function line(name, sku, hsn, price, qty, gstRate) {
  return { name, sku, hsn, price, qty, gstRate };
}

const cases = [
  {
    name: 'CURRENT BEHAVIOUR: order #1001 mixed 5% and 18% lines without a coupon',
    order: {
      id: 1001,
      coupon: '',
      items: [
        line('Assam CTC Masala Chai 250g', 'BEV-001', '0902', 140, 2, 18),
        line('Unpolished Toor Dal 1kg', 'GRN-002', '0713', 165, 2, 5)
      ]
    },
    invoice: { subtotal: 610, discount: 0, tax: 66.9, cgst: 33.45, sgst: 33.45, total: 676.9,
      rows: [{ gstPercent: 18, lineTax: 50.4 }, { gstPercent: 5, lineTax: 16.5 }] },
    pricing: { subtotal: 610, discount: 0, tax: 66.9, total: 676.9 }
  },
  {
    name: 'CURRENT BEHAVIOUR: order #1002 SAVE10 discount is applied before tax',
    order: {
      id: 1002,
      coupon: 'SAVE10',
      items: [
        line('Indrayani Basmati Rice 5kg', 'GRN-001', '1006', 640, 1, 5),
        line('Cold-Pressed Sunflower Oil 1L', 'OIL-001', '1512', 190, 2, 5)
      ]
    },
    invoice: { subtotal: 1020, discount: 102, tax: 45.9, cgst: 22.95, sgst: 22.95, total: 963.9,
      rows: [{ gstPercent: 5, lineTax: 28.8 }, { gstPercent: 5, lineTax: 17.1 }] },
    pricing: { subtotal: 1020, discount: 102, tax: 45.9, total: 963.9 }
  },
  {
    name: 'CURRENT BEHAVIOUR: order #1004 SAVE10 applies the ₹150 discount cap before tax',
    order: {
      id: 1004,
      coupon: 'SAVE10',
      items: [line('Cold-Pressed Groundnut Oil 5L', 'OIL-002', '1508', 1120, 2, 5)]
    },
    invoice: { subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5,
      rows: [{ gstPercent: 5, lineTax: 104.5 }] },
    pricing: { subtotal: 2240, discount: 150, tax: 104.5, total: 2194.5 }
  },
  {
    name: 'CURRENT BEHAVIOUR: order #1008 all 18% lines without a coupon',
    order: {
      id: 1008,
      coupon: '',
      items: [
        line('Assam CTC Masala Chai 250g', 'BEV-001', '0902', 140, 1, 18),
        line('Kokum Sherbet Concentrate 750ml', 'BEV-003', '2106', 180, 2, 18)
      ]
    },
    invoice: { subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590,
      rows: [{ gstPercent: 18, lineTax: 25.2 }, { gstPercent: 18, lineTax: 64.8 }] },
    pricing: { subtotal: 500, discount: 0, tax: 90, total: 590 }
  }
];

for (const scenario of cases) {
  test(scenario.name, () => {
    const invoiceFigures = invoice.computeInvoiceFigures(scenario.order);
    const pricingFigures = pricing.computeTotals(scenario.order.items, scenario.order.coupon);

    assert.deepEqual({
      subtotal: invoiceFigures.subtotal,
      discount: invoiceFigures.discount,
      tax: invoiceFigures.tax,
      cgst: invoiceFigures.cgst,
      sgst: invoiceFigures.sgst,
      total: invoiceFigures.total,
      rows: invoiceFigures.rows.map(({ gstPercent, lineTax }) => ({ gstPercent, lineTax }))
    }, scenario.invoice);
    assert.deepEqual({
      subtotal: pricingFigures.subtotal,
      discount: pricingFigures.discount,
      tax: pricingFigures.tax,
      total: pricingFigures.total
    }, scenario.pricing);
  });
}

test('invoice matches checkout totals and per-line GST after the capped coupon discount', () => {
  for (const scenario of cases) {
    const storedOrder = {
      ...scenario.order,
      items: scenario.order.items.map(({ gstRate, ...item }) => item)
    };
    const invoiceFigures = invoice.computeInvoiceFigures(storedOrder);
    const pricingFigures = pricing.computeTotals(storedOrder.items, storedOrder.coupon);

    assert.deepEqual({
      subtotal: invoiceFigures.subtotal,
      discount: invoiceFigures.discount,
      tax: invoiceFigures.tax,
      cgst: invoiceFigures.cgst,
      sgst: invoiceFigures.sgst,
      total: invoiceFigures.total,
      lines: invoiceFigures.rows.map(({ gstPercent, lineDiscount, taxable, lineTax }) => ({
        gstPercent,
        discount: lineDiscount,
        taxable,
        tax: lineTax
      }))
    }, {
      subtotal: pricingFigures.subtotal,
      discount: pricingFigures.discount,
      tax: pricingFigures.tax,
      cgst: pricingFigures.cgst,
      sgst: pricingFigures.sgst,
      total: pricingFigures.total,
      lines: pricingFigures.lines.map(({ gstPercent, discount, taxable, tax }) => ({
        gstPercent,
        discount,
        taxable,
        tax
      }))
    });

    if (scenario.order.id === 1004) {
      const html = invoice.render(storedOrder);
      assert.match(html, /<th class="r">Discount<\/th>/);
      assert.match(html, /<th class="r">Taxable<\/th>/);
      assert.match(html, /<td>1508<\/td>/);
      assert.match(html, /₹150\.00/);
      assert.match(html, /₹2090\.00/);
      assert.match(html, /₹104\.50/);
      assert.match(html, /₹2194\.50/);
    }
  }
});
