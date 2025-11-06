// Main JavaScript file for Monthly Leave Management System

// Load moment.js from CDN if not already loaded
if (typeof moment === 'undefined') {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/moment.js/2.29.4/moment.min.js';
    document.head.appendChild(script);
}

// Function to update leave status (for managers)
async function updateLeaveStatus(requestId, status) {
    const comment = prompt(`Please provide a comment for ${status === 'approved' ? 'approving' : 'rejecting'} this request:`);
    
    if (comment === null) {
        return; // User cancelled
    }
    
    try {
        const response = await fetch('/update-leave-status', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                requestId: requestId,
                status: status,
                manager_comment: comment || ''
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            alert(result.message);
            location.reload();
        } else {
            alert('Error: ' + result.message);
        }
    } catch (error) {
        alert('Error updating leave status: ' + error.message);
    }
}

// Format date function
function formatDate(dateString) {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
}

// Calculate monthly leave allowance
function calculateMonthlyAllowance(hireDate) {
    const hire = moment(hireDate);
    const today = moment();
    
    if (hire.isAfter(today)) {
        return 0;
    }
    
    let totalMonths = 0;
    let currentMonth = hire.clone().startOf('month');
    const todayMonth = today.clone().startOf('month');
    
    while (currentMonth.isSameOrBefore(todayMonth)) {
        totalMonths++;
        currentMonth.add(1, 'month');
    }
    
    return totalMonths; // 1 day per month
}

// Auto-hide success/error messages after 5 seconds
document.addEventListener('DOMContentLoaded', function() {
    const alerts = document.querySelectorAll('.alert');
    alerts.forEach(alert => {
        setTimeout(() => {
            alert.style.transition = 'opacity 0.5s';
            alert.style.opacity = '0';
            setTimeout(() => {
                alert.style.display = 'none';
            }, 500);
        }, 5000);
    });
    
    // Add active class to current nav item
    const currentPath = window.location.pathname;
    const navLinks = document.querySelectorAll('.navbar-nav a');
    navLinks.forEach(link => {
        if (link.getAttribute('href') === currentPath) {
            link.style.backgroundColor = '#edf2f7';
            link.style.color = '#667eea';
        }
    });
    
    // Add confirmation for logout
    const logoutBtn = document.querySelector('a[href="/logout"]');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function(e) {
            if (!confirm('Are you sure you want to logout?')) {
                e.preventDefault();
            }
        });
    }
    
    // Display next monthly accrual countdown
    const nextAccrual = moment().add(1, 'month').startOf('month');
    const daysUntilAccrual = nextAccrual.diff(moment(), 'days');
    
    const accrualInfo = document.getElementById('accrual-countdown');
    if (accrualInfo) {
        accrualInfo.innerHTML = `Next monthly accrual in <strong>${daysUntilAccrual} days</strong> (${nextAccrual.format('MMMM 1, YYYY')})`;
    }
});

// Validate password strength
function validatePassword(password) {
    if (password.length < 6) {
        return 'Password must be at least 6 characters long';
    }
    return null;
}

// Add password validation to add user form
const addUserForm = document.getElementById('addUserForm');
if (addUserForm) {
    const passwordField = addUserForm.querySelector('#password');
    if (passwordField) {
        passwordField.addEventListener('input', function() {
            const error = validatePassword(this.value);
            if (error) {
                this.setCustomValidity(error);
            } else {
                this.setCustomValidity('');
            }
        });
    }
}

// Print functionality for reports
function printReport() {
    window.print();
}

// Export table to CSV
function exportTableToCSV(tableId, filename) {
    const table = document.getElementById(tableId);
    let csv = [];
    
    // Get headers
    const headers = [];
    table.querySelectorAll('thead th').forEach(th => {
        headers.push(th.textContent.trim());
    });
    csv.push(headers.join(','));
    
    // Get rows
    table.querySelectorAll('tbody tr').forEach(tr => {
        const row = [];
        tr.querySelectorAll('td').forEach(td => {
            row.push('"' + td.textContent.trim().replace(/"/g, '""') + '"');
        });
        csv.push(row.join(','));
    });
    
    // Download CSV
    const csvContent = csv.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename || 'monthly-leave-report.csv');
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// Add keyboard shortcuts
document.addEventListener('keydown', function(e) {
    // Ctrl+Shift+L: Go to leave application
    if (e.ctrlKey && e.shiftKey && e.key === 'L') {
        e.preventDefault();
        window.location.href = '/apply-leave';
    }
    
    // Ctrl+Shift+D: Go to dashboard
    if (e.ctrlKey && e.shiftKey && e.key === 'D') {
        e.preventDefault();
        window.location.href = '/dashboard';
    }
    
    // Ctrl+Shift+M: Go to monthly report (managers only)
    if (e.ctrlKey && e.shiftKey && e.key === 'M') {
        e.preventDefault();
        window.location.href = '/monthly-report';
    }
    
    // Escape key: Close modals
    if (e.key === 'Escape') {
        const modals = document.querySelectorAll('.modal');
        modals.forEach(modal => {
            modal.style.display = 'none';
        });
    }
});

// Session timeout warning
let sessionTimeout;
let warningTimeout;

function resetSessionTimer() {
    clearTimeout(sessionTimeout);
    clearTimeout(warningTimeout);
    
    // Warn user after 20 minutes of inactivity
    warningTimeout = setTimeout(() => {
        if (confirm('Your session will expire soon. Do you want to stay logged in?')) {
            // Make a request to refresh the session
            fetch('/dashboard', { method: 'HEAD' });
            resetSessionTimer();
        }
    }, 20 * 60 * 1000);
    
    // Auto logout after 24 minutes of inactivity
    sessionTimeout = setTimeout(() => {
        alert('Your session has expired. Please login again.');
        window.location.href = '/logout';
    }, 24 * 60 * 1000);
}

// Track user activity
['mousedown', 'keydown', 'scroll', 'touchstart'].forEach(event => {
    document.addEventListener(event, resetSessionTimer, true);
});

// Initialize session timer
resetSessionTimer();

// Monthly accrual reminder
function checkMonthlyAccrual() {
    const today = moment();
    const isFirstOfMonth = today.date() === 1;
    
    if (isFirstOfMonth) {
        const accrualBanner = document.getElementById('monthly-accrual-banner');
        if (accrualBanner) {
            accrualBanner.innerHTML = `
                <div class="alert alert-success">
                    🎉 Monthly leave accrual processed! All employees have received +1 day of leave allowance.
                </div>
            `;
            accrualBanner.style.display = 'block';
        }
    }
}

// Check for monthly accrual on page load
document.addEventListener('DOMContentLoaded', checkMonthlyAccrual);

// Real-time leave balance update
function updateLeaveBalance(used, total) {
    const remaining = total - used;
    const balanceElements = document.querySelectorAll('.leave-balance');
    
    balanceElements.forEach(element => {
        element.textContent = `${remaining} / ${total}`;
        if (remaining <= 2) {
            element.classList.add('low-balance');
        } else {
            element.classList.remove('low-balance');
        }
    });
}

// Form validation feedback
const forms = document.querySelectorAll('form');
forms.forEach(form => {
    form.addEventListener('submit', function(e) {
        const requiredFields = form.querySelectorAll('[required]');
        let isValid = true;
        
        requiredFields.forEach(field => {
            if (!field.value.trim()) {
                isValid = false;
                field.style.borderColor = '#f56565';
            } else {
                field.style.borderColor = '#ddd';
            }
        });
        
        if (!isValid) {
            e.preventDefault();
            alert('Please fill in all required fields.');
        }
    });
});

// Monthly calculation helper for client-side use
function getMonthlyLeaveInfo(hireDate) {
    const hire = moment(hireDate);
    const today = moment();
    const nextMonth = moment().add(1, 'month').startOf('month');
    
    const monthsEmployed = calculateMonthlyAllowance(hireDate);
    const nextAccrualDate = nextMonth.format('MMMM 1, YYYY');
    const daysUntilNextAccrual = nextMonth.diff(today, 'days');
    
    return {
        monthsEmployed,
        totalAllowance: monthsEmployed,
        nextAccrualDate,
        daysUntilNextAccrual,
        monthlyRate: 1
    };
}

// Add smooth scrolling
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

console.log('Monthly Leave Management System initialized successfully!');
console.log('Leave Calculation: 1 day per month from hire date');
console.log('Next accrual date:', moment().add(1, 'month').startOf('month').format('MMMM 1, YYYY'));
