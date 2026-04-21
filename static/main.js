// --- AUTHENTICATION ---
if (document.getElementById('loginForm')) {
    document.getElementById('loginForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const res = await fetch('/api/login', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                username: document.getElementById('username').value,
                password: document.getElementById('password').value
            })
        });
        if (res.ok) window.location.href = '/dashboard';
        else alert('Invalid credentials');
    });
}

if (document.getElementById('registerForm')) {
    document.getElementById('registerForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const res = await fetch('/api/register', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                username: document.getElementById('reg-username').value,
                password: document.getElementById('reg-password').value
            })
        });
        if (res.ok) {
            alert('Account created! Please login.');
            window.location.href = '/login';
        } else {
            alert('Username already exists');
        }
    });
}

if (document.getElementById('logoutBtn')) {
    document.getElementById('logoutBtn').addEventListener('click', async () => {
        await fetch('/api/logout', { method: 'POST' });
        window.location.href = '/login';
    });
}

// --- DASHBOARD UI & LOGIC ---
function switchTab(type) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.getElementById('expenseForm').classList.add('hidden');
    document.getElementById('incomeForm').classList.add('hidden');
    
    if (type === 'expense') {
        document.querySelectorAll('.tab')[0].classList.add('active');
        document.getElementById('expenseForm').classList.remove('hidden');
    } else {
        document.querySelectorAll('.tab')[1].classList.add('active');
        document.getElementById('incomeForm').classList.remove('hidden');
    }
}

let chartInstance = null;

async function loadDashboardData() {
    // // Load Expenses Table
    // const expRes = await fetch('/api/expense');
    // const expenses = await expRes.json();
    // const tbody = document.getElementById('expenseTableBody');
    // tbody.innerHTML = '';
    // expenses.forEach(e => {
    //     tbody.innerHTML += `<tr><td>${e.date}</td><td>${e.category}</td><td>₹${e.amount}</td><td>${e.mode}</td></tr>`;
    // });

    // // Load Income Table
    // const incRes = await fetch('/api/income');
    // const incomes = await incRes.json();
    // const incTbody = document.getElementById('incomeTableBody');
    // incTbody.innerHTML = ''; 
    // incomes.forEach(i => {
    //     incTbody.innerHTML += `<tr><td>${i.date}</td><td>${i.source}</td><td>₹${i.amount}</td></tr>`;
    // });

    // ==========================================
    // 1. Load Expenses Table with Total Sum
    // ==========================================
    const expRes = await fetch('/api/expense');
    const expenses = await expRes.json();
    const expTbody = document.getElementById('expenseTableBody');
    expTbody.innerHTML = '';
    
    let totalExpense = 0; // Start calculating the total

    expenses.forEach(e => {
        totalExpense += e.amount; // Add each amount to the total
        expTbody.innerHTML += `<tr><td>${e.date}</td><td>${e.category}</td><td>₹${e.amount}</td><td>${e.mode}</td></tr>`;
    });

    // Add the bold "Total" row at the very bottom
    if (expenses.length > 0) {
        expTbody.innerHTML += `
            <tr style="font-weight: bold; color: var(--primary); background-color: rgba(0, 208, 156, 0.1);">
                <td colspan="2" style="text-align: right;">Total Expenses:</td>
                <td>₹${totalExpense.toFixed(2)}</td>
                <td></td>
            </tr>
        `;
    }

    // ==========================================
    // 2. Load Income Table with Total Sum
    // ==========================================
    const incRes = await fetch('/api/income');
    const incomes = await incRes.json();
    const incTbody = document.getElementById('incomeTableBody');
    incTbody.innerHTML = ''; 
    
    let totalIncome = 0; // Start calculating the total

    incomes.forEach(i => {
        totalIncome += i.amount; // Add each amount to the total
        incTbody.innerHTML += `<tr><td>${i.date}</td><td>${i.source}</td><td>₹${i.amount}</td></tr>`;
    });

    // Add the bold "Total" row at the very bottom
    if (incomes.length > 0) {
        incTbody.innerHTML += `
            <tr style="font-weight: bold; color: var(--primary); background-color: rgba(0, 208, 156, 0.1);">
                <td colspan="2" style="text-align: right;">Total Income:</td>
                <td>₹${totalIncome.toFixed(2)}</td>
            </tr>
        `;
    }


    // Load Chart Data
    const statRes = await fetch('/api/analytics');
    const stats = await statRes.json();
    
    if (chartInstance) chartInstance.destroy();
    const ctx = document.getElementById('expenseChart').getContext('2d');
    
    const labels = stats.categories.map(c => c.label);
    const data = stats.categories.map(c => c.value);

    chartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: ['#00d09c', '#00b386', '#4ade80', '#2dd4bf', '#818cf8', '#fbbf24']
            }]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });
}

// Handle Form Submissions on Dashboard
if (document.getElementById('expenseForm')) {
    // Set default dates
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('exp-date').value = today;
    document.getElementById('inc-date').value = today;

    document.getElementById('expenseForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        await fetch('/api/expense', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                date: document.getElementById('exp-date').value,
                category: document.getElementById('exp-cat').value,
                amount: parseFloat(document.getElementById('exp-amt').value),
                payment_mode: document.getElementById('exp-mode').value,
                note: document.getElementById('exp-note').value
            })
        });
        document.getElementById('expenseForm').reset();
        document.getElementById('exp-date').value = today;
        loadDashboardData();
    });

    document.getElementById('incomeForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        await fetch('/api/income', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                date: document.getElementById('inc-date').value,
                source: document.getElementById('inc-source').value,
                amount: parseFloat(document.getElementById('inc-amt').value)
            })
        });
        document.getElementById('incomeForm').reset();
        document.getElementById('inc-date').value = today;
        // alert('Income Added');
        loadDashboardData();
    });

    // Initial Load
    loadDashboardData();
}