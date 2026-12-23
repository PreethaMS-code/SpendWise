// ======================================
// DISPLAY TODAY'S DATE
// ======================================

function displayTodayDate() {

    const today = new Date();

    const options = {
        weekday: "long",
        day: "2-digit",
        month: "long",
        year: "numeric"
    };

    document.getElementById("todayDate").textContent =
        today.toLocaleDateString("en-IN", options);
}

displayTodayDate();

// ======================================
// FIREBASE CONNECTION
// ======================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import {
    getAuth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    updateProfile,
    sendEmailVerification,
    reload,
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import {
    getFirestore,
    collection,
    doc,
    setDoc,
    getDocs,
    getDoc,
    deleteDoc
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";


const firebaseConfig = {
    apiKey: "AIzaSyDIWi7wcanxJ2ro2b-W1X0HhhOPU3ny-Q0",
    authDomain: "spendwise-fd460.firebaseapp.com",
    projectId: "spendwise-fd460",
    storageBucket: "spendwise-fd460.firebasestorage.app",
    messagingSenderId: "801011397223",
    appId: "1:801011397223:web:2768cd44fe71086e471ac2"
};

const app = initializeApp(firebaseConfig);

const auth = getAuth(app);
let isRegistering = false;
const db = getFirestore(app);
// ======================================
// SPENDWISE TOAST NOTIFICATION FUNCTION
// ======================================

function showToast(message, type = "info") {

    let container = document.querySelector(".toast-container");

    if (!container) {
        container = document.createElement("div");
        container.className = "toast-container";
        document.body.appendChild(container);
    }

    const toast = document.createElement("div");

    toast.className = "toast " + type;
    toast.textContent = message;

    container.appendChild(toast);

    setTimeout(() => {
        toast.remove();

        if (container.children.length === 0) {
            container.remove();
        }
    }, 3500);
}

// ======================================
// USER AUTHENTICATION
// ======================================

// Switch from Registration to Login page
document.getElementById("showLogin").addEventListener("click", function() {
    document.getElementById("registerPage").style.display = "none";
    document.getElementById("loginPage").style.display = "block";
});

// Registration


// ======================================
// REGISTRATION
// ======================================

document.getElementById("registerForm")
.addEventListener("submit", async function(event) {

    event.preventDefault();

    const name = document.getElementById("registerName").value.trim();
    const email = document.getElementById("registerEmail")
        .value.trim().toLowerCase();
    const password = document.getElementById("registerPassword").value;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showToast("Please enter a valid email address.", "error");
        return;
    }

    try {
        isRegistering = true;

        const userCredential = await createUserWithEmailAndPassword(
            auth,
            email,
            password
        );

        await updateProfile(userCredential.user, {
            displayName: name
        });

        await sendEmailVerification(userCredential.user);

        await signOut(auth);
        isRegistering = false;

        showToast("Verification email sent! Please check your inbox and verify your email before logging in.", "info");

    } catch (error) {
        isRegistering = false;

        if (error.code === "auth/email-already-in-use") {
            showToast("This email is already registered. Please log in.", "error");
        } else {
            showToast(error.message, "error");
        }
    }
});

// ======================================
// LOGIN
// ======================================

const loginForm = document.getElementById("loginForm");
const loginButton = loginForm.querySelector('button[type="submit"]');

let isLoggingIn = false;

loginForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    // Prevent multiple submissions
    if (isLoggingIn) {
        return;
    }

    isLoggingIn = true;
    loginButton.disabled = true;
    loginButton.textContent = "Logging in...";

    const email = document.getElementById("loginEmail")
        .value.trim().toLowerCase();

    const password = document.getElementById("loginPassword").value;

    try {

        const userCredential = await signInWithEmailAndPassword(
            auth,
            email,
            password
        );

        await reload(userCredential.user);
        await userCredential.user.getIdToken(true);

        if (!userCredential.user.emailVerified) {

            await sendEmailVerification(userCredential.user);
            await signOut(auth);

            showToast(
                "A new verification email has been sent. Please open the latest email and verify your account.",
                "info"
            );

            return;
        }

        showToast("Login successful!", "success");

    } catch (error) {

        showToast(error.message, "error");

    } finally {

        isLoggingIn = false;
        loginButton.disabled = false;
        loginButton.textContent = "Login";

    }

});

// Logout
// ======================================
// LOGOUT WITH DATA PRESERVATION
// ======================================

document.getElementById("logoutButton").addEventListener("click", async function() {

    const preserveData = confirm(
        "Do you want to preserve your SpendWise data?"
    );

    const verify = confirm(
        preserveData
            ? "Are you sure you want to preserve your data and log out?"
            : "Are you sure you want to delete all your saved data and log out?"
    );

    if (!verify) {
        showToast("Logout cancelled.", "info");
        return;
    }

    try {
        
        if (preserveData) {

    const oldExpenses = JSON.parse(
        localStorage.getItem("spendwiseExpenses") || "[]"
    );

    for (const expense of oldExpenses) {
        await setDoc(
            doc(db, "users", auth.currentUser.uid, "expenses", expense.id),
            expense,
            { merge: true }
        );
    }

const storedBudgets = JSON.parse(
    localStorage.getItem("spendwiseBudgets") || "[]"
);

const oldBudgets = Array.isArray(storedBudgets)
    ? storedBudgets
    : Object.values(storedBudgets);

for (const budget of oldBudgets) {

    if (!budget || !budget.monthKey) {
        continue;
    }

    await setDoc(
        doc(
            db,
            "users",
            auth.currentUser.uid,
            "budgets",
            budget.monthKey
        ),
        budget,
        { merge: true }
    );

}

}
        if (!preserveData) {

            const user = auth.currentUser;

            const expensesRef = collection(
                db, "users", user.uid, "expenses"
            );

            const snapshot = await getDocs(expensesRef);

            for (const expenseDoc of snapshot.docs) {
                await deleteDoc(expenseDoc.ref);
            }

            const budgetsRef = collection(
    db,
    "users",
    user.uid,
    "budgets"
);

const budgetsSnapshot = await getDocs(budgetsRef);

for (const budgetDoc of budgetsSnapshot.docs) {
    await deleteDoc(budgetDoc.ref);
}
        }

        localStorage.removeItem("spendwiseExpenses");
        localStorage.removeItem("spendwiseBudgets");
        await setDoc(
    doc(db, "users", auth.currentUser.uid, "settings", "dataStatus"),
    {
        preservationDeclined: !preserveData
    }
);
        await signOut(auth);

        showToast(
    preserveData
        ? "Your data has been preserved successfully!"
        : "Your data has been deleted successfully!",
    "success"
);

    } catch (error) {
        console.error("Logout error:", error);
        showToast("Something went wrong. Please try again.", "error");
    }

});

// Check login status

onAuthStateChanged(auth, async function(user) {

    if (user) {

        if (isRegistering) {
            return;
        }

        await reload(user);
        console.log("Auth listener email:", user.email);
console.log("Auth listener verified:", user.emailVerified);

        if (!user.emailVerified) {
            await signOut(auth);
            document.body.classList.remove("logged-in");
            showToast("Please verify your email before accessing SpendWise.", "warning");
            return;
        }

        console.log("Firebase User ID:", user.uid);
        document.body.classList.add("logged-in");
        document.getElementById("userGreeting").textContent =
    "Hello, " + (user.displayName || "User") + "!";

        try {
            await loadUserData(user);
        } catch (error) {
            console.error("Error loading user data:", error);
            showToast("Unable to load your data. Please try again.", "error");
        }

    } else {
        document.body.classList.remove("logged-in");

        expenses = [];
        budgets = {};
        budgetHistory = [];

        document.getElementById("registerPage").style.display = "block";
        document.getElementById("loginPage").style.display = "none";
    }

});


// ======================================
// SPENDWISE - PERSONAL EXPENSE TRACKER
// ======================================

// Get HTML elements
const expenseForm = document.getElementById("expenseForm");
const amountInput = document.getElementById("amount");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");
const descriptionInput = document.getElementById("description");

const dailyTotal = document.getElementById("dailyTotal");
const weeklyTotal = document.getElementById("weeklyTotal");
const monthlyTotal = document.getElementById("monthlyTotal");
const yearlyTotal = document.getElementById("yearlyTotal");

const expenseList = document.getElementById("expenseList");
const searchDate = document.getElementById("searchDate");
const searchMonth = document.getElementById("searchMonth");

const searchButton = document.getElementById("searchButton");
const clearSearch = document.getElementById("clearSearch");
const themeToggle = document.getElementById("themeToggle");

// Store expenses in browser storage
let expenses = JSON.parse(localStorage.getItem("spendwiseExpenses")) || [];

// Currency formatter
function formatMoney(amount) {
    return "₹" + Number(amount).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

// Get today's date in local time
function getToday() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

// Convert YYYY-MM-DD into a local Date
function parseDate(dateString) {
    const parts = dateString.split("-").map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2]);
}

// Save expenses
function saveExpenses() {
    localStorage.setItem("spendwiseExpenses", JSON.stringify(expenses));
}

// Calculate total for a given list
function calculateTotal(list) {
    return list.reduce((total, expense) => {
        return total + Number(expense.amount);
    }, 0);
}

// Check whether a date is in the current week (Monday to Sunday)
function isThisWeek(dateString) {
    const expenseDate = parseDate(dateString);
    const today = new Date();

    const startOfWeek = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate()
    );

    const day = startOfWeek.getDay();
    const difference = day === 0 ? 6 : day - 1;

    startOfWeek.setDate(startOfWeek.getDate() - difference);

    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(endOfWeek.getDate() + 7);

    return expenseDate >= startOfWeek && expenseDate < endOfWeek;
}

// ======================================
// UPDATE DASHBOARD CALCULATIONS
// ======================================

function updateDashboard() {
    const today = getToday();
    const now = new Date();

    const dailyExpenses = expenses.filter(e => e.date === today);

    const weeklyExpenses = expenses.filter(e => isThisWeek(e.date));

    const monthlyExpenses = expenses.filter(e => {
        const d = parseDate(e.date);
        return d.getMonth() === now.getMonth() &&
               d.getFullYear() === now.getFullYear();
    });

    const yearlyExpenses = expenses.filter(e => {
        return parseDate(e.date).getFullYear() === now.getFullYear();
    });

    dailyTotal.textContent = formatMoney(calculateTotal(dailyExpenses));
    weeklyTotal.textContent = formatMoney(calculateTotal(weeklyExpenses));
    monthlyTotal.textContent = formatMoney(calculateTotal(monthlyExpenses));
    yearlyTotal.textContent = formatMoney(calculateTotal(yearlyExpenses));
}

// ======================================
// ADD NEW EXPENSE
// ======================================

expenseForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const amount = Number(amountInput.value);
    const category = categoryInput.value;
    const date = dateInput.value;
    const description = descriptionInput.value.trim();

    if (!Number.isFinite(amount) || amount <= 0 || !category || !date) {
        showToast("Please enter a valid amount, category and date.", "error");
        return;
    }

    const expense = {
        id: Date.now().toString() + Math.random().toString(36).slice(2),
        amount: amount,
        category: category,
        date: date,
        description: description
    };

    expenses.push(expense);

try {
    const user = auth.currentUser;

    await setDoc(
        doc(db, "users", user.uid, "expenses", expense.id),
        expense
    );

} catch (error) {
    console.error("Error saving expense:", error);
    expenses = expenses.filter(e => e.id !== expense.id);
    showToast("Unable to save expense. Please try again.", "error");
    return;
}
    updateDashboard();
    displayExpenses(expenses);
    updateAnalytics();
    updateBudgetOverview();

    expenseForm.reset();
    dateInput.value = getToday();

    showToast("Expense added successfully!", "success");
});

// ======================================
// DISPLAY EXPENSE HISTORY
// ======================================

function displayExpenses(list) {
    expenseList.replaceChildren();

    if (list.length === 0) {
        const message = document.createElement("p");
        message.textContent = "No expenses found.";
        expenseList.appendChild(message);
        return;
    }

    const sortedExpenses = [...list].sort((a, b) => {
        return b.date.localeCompare(a.date);
    });

    sortedExpenses.forEach(expense => {
        const card = document.createElement("div");
        card.className = "expense-item";

        const details = document.createElement("div");
        details.className = "expense-details";

        const heading = document.createElement("h3");
        heading.textContent = expense.category;

        const description = document.createElement("p");
        description.textContent = expense.description || "No description";

        const date = document.createElement("p");
        date.textContent = "Date: " + expense.date;

        const amount = document.createElement("strong");
        amount.className = "expense-amount";
        amount.textContent = formatMoney(expense.amount);

        const actions = document.createElement("div");
        actions.className = "expense-actions";

        const editButton = document.createElement("button");
        editButton.textContent = "Edit";
        editButton.type = "button";
        editButton.addEventListener("click", () => editExpense(expense.id));

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.type = "button";
        deleteButton.className = "delete-button";
        deleteButton.addEventListener("click", () => deleteExpense(expense.id));

        details.append(heading, description, date);
        actions.append(editButton, deleteButton);
        card.append(details, amount, actions);

        expenseList.appendChild(card);
    });
}

// ======================================
// EDIT EXPENSE
// ======================================

async function editExpense(id) {
    const expense = expenses.find(e => e.id === id);

    if (!expense) return;

    const newAmount = prompt("Enter new amount:", expense.amount);

    if (newAmount === null) return;

    const amount = Number(newAmount);

    if (!Number.isFinite(amount) || amount <= 0) {
        showToast("Please enter a valid positive amount.", "error");
        return;
    }

    const newCategory = prompt(
        "Enter category (Food, Travel, Shopping, Education, Bills, Other):",
        expense.category
    );

    if (newCategory === null) return;

    const allowedCategories = [
        "Food", "Travel", "Shopping", "Education", "Bills", "Other"
    ];

    const category = allowedCategories.find(
        c => c.toLowerCase() === newCategory.trim().toLowerCase()
    );

    if (!category) {
        showToast("Please enter one of the available categories.", "error");
        return;
    }

    const newDate = prompt("Enter date (YYYY-MM-DD):", expense.date);

    if (newDate === null) return;

    if (!/^\d{4}-\d{2}-\d{2}$/.test(newDate) ||
        !Number.isFinite(parseDate(newDate).getTime()) ||
        getDateString(parseDate(newDate)) !== newDate) {
        showToast("Please enter a valid date in YYYY-MM-DD format.", "error");
        return;
    }

    const newDescription = prompt(
        "Enter description:",
        expense.description
    );

    if (newDescription === null) return;

    expense.amount = amount;
    expense.category = category;
    expense.date = newDate;
    expense.description = newDescription.trim();

    try {
    const user = auth.currentUser;

    await setDoc(
        doc(db, "users", user.uid, "expenses", expense.id),
        expense
    );

    refreshPage();

} catch (error) {
    console.error("Error updating expense:", error);
    showToast("Unable to update expense. Please try again.", "error");
    return;
}

    showToast("Expense updated successfully!", "success");
}

function getDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

// ======================================
// DELETE EXPENSE
// ======================================

async function deleteExpense(id) {
    const confirmDelete = confirm(
        "Are you sure you want to delete this expense?"
    );

    if (!confirmDelete) return;

    try {
    const user = auth.currentUser;

    await deleteDoc(
        doc(db, "users", user.uid, "expenses", id)
    );

    expenses = expenses.filter(e => e.id !== id);

    refreshPage();

} catch (error) {
    console.error("Error deleting expense:", error);
    showToast("Unable to delete expense. Please try again.", "error");
    return;
}

    showToast("Expense deleted successfully!", "success");
}

// ======================================
// SEARCH BY DATE, MONTH AND YEAR
// ======================================

// Create year search dropdown
const yearSelect = document.createElement("select");
yearSelect.id = "searchYear";

const allYearsOption = document.createElement("option");
allYearsOption.value = "";
allYearsOption.textContent = "All Years";
yearSelect.appendChild(allYearsOption);

const currentYear = new Date().getFullYear();

for (let year = currentYear; year >= currentYear - 20; year--) {
    const option = document.createElement("option");
    option.value = year;
    option.textContent = year;
    yearSelect.appendChild(option);
}

searchMonth.insertAdjacentElement("afterend", yearSelect);

// Search expenses
searchButton.addEventListener("click", function() {
    const selectedDate = searchDate.value;
    const selectedMonth = searchMonth.value;
    const selectedYear = yearSelect.value;

    const filteredExpenses = expenses.filter(expense => {
        const date = parseDate(expense.date);

        const matchesDate = !selectedDate || expense.date === selectedDate;

        const matchesMonth = selectedMonth === "" ||
            date.getMonth() === Number(selectedMonth);

        const matchesYear = selectedYear === "" ||
            date.getFullYear() === Number(selectedYear);

        return matchesDate && matchesMonth && matchesYear;
    });

    displayExpenses(filteredExpenses);
});

// Clear search
clearSearch.addEventListener("click", function() {
    searchDate.value = "";
    searchMonth.value = "";
    yearSelect.value = "";

    displayExpenses(expenses);
});

// ======================================
// CATEGORY-WISE ANALYTICS
// ======================================


function updateAnalytics() {

    const analyticsContent = document.getElementById("analyticsContent");
    const analyticsSummary = document.getElementById("analyticsSummary");
    const monthlyComparison = document.getElementById("monthlyComparison");

    analyticsContent.replaceChildren();
    analyticsSummary.replaceChildren();
    monthlyComparison.replaceChildren();

    if (expenses.length === 0) {
        analyticsSummary.textContent = "No expenses recorded yet.";
        analyticsContent.textContent = "Add expenses to view category-wise spending.";
        monthlyComparison.textContent = "No monthly data available.";
        return;
    }

    // Calculate total expenses
    const total = calculateTotal(expenses);

    const totalHeading = document.createElement("h3");
    totalHeading.textContent = "Total Expenses: " + formatMoney(total);

    analyticsSummary.appendChild(totalHeading);

    // Category-wise spending
    const categoryTotals = {};

    expenses.forEach(expense => {
        categoryTotals[expense.category] =
            (categoryTotals[expense.category] || 0) +
            Number(expense.amount);
    });

    const highestAmount = Math.max(...Object.values(categoryTotals));

    const highestCategory = Object.keys(categoryTotals).find(
        category => categoryTotals[category] === highestAmount
    );

    const highestHeading = document.createElement("p");
    highestHeading.textContent =
        "Highest Spending Category: " + highestCategory;

    analyticsSummary.appendChild(highestHeading);

    Object.entries(categoryTotals).forEach(([category, amount]) => {

        const percentage = (amount / total) * 100;

        const row = document.createElement("div");
        row.className = "analytics-row";

        const label = document.createElement("div");
        label.className = "analytics-label";

        const name = document.createElement("span");
        name.textContent = category;

        const value = document.createElement("strong");
        value.textContent =
            formatMoney(amount) + " (" + percentage.toFixed(1) + "%)";

        label.append(name, value);

        const track = document.createElement("div");
        track.className = "analytics-track";

        const bar = document.createElement("div");
        bar.className = "analytics-bar";
        bar.style.width = percentage + "%";

        track.appendChild(bar);
        row.append(label, track);

        analyticsContent.appendChild(row);
    });

    // Monthly expense comparison
    const monthlyTotals = {};

    expenses.forEach(expense => {
        const month = expense.date.substring(0, 7);

        monthlyTotals[month] =
            (monthlyTotals[month] || 0) + Number(expense.amount);
    });

    Object.entries(monthlyTotals)
        .sort(([a], [b]) => a.localeCompare(b))
        .forEach(([month, amount]) => {

            const item = document.createElement("p");

            item.textContent =
                month + " : " + formatMoney(amount);

            monthlyComparison.appendChild(item);
        });
}


// ======================================
// LIGHT AND DARK MODE
// ======================================

themeToggle.addEventListener("click", function() {
    document.body.classList.toggle("dark-mode");

    const isDark = document.body.classList.contains("dark-mode");

    localStorage.setItem("spendwiseTheme", isDark ? "dark" : "light");
});

if (localStorage.getItem("spendwiseTheme") === "dark") {
    document.body.classList.add("dark-mode");
}

// ======================================
// REFRESH WEBSITE DATA
// ======================================

function refreshPage() {
    updateDashboard();
    displayExpenses(expenses);
    updateAnalytics();
    updateBudgetOverview();
}

// Initial setup
dateInput.value = getToday();


 // ======================================
 // MODULE 4 - MONTHLY BUDGET MANAGEMENT
 // ======================================

const budgetForm = document.getElementById("budgetForm");
const budgetAmount = document.getElementById("budgetAmount");

const budgetMonth = document.getElementById("budgetMonth");
const dailyBudgetDisplay = document.getElementById("dailyBudgetDisplay");
const weeklyBudgetDisplay = document.getElementById("weeklyBudgetDisplay");
const monthlyBudgetDisplay = document.getElementById("monthlyBudgetDisplay");

const budgetSpent = document.getElementById("budgetSpent");
const budgetRemaining = document.getElementById("budgetRemaining");
const budgetProgress = document.getElementById("budgetProgress");
const budgetStatus = document.getElementById("budgetStatus");
// Get Budget History HTML elements
const historyMonth = document.getElementById("historyMonth");
const viewHistoryBtn = document.getElementById("viewHistoryBtn");
const downloadHistoryMonthBtn =
    document.getElementById("downloadHistoryMonthBtn");
const historyBudget = document.getElementById("historyBudget");
const historySpent = document.getElementById("historySpent");
const historyRemaining = document.getElementById("historyRemaining");
// Get Yearly Budget History elements
const historyYear = document.getElementById("historyYear");
const viewYearlyHistoryBtn = document.getElementById("viewYearlyHistoryBtn");
const downloadYearlyHistoryBtn =
    document.getElementById("downloadYearlyHistoryBtn");

const yearlyBudget = document.getElementById("yearlyBudget");
const yearlySpent = document.getElementById("yearlySpent");
const yearlyRemaining = document.getElementById("yearlyRemaining");

const yearlyMonthlyComparison =
    document.getElementById("yearlyMonthlyComparison");
const yearlySpendingChart =
    document.getElementById("yearlySpendingChart");

const highestSpendingMonth =
    document.getElementById("highestSpendingMonth");

// Load saved budgets
// Store the current month's budget
let budgets = {};

// Store all monthly budget records
let budgetHistory = [];

// ======================================
// LOAD USER DATA FROM FIRESTORE
// ======================================

async function loadUserData(user) {

    const expensesSnapshot = await getDocs(
        collection(db, "users", user.uid, "expenses")
    );

    expenses = expensesSnapshot.docs.map(docSnap => ({
        id: docSnap.id,
        ...docSnap.data()
    }));

// Load all monthly budgets
const budgetsSnapshot = await getDocs(
    collection(db, "users", user.uid, "budgets")
);

budgetHistory = budgetsSnapshot.docs
    .filter(docSnap => docSnap.id !== "settings")
    .map(docSnap => ({
        monthKey: docSnap.id,
        ...docSnap.data()
    }));
// Migrate the old budget settings document if available
const legacyBudgetDoc = budgetsSnapshot.docs.find(
    docSnap => docSnap.id === "settings"
);

if (legacyBudgetDoc && legacyBudgetDoc.exists()) {

    const legacyBudget = legacyBudgetDoc.data();

    if (
        legacyBudget.monthKey &&
        !budgetHistory.some(
            budget => budget.monthKey === legacyBudget.monthKey
        )
    ) {

        await setDoc(
            doc(
                db,
                "users",
                user.uid,
                "budgets",
                legacyBudget.monthKey
            ),
            legacyBudget,
            { merge: true }
        );

        budgetHistory.push(legacyBudget);
    }
}

// Get the current month's budget
const today = new Date();
const currentMonth =
    today.getFullYear() + "-" +
    String(today.getMonth() + 1).padStart(2, "0");

budgets = budgetHistory.find(
    budget => budget.monthKey === currentMonth
) || {};

    const statusRef = doc(
        db,
        "users",
        user.uid,
        "settings",
        "dataStatus"
    );

    const statusSnapshot = await getDoc(statusRef);

    if (
        statusSnapshot.exists() &&
        statusSnapshot.data().preservationDeclined === true
    ) {
        showToast("Your previous data is not available because you chose not to preserve it.", "warning");

        await setDoc(statusRef, {
            preservationDeclined: false
        });
    }

    refreshPage();
}

// ======================================
// SAVE BUDGETS LOCALLY
// ======================================

function saveBudgets() {
    localStorage.setItem(
        "spendwiseBudgets",
        JSON.stringify(budgetHistory)
    );
}

// ======================================
// UPDATE BUDGET OVERVIEW
// ======================================

function updateBudgetOverview() {

    const currentDate = getToday();
    const currentMonth = currentDate.substring(0, 7);

    if (!budgets.monthKey ||
        !budgets.monthlyAmount ||
        budgets.monthKey !== currentMonth) {

        budgetMonth.textContent = "Current Month: " +
            new Date().toLocaleDateString("en-IN", {
                month: "long",
                year: "numeric"
            });

        dailyBudgetDisplay.textContent = formatMoney(0);
        weeklyBudgetDisplay.textContent = formatMoney(0);
        monthlyBudgetDisplay.textContent = formatMoney(0);
        budgetSpent.textContent = "Spent: " + formatMoney(0);
        budgetRemaining.textContent = "Remaining: " + formatMoney(0);
        budgetProgress.style.width = "0%";

        budgetStatus.textContent =
            "No budget set for this month. Set your monthly budget to get started.";

        return;
    }

    const monthName = budgets.monthName;
    const year = budgets.year;
    const monthlyLimit = Number(budgets.monthlyAmount);

    const dailyLimit = monthlyLimit / Number(budgets.daysInMonth);
    const weeklyLimit = dailyLimit * 7;

    const monthlyExpenses = expenses.filter(expense =>
        expense.date.startsWith(currentMonth)
    );

    const totalSpent = calculateTotal(monthlyExpenses);
    const remaining = monthlyLimit - totalSpent;

    budgetMonth.textContent =
        "Current Month: " + monthName + " " + year;

    dailyBudgetDisplay.textContent = formatMoney(dailyLimit);
    weeklyBudgetDisplay.textContent = formatMoney(weeklyLimit);
    monthlyBudgetDisplay.textContent = formatMoney(monthlyLimit);

    budgetSpent.textContent =
        "Spent: " + formatMoney(totalSpent);

    budgetRemaining.textContent =
        "Remaining: " + formatMoney(remaining);

    const percentage = monthlyLimit > 0
        ? (totalSpent / monthlyLimit) * 100
        : 0;

    budgetProgress.style.width =
        Math.min(percentage, 100) + "%";

    if (remaining < 0) {

        budgetStatus.textContent =
            "Warning! You exceeded your budget by " +
            formatMoney(Math.abs(remaining));

    } else if (remaining === 0) {

        budgetStatus.textContent =
            "Your monthly budget has been fully used.";

    } else {

        budgetStatus.textContent =
            "You have " + formatMoney(remaining) +
            " remaining in your monthly budget.";
    }
}

// ======================================
// VIEW MONTHLY BUDGET HISTORY
// ======================================

viewHistoryBtn.addEventListener("click", function() {

    const selectedMonth = historyMonth.value;

    if (!selectedMonth) {
        showToast("Please select a month and year.", "warning");
        return;
    }

    const selectedBudget = budgetHistory.find(
        budget => budget.monthKey === selectedMonth
    );

    const monthlyExpenses = expenses.filter(
        expense => expense.date.startsWith(selectedMonth)
    );

    const totalSpent = calculateTotal(monthlyExpenses);

    if (!selectedBudget) {

        historyBudget.textContent = "Budget: Not set for this month.";

        historySpent.textContent =
            "Total Spent: " + formatMoney(totalSpent);

        historyRemaining.textContent = "Remaining: Not available";

        return;
    }

    const monthlyLimit = Number(selectedBudget.monthlyAmount);
    const remaining = monthlyLimit - totalSpent;

    historyBudget.textContent =
        "Budget: " + formatMoney(monthlyLimit);

    historySpent.textContent =
        "Total Spent: " + formatMoney(totalSpent);

    historyRemaining.textContent =
        "Remaining: " + formatMoney(remaining);

});
// ======================================
// VIEW YEARLY BUDGET HISTORY
// ======================================

viewYearlyHistoryBtn.addEventListener("click", function() {

    const selectedYear = historyYear.value;

    if (!selectedYear) {
        showToast("Please enter a year.", "warning");
        return;
    }

    const yearlyBudgets = budgetHistory.filter(
        budget => String(budget.year) === String(selectedYear)
    );

    const yearlyExpenses = expenses.filter(
        expense => expense.date.startsWith(selectedYear)
    );

    const totalBudget = yearlyBudgets.reduce(
        (total, budget) => total + Number(budget.monthlyAmount || 0),
        0
    );

    const totalSpent = calculateTotal(yearlyExpenses);

    const remaining = totalBudget - totalSpent;
    // Calculate month-wise spending

const monthNames = [
    "January", "February", "March", "April",
    "May", "June", "July", "August",
    "September", "October", "November", "December"
];

const monthlyTotals = Array(12).fill(0);

yearlyExpenses.forEach(expense => {

    const monthIndex = Number(expense.date.substring(5, 7)) - 1;

    monthlyTotals[monthIndex] += Number(expense.amount);

});

// Display monthly comparison

yearlyMonthlyComparison.replaceChildren();

monthlyTotals.forEach((amount, index) => {

    const item = document.createElement("p");

    item.textContent =
        monthNames[index] + ": " + formatMoney(amount);

    yearlyMonthlyComparison.appendChild(item);

});

// Create monthly spending bar chart

yearlySpendingChart.replaceChildren();

const maxMonthlySpending = Math.max(...monthlyTotals);

monthlyTotals.forEach((amount, index) => {

    const row = document.createElement("div");
    row.className = "spending-chart-row";

    const month = document.createElement("span");
    month.className = "spending-chart-month";
    month.textContent = monthNames[index];

    const track = document.createElement("div");
    track.className = "spending-chart-track";

    const bar = document.createElement("div");
    bar.className = "spending-chart-bar";

    const percentage = maxMonthlySpending > 0
        ? (amount / maxMonthlySpending) * 100
        : 0;

    bar.style.width = percentage + "%";

    const value = document.createElement("span");
    value.className = "spending-chart-amount";
    value.textContent = formatMoney(amount);

    track.appendChild(bar);
    row.append(month, track, value);

    yearlySpendingChart.appendChild(row);

});

// Find highest spending month

const highestAmount = Math.max(...monthlyTotals);

if (highestAmount > 0) {

    const highestIndex = monthlyTotals.indexOf(highestAmount);

    highestSpendingMonth.textContent =
        "Highest Spending Month: " +
        monthNames[highestIndex] + " (" +
        formatMoney(highestAmount) + ")";

} else {

    highestSpendingMonth.textContent =
        "Highest Spending Month: No expenses recorded.";

}

    yearlyBudget.textContent =
        "Total Budget: " + formatMoney(totalBudget);

    yearlySpent.textContent =
        "Total Spent: " + formatMoney(totalSpent);

    yearlyRemaining.textContent =
        "Remaining: " + formatMoney(remaining);

});

// ======================================
// SAVE MONTHLY BUDGET
// ======================================

budgetForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const amount = Number(budgetAmount.value);

    if (!Number.isFinite(amount) || amount <= 0) {
        showToast("Please enter a valid monthly budget.", "error");
        return;
    }

    const today = new Date();

    const monthNames = [
        "January", "February", "March", "April",
        "May", "June", "July", "August",
        "September", "October", "November", "December"
    ];

    const monthIndex = today.getMonth();
    const year = today.getFullYear();

    const daysInMonth = new Date(
        year,
        monthIndex + 1,
        0
    ).getDate();

    const monthKey =
        year + "-" + String(monthIndex + 1).padStart(2, "0");

    budgets = {
        monthKey: monthKey,
        monthName: monthNames[monthIndex],
        year: year,
        daysInMonth: daysInMonth,
        monthlyAmount: amount,
        dailyAmount: amount / daysInMonth,
        weeklyAmount: (amount / daysInMonth) * 7
    };

    try {

        const user = auth.currentUser;

        if (!user) {
            showToast("Please log in first.", "warning");
            return;
        }

        // Save this month's budget separately in Firestore
        await setDoc(
            doc(db, "users", user.uid, "budgets", monthKey),
            budgets
        );

        // Update monthly budget history
        const existingIndex = budgetHistory.findIndex(
            budget => budget.monthKey === monthKey
        );

        if (existingIndex !== -1) {
            budgetHistory[existingIndex] = budgets;
        } else {
            budgetHistory.push(budgets);
        }

        saveBudgets();

        updateBudgetOverview();

        budgetForm.reset();

        showToast("Monthly budget saved successfully!", "success");

    } catch (error) {

        console.error("Error saving budget:", error);

        showToast("Unable to save budget. Please try again.", "error");
    }

});

// ======================================
// MODULE 6 - REPORTS AND DOWNLOADS
// ======================================

// Download expenses as CSV
function downloadExpensesCSV(expenseData, fileName) {

    if (expenseData.length === 0) {
        showToast("No expenses available to download.", "info");
        return;
    }

    const headers = ["Date", "Category", "Description", "Amount"];

    const rows = expenseData.map(expense => [
        expense.date,
        expense.category,
        expense.description || "",
        expense.amount
    ]);

    const csvContent = [headers, ...rows]
        .map(row => row.map(value =>
            '"' + String(value).replace(/"/g, '""') + '"'
        ).join(","))
        .join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.click();

    URL.revokeObjectURL(url);
}

// Download selected month's historical expenses

downloadHistoryMonthBtn.addEventListener("click", function() {

    const selectedMonth = historyMonth.value;

    if (!selectedMonth) {
        showToast("Please select a month and year first.", "warning");
        return;
    }

    const monthlyExpenses = expenses.filter(
        expense => expense.date.startsWith(selectedMonth)
    );

    downloadExpensesCSV(
        monthlyExpenses,
        "SpendWise_History_" + selectedMonth + ".csv"
    );

});

// Download selected year's historical expenses

downloadYearlyHistoryBtn.addEventListener("click", function() {

    const selectedYear = historyYear.value.trim();

    if (!/^\d{4}$/.test(selectedYear)) {
        showToast("Please enter a valid year first.", "warning");
        return;
    }

    const yearlyExpenses = expenses.filter(
        expense => expense.date.startsWith(selectedYear + "-")
    );

    downloadExpensesCSV(
        yearlyExpenses,
        "SpendWise_Yearly_Report_" + selectedYear + ".csv"
    );

});

// Download all expenses
document.getElementById("downloadCSV")
    .addEventListener("click", function() {

        downloadExpensesCSV(expenses, "SpendWise_All_Expenses.csv");

    });

// Download current month's expenses
document.getElementById("downloadMonthly")
    .addEventListener("click", function() {

        const today = new Date();

        const monthlyExpenses = expenses.filter(expense => {
            const date = parseDate(expense.date);

            return date.getMonth() === today.getMonth() &&
                   date.getFullYear() === today.getFullYear();
        });

        downloadExpensesCSV(
            monthlyExpenses,
            "SpendWise_Monthly_Report.csv"
        );

    });

// Print expense report
document.getElementById("printReport")
    .addEventListener("click", function() {

        if (expenses.length === 0) {
            showToast("No expenses available to print.", "info");
            return;
        }

        window.print();

    });

