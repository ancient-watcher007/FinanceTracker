
// ======================================
// FINANCETRACKER V1.0
// PROJECT 001
// ======================================

const STORAGE_KEY = "expenseTrackerTransactions";

let transactions = [];

let financeChart = null;
let categoryChart = null;

// 1. LOCAL DATE

function today() {

    const now = new Date();

    const year = now.getFullYear();

    const month = String(
        now.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        now.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;

}

// 2. LOAD DATA

function loadTransactions() {

    try {

        const saved = localStorage.getItem(STORAGE_KEY);

        if (saved) {

            const data = JSON.parse(saved);

            if (!Array.isArray(data)) {
                throw new Error("Invalid stored data");
            }

            transactions = data.filter(t =>
                t &&
                typeof t.description === "string" &&
                Number.isSafeInteger(t.amount) &&
                t.amount > 0 &&
                ["income", "expense"].includes(t.type)
            ).map(t => ({

                description: t.description,
                amount: t.amount,
                type: t.type,
                category: t.category || "Other",
                date: t.date || ""

            }));

        }

    } catch (error) {

        console.error(error);

        alert("Unable to load saved transactions.");

    }

}

// 3. SAVE DATA

function saveTransactions() {

    try {

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(transactions)
        );

    } catch (error) {

        console.error(error);

        alert("Changes could not be saved.");

    }

}

// 4. FORMAT CURRENCY

function formatMoney(amount) {

    return (amount / 100).toLocaleString("en-US", {

        style: "currency",
        currency: "USD"

    });

}

// 5. FILTER TRANSACTIONS

function getFilteredTransactions() {

    const month = document
        .getElementById("monthFilter").value;

    const search = document
        .getElementById("search")
        .value.toLowerCase().trim();

    return transactions.filter(t => {

        const matchesMonth =
            !month || t.date.startsWith(month);

        const matchesSearch =
            t.description.toLowerCase().includes(search) ||
            t.category.toLowerCase().includes(search);

        return matchesMonth && matchesSearch;

    });

}

// 6. CALCULATE FINANCIAL TOTALS

function calculateTotals(data) {

    let income = 0;
    let expenses = 0;

    data.forEach(t => {

        if (t.type === "income") {

            income += t.amount;

        } else {

            expenses += t.amount;

        }

    });

    return {

        income: income,
        expenses: expenses,
        balance: income - expenses

    };

}
// 6B. FINANCIAL HEALTH STATUS

function getFinancialHealth(income, balance) {

    // No income means the savings rate cannot be calculated.
    // Checking this first also prevents dividing by zero.

    if (income <= 0) {

        return {
            label: "Not Available",
            className: "health-na"
        };

    }

    // Compare using whole cents instead of decimals.
    // "balance / income >= 0.30" becomes
    // "balance * 100 >= income * 30", which avoids rounding errors.

    if (balance < 0) {

        return {
            label: "Overspending",
            className: "health-over"
        };

    }

    if (balance * 100 < income * 15) {

        return {
            label: "Needs Improvement",
            className: "health-improve"
        };

    }

    if (balance * 100 < income * 30) {

        return {
            label: "Healthy",
            className: "health-healthy"
        };

    }

    return {
        label: "Excellent",
        className: "health-excellent"
    };

}
// 7. UPDATE DASHBOARD

function updateDashboard(data) {

    const totals = calculateTotals(data);

    document.getElementById("totalIncome")
        .textContent = formatMoney(totals.income);

    document.getElementById("totalExpenses")
        .textContent = formatMoney(totals.expenses);

    document.getElementById("balance")
        .textContent = formatMoney(totals.balance);

    const savingsRate = totals.income > 0
        ? (totals.balance / totals.income) * 100
        : null;

        document.getElementById("savingsRate")
        .textContent = savingsRate === null
            ? "N/A"
            : savingsRate.toFixed(1) + "%";

    // FINANCIAL HEALTH INDICATOR

    const health = getFinancialHealth(
        totals.income,
        totals.balance
    );

    const badge = document.getElementById("financialHealth");

    badge.textContent = health.label;
    badge.className = "health-badge " + health.className;

}

// 8. ADD TRANSACTION

function addTransaction() {

    const description = document
        .getElementById("description").value.trim();

    const amountInput = document
        .getElementById("amount");

    const amount = Math.round(
        Number(amountInput.value) * 100
    );

    const type = document
        .getElementById("type").value;

    const category = document
        .getElementById("category").value;

    const date = document
        .getElementById("date").value;

    if (
        !description ||
        !Number.isSafeInteger(amount) ||
        amount <= 0 ||
        !amountInput.checkValidity() ||
        !date ||
        !["income", "expense"].includes(type)
    ) {

        alert("Please enter valid transaction details.");

        return;

    }

    transactions.push({

        description,
        amount,
        type,
        category,
        date

    });

    saveTransactions();

    document.getElementById("description").value = "";
    amountInput.value = "";

    refreshApplication();

}

// 9. DISPLAY TRANSACTION TABLE

function displayTransactions(data) {

    const list = document
        .getElementById("transactionList");

    list.textContent = "";

    data.forEach(t => {

        const row = document.createElement("tr");

        const values = [

            t.date || "Not recorded",
            t.description,
            t.category,
            t.type,
            formatMoney(t.amount)

        ];

        values.forEach((value, index) => {

            const cell = document.createElement("td");

            cell.textContent = value;

            if (index === 4) {

                cell.className = t.type;

            }

            row.appendChild(cell);

        });

        const actionCell = document.createElement("td");

        const button = document.createElement("button");

        button.textContent = "Delete";
        button.className = "delete-button";

        button.addEventListener("click", () => {

            deleteTransaction(t);

        });

        actionCell.appendChild(button);

        row.appendChild(actionCell);

        list.appendChild(row);

    });

}

// 10. DELETE TRANSACTION

function deleteTransaction(transaction) {

    if (!confirm("Delete this transaction?")) {
        return;
    }

    const index = transactions.indexOf(transaction);

    if (index !== -1) {

        transactions.splice(index, 1);

        saveTransactions();

        refreshApplication();

    }

}

// 11. CLEAR ALL TRANSACTIONS

function clearTransactions() {

    if (!confirm("Delete ALL records, including hidden records?")) {
        return;
    }

    transactions = [];

    saveTransactions();

    refreshApplication();

}

// 12. GENERATE FINANCIAL CHARTS

function updateCharts(data) {

    if (typeof Chart === "undefined") {

        console.warn("Chart.js could not be loaded.");

        return;

    }

    const totals = calculateTotals(data);

    if (financeChart) {
        financeChart.destroy();
    }

    if (categoryChart) {
        categoryChart.destroy();
    }

    // INCOME VS EXPENSES CHART

    financeChart = new Chart(

        document.getElementById("financeChart"),

        {

            type: "bar",

            data: {

                labels: ["Income", "Expenses"],

                datasets: [{

                    label: "Amount (USD)",

                    data: [
                        totals.income / 100,
                        totals.expenses / 100
                    ],

                    backgroundColor: [
                        "#16a34a",
                        "#dc2626"
                    ]

                }]

            },

            options: {

                responsive: true,

                plugins: {

                    legend: {
                        display: false
                    }

                },

                scales: {

                    y: {
                        beginAtZero: true
                    }

                }

            }

        }

    );

    // EXPENSE CATEGORY CHART

    const categories = new Map();

    data.forEach(t => {

        if (t.type === "expense") {

            const current =
                categories.get(t.category) || 0;

            categories.set(
                t.category,
                current + t.amount
            );

        }

    });

    categoryChart = new Chart(

        document.getElementById("categoryChart"),

        {

            type: "doughnut",

            data: {

                labels: Array.from(categories.keys()),

                datasets: [{

                    data: Array.from(
                        categories.values(),
                        amount => amount / 100
                    ),

                    backgroundColor: [

                        "#2563eb",
                        "#16a34a",
                        "#f59e0b",
                        "#dc2626",
                        "#8b5cf6",
                        "#14b8a6",
                        "#ec4899",
                        "#64748b",
                        "#f97316",
                        "#0891b2"

                    ]

                }]

            },

            options: {

                responsive: true,

                plugins: {

                    legend: {
                        position: "bottom"
                    }

                }

            }

        }

    );

}

// 13. CSV EXPORT

function escapeCSV(value) {

    let text = String(value);

    // Reduce spreadsheet formula injection risk.

    if (/^[\s]*[=+\-@]/.test(text)) {

        text = "'" + text;

    }

    return '"' + text.replace(/"/g, '""') + '"';

}

function exportCSV() {

    const data = getFilteredTransactions();

    if (data.length === 0) {

        alert("No transactions to export.");

        return;

    }

    const rows = [

        ["Date", "Description", "Category", "Type", "Amount"]

    ];

    data.forEach(t => {

        rows.push([

            t.date,
            t.description,
            t.category,
            t.type,
            (t.amount / 100).toFixed(2)

        ]);

    });

    const csv = rows.map(row =>

        row.map(escapeCSV).join(",")

    ).join("\r\n");

    const file = new Blob(

        ["\uFEFF", csv],

        { type: "text/csv;charset=utf-8;" }

    );

    const url = URL.createObjectURL(file);

    const link = document.createElement("a");

    link.href = url;

    link.download = "FinanceTracker-" + today() + ".csv";

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

}

// 14. REFRESH APPLICATION

function refreshApplication() {

    const filteredData = getFilteredTransactions();

    updateDashboard(filteredData);

    displayTransactions(filteredData);

    updateCharts(filteredData);

}

// 15. EVENT LISTENERS

document.getElementById("addTransaction")
    .addEventListener("click", addTransaction);

document.getElementById("clearTransactions")
    .addEventListener("click", clearTransactions);

document.getElementById("exportCSV")
    .addEventListener("click", exportCSV);

document.getElementById("monthFilter")
    .addEventListener("change", refreshApplication);

document.getElementById("search")
    .addEventListener("input", refreshApplication);

document.getElementById("showAll")
    .addEventListener("click", () => {

        document.getElementById("monthFilter").value = "";

        refreshApplication();

    });

// 16. START APPLICATION

document.getElementById("date").value = today();

loadTransactions();

refreshApplication();