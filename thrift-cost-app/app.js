/**
 * Bale Cost Allocation & Profit Analysis — compatible with Design 1 & 2
 * NRV / Relative Sales Value: Allocation = (Grade sales value / Total NRV) × Bale cost
 * Unit cost = (Selling price per unit / Total NRV) × Bale cost
 */

const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => el.querySelectorAll(sel);

const balePriceEl = $('#balePrice');
const totalItemsEl = $('#totalItems');
const gradeTable = $('#gradeTable');
const totalRevenueEl = $('#totalRevenue');
const rentEl = $('#rent');
const utilityEl = $('#utility');
const unsoldEl = $('#unsold');
const potentialRevenueEl = $('#potentialRevenue');
const baleCostDisplayEl = $('#baleCostDisplay');
const grossProfitEl = $('#grossProfit');
const totalExpensesEl = $('#totalExpenses');
const netProfitEl = $('#netProfit');

const CHART_COLORS = {
  gradeA: '#94a3b8',
  gradeB: '#3b82f6',
  gradeC: '#22c55e',
  profit: '#22c55e',
  expenses: '#3b82f6',
  net: '#d97706',
};

let chartAllocation = null;
let chartProfit = null;

function getGradeRows() {
  return $$('tbody tr[data-grade]', gradeTable);
}

function getInputs() {
  const balePrice = Number(balePriceEl.value) || 0;
  const totalItems = Number(totalItemsEl.value) || 0;
  const grades = [];
  getGradeRows().forEach((row) => {
    const grade = row.getAttribute('data-grade') || '?';
    const qty = Number($('[data-qty]', row).value) || 0;
    const price = Number($('[data-price]', row).value) || 0;
    grades.push({ grade, qty, price, totalValue: qty * price });
  });
  const totalNRV = grades.reduce((sum, g) => sum + g.totalValue, 0);
  return { balePrice, totalItems, grades, totalNRV };
}

function runCalculations() {
  const { balePrice, totalItems, grades, totalNRV } = getInputs();

  if (totalNRV <= 0) {
    $$('[data-alloc]', gradeTable).forEach((cell) => { cell.textContent = '—'; });
    totalRevenueEl.textContent = '—';
    potentialRevenueEl.textContent = '—';
    baleCostDisplayEl.textContent = '—';
    grossProfitEl.textContent = '—';
    totalExpensesEl.textContent = '—';
    netProfitEl.textContent = '—';
    updateCharts(null);
    return { grades: [], totalNRV: 0, balePrice: 0 };
  }

  const allocations = grades.map((g) => {
    const allocation = (g.totalValue / totalNRV) * balePrice;
    const pct = totalNRV ? (g.totalValue / totalNRV) * 100 : 0;
    const unitCost = (g.price / totalNRV) * balePrice;
    return {
      grade: g.grade,
      allocation: Math.round(allocation * 100) / 100,
      pct: Math.round(pct * 100) / 100,
      unitCost: Math.round(unitCost * 100) / 100,
      qty: g.qty,
      totalValue: g.totalValue,
    };
  });

  const rent = Number(rentEl.value) || 0;
  const utility = Number(utilityEl.value) || 0;
  const unsold = Number(unsoldEl.value) || 0;
  const totalExpenses = rent + utility + unsold;
  const grossProfit = totalNRV - balePrice;
  const netProfit = grossProfit - totalExpenses;

  $$('[data-alloc]', gradeTable).forEach((cell, i) => {
    cell.textContent = allocations[i] ? formatNum(allocations[i].allocation) : '—';
  });

  totalRevenueEl.textContent = formatNum(totalNRV);
  potentialRevenueEl.textContent = formatNum(totalNRV);
  baleCostDisplayEl.textContent = `(₱${formatNum(balePrice)})`;
  grossProfitEl.textContent = `₱${formatNum(grossProfit)}`;
  totalExpensesEl.textContent = `₱${formatNum(totalExpenses)}`;
  netProfitEl.textContent = `₱${formatNum(netProfit)}`;

  updateCharts({
    allocations,
    totalNRV,
    balePrice,
    grossProfit,
    totalExpenses,
    netProfit,
  });

  return {
    grades,
    allocations,
    totalNRV,
    balePrice,
    rent,
    utility,
    unsold,
    totalExpenses,
    grossProfit,
    netProfit,
  };
}

function updateCharts(data) {
  if (!window.Chart) return;

  if (chartAllocation) chartAllocation.destroy();
  if (chartProfit) chartProfit.destroy();

  if (!data) {
    chartAllocation = null;
    chartProfit = null;
    return;
  }

  const ctxAlloc = $('#chartAllocation');
  const ctxProfit = $('#chartProfit');
  if (!ctxAlloc || !ctxProfit) return;

  chartAllocation = new Chart(ctxAlloc, {
    type: 'pie',
    data: {
      labels: data.allocations.map((a) => `Class ${a.grade} (${a.pct}%)`),
      datasets: [{
        data: data.allocations.map((a) => a.allocation),
        backgroundColor: [CHART_COLORS.gradeA, CHART_COLORS.gradeB, CHART_COLORS.gradeC],
        borderWidth: 1,
        borderColor: '#fff',
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom' },
      },
    },
  });

  chartProfit = new Chart(ctxProfit, {
    type: 'bar',
    data: {
      labels: ['Gross profit', 'Expenses', 'Net profit'],
      datasets: [{
        label: '₱',
        data: [data.grossProfit, data.totalExpenses, data.netProfit],
        backgroundColor: [CHART_COLORS.profit, CHART_COLORS.expenses, CHART_COLORS.net],
        borderWidth: 0,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: { beginAtZero: true },
      },
      plugins: {
        legend: { display: false },
      },
    },
  });
}

function formatNum(n) {
  if (typeof n !== 'number' || Number.isNaN(n)) return '—';
  return n.toLocaleString('en-PH', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

function exportToExcel() {
  const data = runCalculations();
  if (!data.grades || data.grades.length === 0) {
    alert('Enter at least one grade with quantity and selling price.');
    return;
  }

  const wb = XLSX.utils.book_new();
  const wsData = [];

  wsData.push(['Bale Cost Allocation & Profit Analysis System — For Thrift Stores']);
  wsData.push([]);

  wsData.push(['Bale information']);
  wsData.push(['Bale cost (₱)', data.balePrice]);
  wsData.push(['Total items', data.totalItems || '']);
  wsData.push([]);

  wsData.push(['Item distribution']);
  wsData.push(['Grade', 'Quantity', 'Selling price (₱)', 'Allocation cost (₱)']);
  data.grades.forEach((g, i) => {
    const alloc = data.allocations[i];
    wsData.push([`Class ${g.grade}`, g.qty, g.price, alloc ? alloc.allocation : '']);
  });
  wsData.push(['', '', 'Total revenue', data.totalNRV]);
  wsData.push([]);

  wsData.push(['Profit summary']);
  wsData.push(['Potential revenue', data.totalNRV]);
  wsData.push(['Total bale cost', data.balePrice]);
  wsData.push(['Gross profit', data.grossProfit]);
  wsData.push([]);

  wsData.push(['Expenses & net profit']);
  wsData.push(['Rent (₱)', data.rent]);
  wsData.push(['Utilities (₱)', data.utility]);
  wsData.push(['Unsold items (₱)', data.unsold]);
  wsData.push(['Total expenses', data.totalExpenses]);
  wsData.push(['Net profit', data.netProfit]);

  const ws = XLSX.utils.aoa_to_sheet(wsData);
  ws['!cols'] = [{ wch: 22 }, { wch: 14 }, { wch: 18 }, { wch: 18 }];
  XLSX.utils.book_append_sheet(wb, ws, 'Cost Allocation');
  const fileName = `Thrift_Cost_Allocation_${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(wb, fileName);
}

function generatePdf() {
  runCalculations();
  window.print();
}

[balePriceEl, totalItemsEl, rentEl, utilityEl, unsoldEl].forEach((el) => {
  el.addEventListener('input', runCalculations);
});
getGradeRows().forEach((row) => {
  $$('input', row).forEach((input) => input.addEventListener('input', runCalculations));
});

$('#btnCalculate').addEventListener('click', runCalculations);
$('#exportExcel').addEventListener('click', exportToExcel);
$('#generatePdf').addEventListener('click', generatePdf);

runCalculations();
