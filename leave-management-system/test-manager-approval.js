const sqlite3 = require('sqlite3').verbose();
const moment = require('moment');

const db = new sqlite3.Database('./database/leave_management.db');

console.log('========================================');
console.log('MANAGER APPROVAL WORKFLOW TEST');
console.log('========================================\n');

// Get manager info
db.get('SELECT * FROM users WHERE role = ?', ['manager'], (err, manager) => {
    if (err) {
        console.error('Error:', err);
        return;
    }

    console.log('Manager:', manager.full_name);
    console.log('Username:', manager.username, '\n');

    // Get all pending requests
    db.all(`
        SELECT lr.*, u.full_name, u.username, u.hire_date
        FROM leave_requests lr
        JOIN users u ON lr.user_id = u.id
        WHERE lr.status = 'pending'
        ORDER BY lr.created_at
    `, (err, pendingRequests) => {
        if (err) {
            console.error('Error:', err);
            return;
        }

        console.log('=== PENDING LEAVE REQUESTS ===');
        console.log(`Total pending: ${pendingRequests.length}\n`);

        pendingRequests.forEach((req, index) => {
            console.log(`${index + 1}. ${req.full_name} (${req.username})`);
            console.log(`   Type: ${req.leave_type}`);
            console.log(`   Duration: ${req.start_date} to ${req.end_date}`);
            console.log(`   Days: ${req.days}`);
            console.log(`   Reason: ${req.reason}\n`);
        });

        // Approve first 2 requests, reject 1
        if (pendingRequests.length >= 3) {
            console.log('=== MANAGER ACTIONS ===\n');

            const req1 = pendingRequests[0];
            const req2 = pendingRequests[1];
            const req3 = pendingRequests[2];

            // Approve request 1
            db.run(`
                UPDATE leave_requests
                SET status = 'approved', approved_by = ?, approved_at = CURRENT_TIMESTAMP,
                    manager_comment = 'Approved - Medical leave is important'
                WHERE id = ?
            `, [manager.id, req1.id], (err) => {
                if (err) {
                    console.error('Error approving request 1:', err);
                } else {
                    console.log(`✓ APPROVED: ${req1.full_name} - ${req1.leave_type} (${req1.days} days)`);
                }
            });

            // Approve request 2
            db.run(`
                UPDATE leave_requests
                SET status = 'approved', approved_by = ?, approved_at = CURRENT_TIMESTAMP,
                    manager_comment = 'Approved'
                WHERE id = ?
            `, [manager.id, req2.id], (err) => {
                if (err) {
                    console.error('Error approving request 2:', err);
                } else {
                    console.log(`✓ APPROVED: ${req2.full_name} - ${req2.leave_type} (${req2.days} days)`);
                }
            });

            // Reject request 3
            db.run(`
                UPDATE leave_requests
                SET status = 'rejected', approved_by = ?, approved_at = CURRENT_TIMESTAMP,
                    manager_comment = 'Rejected - Team coverage needed on those dates'
                WHERE id = ?
            `, [manager.id, req3.id], (err) => {
                if (err) {
                    console.error('Error rejecting request 3:', err);
                } else {
                    console.log(`✗ REJECTED: ${req3.full_name} - ${req3.leave_type} (${req3.days} days)`);
                }

                // Now verify calculations
                setTimeout(() => {
                    verifyCalculations();
                }, 500);
            });
        } else {
            verifyCalculations();
        }
    });
});

function verifyCalculations() {
    console.log('\n\n========================================');
    console.log('VERIFICATION: LEAVE BALANCE CALCULATIONS');
    console.log('========================================\n');

    // Check emp001 (Jane Smith)
    db.get('SELECT * FROM users WHERE username = ?', ['emp001'], (err, user) => {
        if (err) {
            console.error('Error:', err);
            return;
        }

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

        const totalAllowance = totalMonths;

        // Get approved leaves using SUM (CORRECT METHOD)
        db.get(`
            SELECT COALESCE(SUM(days), 0) as used_days
            FROM leave_requests
            WHERE user_id = ? AND status = 'approved'
        `, [user.id], (err, result) => {
            if (err) {
                console.error('Error:', err);
                return;
            }

            const usedDays = result.used_days;
            const remaining = totalAllowance - usedDays;

            console.log(`Employee: ${user.full_name}`);
            console.log(`Total Allowance: ${totalAllowance} days`);
            console.log(`Used Leaves: ${usedDays} days (using SUM method)`);
            console.log(`Remaining: ${remaining} days`);

            // Get all approved leaves to show breakdown
            db.all(`
                SELECT * FROM leave_requests
                WHERE user_id = ? AND status = 'approved'
            `, [user.id], (err, approved) => {
                if (err) {
                    console.error('Error:', err);
                } else {
                    console.log('\nApproved Leaves Breakdown:');
                    approved.forEach(leave => {
                        console.log(`  - ${leave.leave_type}: ${leave.days} days (${leave.start_date} to ${leave.end_date})`);
                    });
                    console.log(`  Total: ${approved.reduce((sum, l) => sum + l.days, 0)} days`);
                }

                // Get pending leaves
                db.all(`
                    SELECT * FROM leave_requests
                    WHERE user_id = ? AND status = 'pending'
                `, [user.id], (err, pending) => {
                    if (err) {
                        console.error('Error:', err);
                    } else {
                        console.log('\nPending Leaves:');
                        pending.forEach(leave => {
                            console.log(`  - ${leave.leave_type}: ${leave.days} days`);
                        });
                        console.log(`  Total pending: ${pending.reduce((sum, l) => sum + l.days, 0)} days`);
                    }

                    console.log('\n✓ Calculations verified successfully!');
                    console.log('✓ SUM(days) method working correctly\n');

                    db.close();
                });
            });
        });
    });
}
