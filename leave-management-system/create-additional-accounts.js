const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const moment = require('moment');

const db = new sqlite3.Database('./database/leave_management.db');

console.log('========================================');
console.log('CREATING ADDITIONAL TEST ACCOUNTS');
console.log('========================================\n');

async function createAccounts() {
    const hashedPassword = await bcrypt.hash('password123', 10);

    const newEmployees = [
        {
            username: 'emp_new',
            name: 'New Hire',
            email: 'new@test.com',
            hireDate: moment().startOf('month').format('YYYY-MM-DD'),
            description: 'Hired at the start of this month'
        },
        {
            username: 'emp_mid',
            name: 'Mid-Month Hire',
            email: 'mid@test.com',
            hireDate: moment().subtract(3, 'months').date(15).format('YYYY-MM-DD'),
            description: 'Hired mid-month 3 months ago'
        },
        {
            username: 'emp_senior',
            name: 'Senior Employee',
            email: 'senior@test.com',
            hireDate: moment().subtract(3, 'years').format('YYYY-MM-DD'),
            description: 'Hired 3 years ago'
        },
        {
            username: 'emp_recent',
            name: 'Recent Hire',
            email: 'recent@test.com',
            hireDate: moment().subtract(2, 'weeks').format('YYYY-MM-DD'),
            description: 'Hired 2 weeks ago (same month)'
        },
        {
            username: 'emp_jan',
            name: 'January Hire',
            email: 'jan@test.com',
            hireDate: '2025-01-01',
            description: 'Hired at the start of 2025'
        }
    ];

    let created = 0;

    console.log('Creating new employee accounts...\n');

    for (const emp of newEmployees) {
        await new Promise((resolve) => {
            db.run(`
                INSERT INTO users (username, password, full_name, email, role, hire_date)
                VALUES (?, ?, ?, ?, 'employee', ?)
            `, [emp.username, hashedPassword, emp.name, emp.email, emp.hireDate], function(err) {
                if (err) {
                    if (err.message.includes('UNIQUE')) {
                        console.log(`⚠️  ${emp.username} already exists, skipping`);
                    } else {
                        console.error(`Error creating ${emp.username}:`, err.message);
                    }
                } else {
                    const allowance = calculateAllowance(emp.hireDate);
                    const monthsEmployed = moment().diff(moment(emp.hireDate), 'months') + 1;

                    console.log(`✓ Created: ${emp.name} (${emp.username})`);
                    console.log(`  ${emp.description}`);
                    console.log(`  Hire Date: ${emp.hireDate}`);
                    console.log(`  Months Employed: ${monthsEmployed}`);
                    console.log(`  Leave Allowance: ${allowance} days`);
                    console.log(`  Password: password123\n`);

                    created++;
                }
                resolve();
            });
        });
    }

    setTimeout(() => {
        showAllAccounts();
    }, 500);
}

function calculateAllowance(hireDate) {
    const hire = moment(hireDate);
    const today = moment();

    if (hire.isAfter(today)) return 0;

    let totalMonths = 0;
    let currentMonth = hire.clone().startOf('month');
    const todayMonth = today.clone().startOf('month');

    while (currentMonth.isSameOrBefore(todayMonth)) {
        totalMonths++;
        currentMonth.add(1, 'month');
    }

    return totalMonths;
}

function showAllAccounts() {
    console.log('\n========================================');
    console.log('ALL USER ACCOUNTS IN SYSTEM');
    console.log('========================================\n');

    db.all(`
        SELECT username, full_name, role, hire_date
        FROM users
        ORDER BY hire_date
    `, (err, users) => {
        if (err) {
            console.error('Error:', err);
            return;
        }

        console.log(`Total Users: ${users.length}\n`);

        users.forEach((user, index) => {
            const allowance = calculateAllowance(user.hire_date);
            const monthsEmployed = moment().diff(moment(user.hire_date), 'months') + 1;
            const yearsMonths = moment.duration(moment().diff(moment(user.hire_date)));
            const years = Math.floor(yearsMonths.asYears());
            const months = Math.floor(yearsMonths.asMonths() % 12);

            let tenure = '';
            if (years > 0) {
                tenure = `${years} year${years > 1 ? 's' : ''}, ${months} month${months !== 1 ? 's' : ''}`;
            } else {
                tenure = `${monthsEmployed} month${monthsEmployed !== 1 ? 's' : ''}`;
            }

            console.log(`${index + 1}. ${user.full_name} (${user.username})`);
            console.log(`   Role: ${user.role}`);
            console.log(`   Hired: ${moment(user.hire_date).format('MMMM DD, YYYY')}`);
            console.log(`   Tenure: ${tenure}`);
            console.log(`   Leave Allowance: ${allowance} days\n`);
        });

        console.log('========================================');
        console.log('LOGIN CREDENTIALS');
        console.log('========================================');
        console.log('All users have password: password123');
        console.log('Manager account: username=manager');
        console.log('Employee accounts: Use usernames listed above\n');

        db.close();
    });
}

createAccounts().catch(err => {
    console.error('Error:', err);
    db.close();
});
