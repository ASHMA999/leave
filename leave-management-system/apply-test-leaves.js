const sqlite3 = require('sqlite3').verbose();
const moment = require('moment');

const db = new sqlite3.Database('./database/leave_management.db');

console.log('========================================');
console.log('APPLYING TEST LEAVES');
console.log('========================================\n');

// Get Jane Smith (emp001) info
db.get('SELECT * FROM users WHERE username = ?', ['emp001'], (err, user) => {
    if (err) {
        console.error('Error:', err);
        return;
    }

    console.log('Employee:', user.full_name);
    console.log('Username:', user.username);
    console.log('Hire Date:', user.hire_date);

    // Calculate allowance
    const hire = moment(user.hire_date);
    const today = moment();
    let totalMonths = 0;
    let currentMonth = hire.clone().startOf('month');
    const todayMonth = today.clone().startOf('month');

    while (currentMonth.isSameOrBefore(todayMonth)) {
        totalMonths++;
        currentMonth.add(1, 'month');
    }

    console.log('Total Allowance:', totalMonths, 'days\n');

    // Apply for various leaves
    const leaveApplications = [
        {
            type: 'Sick Leave',
            start: '2025-12-01',
            end: '2025-12-02',
            days: 2,
            reason: 'Medical checkup'
        },
        {
            type: 'Personal Leave',
            start: '2025-12-10',
            end: '2025-12-10',
            days: 1,
            reason: 'Personal work'
        },
        {
            type: 'Vacation Leave',
            start: '2025-12-15',
            end: '2025-12-15',
            days: 1,
            reason: 'Short vacation'
        }
    ];

    let applied = 0;

    leaveApplications.forEach((leave, index) => {
        db.run(`
            INSERT INTO leave_requests (user_id, leave_type, start_date, end_date, days, reason, status)
            VALUES (?, ?, ?, ?, ?, ?, 'pending')
        `, [user.id, leave.type, leave.start, leave.end, leave.days, leave.reason], function(err) {
            if (err) {
                console.error(`Error applying leave ${index + 1}:`, err);
            } else {
                console.log(`✓ Applied: ${leave.type} - ${leave.days} day(s) (${leave.start} to ${leave.end})`);
            }

            applied++;

            if (applied === leaveApplications.length) {
                // Show all pending leaves
                setTimeout(() => {
                    console.log('\n--- All Pending Leaves for Jane Smith ---');
                    db.all(`
                        SELECT * FROM leave_requests
                        WHERE user_id = ? AND status = 'pending'
                        ORDER BY created_at DESC
                    `, [user.id], (err, leaves) => {
                        if (err) {
                            console.error('Error:', err);
                        } else {
                            leaves.forEach(leave => {
                                console.log(`${leave.leave_type}: ${leave.start_date} to ${leave.end_date} (${leave.days} days)`);
                            });
                            console.log(`\nTotal pending requests: ${leaves.length}`);
                            console.log(`Total pending days: ${leaves.reduce((sum, l) => sum + l.days, 0)}`);
                        }

                        db.close();
                    });
                }, 500);
            }
        });
    });
});
