const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
const moment = require('moment');

// Create database directory if it doesn't exist
const dbDir = path.join(__dirname, '..', 'database');
if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
}

// Create or open database
const db = new sqlite3.Database(path.join(dbDir, 'leave_management.db'));

async function initDatabase() {
    return new Promise((resolve, reject) => {
        db.serialize(async () => {
            // Create users table with hire_date
            db.run(`
                CREATE TABLE IF NOT EXISTS users (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    username TEXT UNIQUE NOT NULL,
                    password TEXT NOT NULL,
                    full_name TEXT NOT NULL,
                    email TEXT,
                    role TEXT CHECK(role IN ('employee', 'manager')) DEFAULT 'employee',
                    hire_date DATE NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            `, (err) => {
                if (err) console.error('Error creating users table:', err);
            });

            // Create leave_requests table
            db.run(`
                CREATE TABLE IF NOT EXISTS leave_requests (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id INTEGER NOT NULL,
                    leave_type TEXT NOT NULL,
                    start_date DATE NOT NULL,
                    end_date DATE NOT NULL,
                    days INTEGER NOT NULL,
                    reason TEXT,
                    status TEXT CHECK(status IN ('pending', 'approved', 'rejected')) DEFAULT 'pending',
                    manager_comment TEXT,
                    approved_by INTEGER,
                    approved_at TIMESTAMP,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (user_id) REFERENCES users(id),
                    FOREIGN KEY (approved_by) REFERENCES users(id)
                )
            `, (err) => {
                if (err) console.error('Error creating leave_requests table:', err);
            });

            // Create default users with different hire dates
            const defaultPassword = await bcrypt.hash('password123', 10);
            
            // Create manager account (hired 2 years ago)
            const managerHireDate = moment().subtract(2, 'years').format('YYYY-MM-DD');
            db.run(`
                INSERT OR IGNORE INTO users (username, password, full_name, email, role, hire_date)
                VALUES (?, ?, ?, ?, ?, ?)
            `, ['manager', defaultPassword, 'John Manager', 'manager@company.com', 'manager', managerHireDate], (err) => {
                if (err) console.error('Error creating manager:', err);
                else {
                    const monthsEmployed = moment().diff(moment(managerHireDate), 'months') + 1;
                    console.log(`Manager created - Username: manager, Password: password123`);
                    console.log(`  Hired: ${managerHireDate} (${monthsEmployed} months ago)`);
                    console.log(`  Monthly Leave Allowance: ${monthsEmployed} days`);
                }
            });

            // Create employee accounts with different hire dates
            const employees = [
                // Employee hired on July 29, 2025 (as per user's example)
                ['emp001', 'Jane Smith', 'jane@company.com', '2025-07-29'],
                // Employee hired 6 months ago
                ['emp002', 'Bob Johnson', 'bob@company.com', moment().subtract(6, 'months').format('YYYY-MM-DD')],
                // Employee hired 1 year ago
                ['emp003', 'Alice Williams', 'alice@company.com', moment().subtract(1, 'year').format('YYYY-MM-DD')],
                // New employee hired this month
                ['emp004', 'David Brown', 'david@company.com', moment().startOf('month').format('YYYY-MM-DD')],
                // Employee hired last month
                ['emp005', 'Sarah Davis', 'sarah@company.com', moment().subtract(1, 'month').startOf('month').format('YYYY-MM-DD')]
            ];

            for (const [username, fullName, email, hireDate] of employees) {
                db.run(`
                    INSERT OR IGNORE INTO users (username, password, full_name, email, role, hire_date)
                    VALUES (?, ?, ?, ?, 'employee', ?)
                `, [username, defaultPassword, fullName, email, hireDate], (err) => {
                    if (err) {
                        console.error(`Error creating employee ${username}:`, err);
                    } else {
                        // Calculate months employed for display
                        const hire = moment(hireDate);
                        const today = moment();
                        let monthsEmployed = 0;
                        let currentMonth = hire.clone().startOf('month');
                        const todayMonth = today.clone().startOf('month');
                        
                        while (currentMonth.isSameOrBefore(todayMonth)) {
                            monthsEmployed++;
                            currentMonth.add(1, 'month');
                        }
                        
                        console.log(`Employee created - Username: ${username}, Password: password123`);
                        console.log(`  Name: ${fullName}`);
                        console.log(`  Hired: ${hireDate}`);
                        console.log(`  Monthly Leave Allowance: ${monthsEmployed} days`);
                    }
                });
            }

            // Add some sample leave requests after a delay
            setTimeout(() => {
                // Pending request from emp001
                db.run(`
                    INSERT OR IGNORE INTO leave_requests 
                    (user_id, leave_type, start_date, end_date, days, reason, status)
                    SELECT id, 'Sick Leave', date('now', '+1 day'), date('now', '+2 day'), 2, 
                           'Medical appointment', 'pending'
                    FROM users WHERE username = 'emp001'
                `, (err) => {
                    if (err) console.error('Error creating sample leave request:', err);
                });

                // Approved request from emp002
                db.run(`
                    INSERT OR IGNORE INTO leave_requests 
                    (user_id, leave_type, start_date, end_date, days, reason, status, approved_by, approved_at)
                    SELECT u.id, 'Personal Leave', date('now', '-5 day'), date('now', '-3 day'), 3, 
                           'Family event', 'approved', m.id, datetime('now', '-6 day')
                    FROM users u, users m 
                    WHERE u.username = 'emp002' AND m.username = 'manager'
                `, (err) => {
                    if (err) console.error('Error creating sample leave request:', err);
                });

                // Rejected request from emp003
                db.run(`
                    INSERT OR IGNORE INTO leave_requests 
                    (user_id, leave_type, start_date, end_date, days, reason, status, manager_comment, approved_by, approved_at)
                    SELECT u.id, 'Vacation Leave', date('now', '-10 day'), date('now', '-7 day'), 4, 
                           'Vacation', 'rejected', 'Insufficient notice period', m.id, datetime('now', '-11 day')
                    FROM users u, users m 
                    WHERE u.username = 'emp003' AND m.username = 'manager'
                `, (err) => {
                    if (err) console.error('Error creating sample leave request:', err);
                });
            }, 1000);

            setTimeout(() => {
                console.log('\n========================================');
                console.log('Database initialized successfully!');
                console.log('========================================');
                console.log('\nMONTHLY LEAVE CALCULATION SYSTEM');
                console.log('Each employee earns 1 day of leave per month');
                console.log('Calculated from their hire date');
                console.log('\nDefault Accounts:');
                console.log('================');
                console.log('Manager: username=manager, password=password123');
                console.log('Employee 1: username=emp001, password=password123 (Hired: July 29, 2025)');
                console.log('Employee 2: username=emp002, password=password123 (Hired: 6 months ago)');
                console.log('Employee 3: username=emp003, password=password123 (Hired: 1 year ago)');
                console.log('Employee 4: username=emp004, password=password123 (Hired: This month)');
                console.log('Employee 5: username=emp005, password=password123 (Hired: Last month)');
                console.log('\nToday\'s Date:', moment().format('MMMM DD, YYYY'));
                console.log('\nYou can now run "npm start" to launch the application');
                resolve();
            }, 2000);
        });
    });
}

initDatabase().then(() => {
    db.close();
}).catch(err => {
    console.error('Error initializing database:', err);
    db.close();
});
