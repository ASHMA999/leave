const express = require('express');
const session = require('express-session');
const bodyParser = require('body-parser');
const bcrypt = require('bcryptjs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const moment = require('moment');

const app = express();
const PORT = process.env.PORT || 3000;

// Database connection
const db = new sqlite3.Database('./database/leave_management.db');

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(express.static('public'));
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Session configuration
app.use(session({
    secret: 'your-secret-key-change-this-in-production',
    resave: false,
    saveUninitialized: false,
    cookie: { 
        secure: false, // set to true in production with HTTPS
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
}));

// MONTHLY LEAVE CALCULATION FUNCTION - CORE OF THE SYSTEM
function calculateMonthlyLeaveAllowance(hireDate) {
    // Parse hire date
    const hire = moment(hireDate);
    const today = moment();
    
    // If hire date is in the future, no leaves yet
    if (hire.isAfter(today)) {
        return 0;
    }
    
    // Calculate the number of months from hire date to today
    // Each month = 1 day of leave
    let totalMonths = 0;
    let currentMonth = hire.clone().startOf('month');
    const todayMonth = today.clone().startOf('month');
    
    // Count each month from hire month to current month
    while (currentMonth.isSameOrBefore(todayMonth)) {
        totalMonths++;
        currentMonth.add(1, 'month');
    }
    
    return totalMonths; // Each month = 1 day of leave
}

// Calculate used leaves for a user
async function calculateUsedLeaves(userId) {
    return new Promise((resolve, reject) => {
        db.get(`
            SELECT COALESCE(SUM(days), 0) as used_leaves
            FROM leave_requests
            WHERE user_id = ? AND status = 'approved'
        `, [userId], (err, result) => {
            if (err) {
                reject(err);
            } else {
                resolve(result.used_leaves || 0);
            }
        });
    });
}

// Authentication middleware
const requireAuth = (req, res, next) => {
    if (!req.session.userId) {
        return res.redirect('/login');
    }
    next();
};

const requireManager = (req, res, next) => {
    if (!req.session.userId || req.session.role !== 'manager') {
        return res.status(403).send('Access denied. Manager privileges required.');
    }
    next();
};

// Routes

// Home route
app.get('/', (req, res) => {
    if (req.session.userId) {
        res.redirect('/dashboard');
    } else {
        res.redirect('/login');
    }
});

// Login page
app.get('/login', (req, res) => {
    res.render('login', { error: null });
});

// Login post
app.post('/login', async (req, res) => {
    const { username, password } = req.body;
    
    db.get('SELECT * FROM users WHERE username = ?', [username], async (err, user) => {
        if (err) {
            return res.render('login', { error: 'Database error' });
        }
        
        if (!user) {
            return res.render('login', { error: 'Invalid username or password' });
        }
        
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.render('login', { error: 'Invalid username or password' });
        }
        
        // Set session
        req.session.userId = user.id;
        req.session.username = user.username;
        req.session.role = user.role;
        req.session.name = user.full_name;
        req.session.hireDate = user.hire_date;
        
        res.redirect('/dashboard');
    });
});

// Dashboard
app.get('/dashboard', requireAuth, async (req, res) => {
    const userId = req.session.userId;
    const role = req.session.role;
    
    // Get user's full info including hire date
    const userInfo = await new Promise((resolve, reject) => {
        db.get('SELECT * FROM users WHERE id = ?', [userId], (err, user) => {
            if (err) reject(err);
            else resolve(user);
        });
    });
    
    // Calculate monthly leave allowance
    const totalAllowance = calculateMonthlyLeaveAllowance(userInfo.hire_date);
    const usedLeaves = await calculateUsedLeaves(userId);
    const remainingLeaves = totalAllowance - usedLeaves;
    
    if (role === 'manager') {
        // Manager dashboard - show all pending requests
        db.all(`
            SELECT lr.*, u.full_name, u.username, u.hire_date
            FROM leave_requests lr
            JOIN users u ON lr.user_id = u.id
            WHERE lr.status = 'pending'
            ORDER BY lr.created_at DESC
        `, (err, pendingRequests) => {
            if (err) {
                console.error(err);
                pendingRequests = [];
            }
            
            db.all(`
                SELECT lr.*, u.full_name, u.username, u.hire_date
                FROM leave_requests lr
                JOIN users u ON lr.user_id = u.id
                WHERE lr.status != 'pending'
                ORDER BY lr.created_at DESC
                LIMIT 20
            `, (err, recentRequests) => {
                if (err) {
                    console.error(err);
                    recentRequests = [];
                }
                
                res.render('dashboard', {
                    user: req.session,
                    userInfo,
                    pendingRequests,
                    recentRequests,
                    totalAllowance,
                    usedLeaves,
                    remainingLeaves
                });
            });
        });
    } else {
        // Employee dashboard - show their requests
        db.all(`
            SELECT * FROM leave_requests 
            WHERE user_id = ?
            ORDER BY created_at DESC
        `, [userId], (err, userRequests) => {
            if (err) {
                console.error(err);
                userRequests = [];
            }
            
            res.render('dashboard', {
                user: req.session,
                userInfo,
                userRequests,
                totalAllowance,
                usedLeaves,
                remainingLeaves,
                pendingRequests: [],
                recentRequests: []
            });
        });
    }
});

// Apply for leave
app.get('/apply-leave', requireAuth, async (req, res) => {
    // Get user's hire date and calculate allowance
    const userInfo = await new Promise((resolve, reject) => {
        db.get('SELECT * FROM users WHERE id = ?', [req.session.userId], (err, user) => {
            if (err) reject(err);
            else resolve(user);
        });
    });
    
    const totalAllowance = calculateMonthlyLeaveAllowance(userInfo.hire_date);
    const usedLeaves = await calculateUsedLeaves(req.session.userId);
    const remainingLeaves = totalAllowance - usedLeaves;
    
    res.render('apply-leave', { 
        user: req.session, 
        userInfo,
        totalAllowance,
        remainingLeaves,
        error: null, 
        success: null 
    });
});

app.post('/apply-leave', requireAuth, async (req, res) => {
    const { leave_type, start_date, end_date, reason } = req.body;
    const userId = req.session.userId;
    
    // Get user info
    const userInfo = await new Promise((resolve, reject) => {
        db.get('SELECT * FROM users WHERE id = ?', [userId], (err, user) => {
            if (err) reject(err);
            else resolve(user);
        });
    });
    
    const totalAllowance = calculateMonthlyLeaveAllowance(userInfo.hire_date);
    const usedLeaves = await calculateUsedLeaves(userId);
    const remainingLeaves = totalAllowance - usedLeaves;
    
    // Calculate days
    const start = moment(start_date);
    const end = moment(end_date);
    const days = end.diff(start, 'days') + 1;
    
    if (days <= 0) {
        return res.render('apply-leave', {
            user: req.session,
            userInfo,
            totalAllowance,
            remainingLeaves,
            error: 'Invalid date range',
            success: null
        });
    }
    
    if (days > remainingLeaves) {
        return res.render('apply-leave', {
            user: req.session,
            userInfo,
            totalAllowance,
            remainingLeaves,
            error: `You only have ${remainingLeaves} days remaining. Cannot apply for ${days} days.`,
            success: null
        });
    }
    
    db.run(`
        INSERT INTO leave_requests (user_id, leave_type, start_date, end_date, reason, days, status)
        VALUES (?, ?, ?, ?, ?, ?, 'pending')
    `, [userId, leave_type, start_date, end_date, reason, days], (err) => {
        if (err) {
            console.error(err);
            return res.render('apply-leave', {
                user: req.session,
                userInfo,
                totalAllowance,
                remainingLeaves,
                error: 'Failed to submit leave request',
                success: null
            });
        }
        
        res.render('apply-leave', {
            user: req.session,
            userInfo,
            totalAllowance,
            remainingLeaves: remainingLeaves - days,
            error: null,
            success: 'Leave request submitted successfully!'
        });
    });
});

// Manage users (Manager only)
app.get('/manage-users', requireManager, (req, res) => {
    db.all('SELECT id, username, full_name, email, role, hire_date FROM users ORDER BY full_name', async (err, users) => {
        if (err) {
            console.error(err);
            users = [];
        }
        
        // Calculate leave allowance for each user
        for (let user of users) {
            user.totalAllowance = calculateMonthlyLeaveAllowance(user.hire_date);
            user.usedLeaves = await calculateUsedLeaves(user.id);
            user.remainingLeaves = user.totalAllowance - user.usedLeaves;
        }
        
        res.render('manage-users', {
            user: req.session,
            users,
            error: null,
            success: null
        });
    });
});

// Add user (Manager only)
app.post('/add-user', requireManager, async (req, res) => {
    const { username, password, full_name, email, role, hire_date } = req.body;
    
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    
    db.run(`
        INSERT INTO users (username, password, full_name, email, role, hire_date)
        VALUES (?, ?, ?, ?, ?, ?)
    `, [username, hashedPassword, full_name, email, role, hire_date], (err) => {
        if (err) {
            if (err.message.includes('UNIQUE')) {
                return res.json({ success: false, message: 'Username already exists' });
            }
            return res.json({ success: false, message: 'Failed to add user' });
        }
        
        res.json({ success: true, message: 'User added successfully' });
    });
});

// Delete user (Manager only)
app.delete('/delete-user/:id', requireManager, (req, res) => {
    const userId = req.params.id;
    
    // Don't allow deleting yourself
    if (userId == req.session.userId) {
        return res.json({ success: false, message: 'Cannot delete your own account' });
    }
    
    db.run('DELETE FROM users WHERE id = ?', [userId], (err) => {
        if (err) {
            return res.json({ success: false, message: 'Failed to delete user' });
        }
        
        res.json({ success: true, message: 'User deleted successfully' });
    });
});

// Approve/Reject leave (Manager only)
app.post('/update-leave-status', requireManager, (req, res) => {
    const { requestId, status, manager_comment } = req.body;
    
    db.run(`
        UPDATE leave_requests 
        SET status = ?, manager_comment = ?, approved_by = ?, approved_at = CURRENT_TIMESTAMP
        WHERE id = ?
    `, [status, manager_comment, req.session.userId, requestId], (err) => {
        if (err) {
            return res.json({ success: false, message: 'Failed to update status' });
        }
        
        res.json({ success: true, message: `Leave request ${status}` });
    });
});

// My leaves
app.get('/my-leaves', requireAuth, async (req, res) => {
    // Get user info
    const userInfo = await new Promise((resolve, reject) => {
        db.get('SELECT * FROM users WHERE id = ?', [req.session.userId], (err, user) => {
            if (err) reject(err);
            else resolve(user);
        });
    });
    
    const totalAllowance = calculateMonthlyLeaveAllowance(userInfo.hire_date);
    const usedLeaves = await calculateUsedLeaves(req.session.userId);
    
    db.all(`
        SELECT * FROM leave_requests 
        WHERE user_id = ?
        ORDER BY created_at DESC
    `, [req.session.userId], (err, leaves) => {
        if (err) {
            console.error(err);
            leaves = [];
        }
        
        res.render('my-leaves', {
            user: req.session,
            userInfo,
            leaves,
            totalAllowance,
            usedLeaves,
            remainingLeaves: totalAllowance - usedLeaves
        });
    });
});

// All leaves (Manager only)
app.get('/all-leaves', requireManager, (req, res) => {
    db.all(`
        SELECT lr.*, u.full_name, u.username, u.hire_date
        FROM leave_requests lr
        JOIN users u ON lr.user_id = u.id
        ORDER BY lr.created_at DESC
    `, async (err, leaves) => {
        if (err) {
            console.error(err);
            leaves = [];
        }
        
        // Calculate allowances for each user
        for (let leave of leaves) {
            leave.userAllowance = calculateMonthlyLeaveAllowance(leave.hire_date);
        }
        
        res.render('all-leaves', {
            user: req.session,
            leaves
        });
    });
});

// Monthly leave report
app.get('/monthly-report', requireManager, (req, res) => {
    const currentMonth = moment().format('MMMM YYYY');
    
    db.all(`
        SELECT u.*, 
               COUNT(CASE WHEN lr.status = 'approved' THEN 1 END) as used_leaves_total
        FROM users u
        LEFT JOIN leave_requests lr ON u.id = lr.user_id
        GROUP BY u.id
        ORDER BY u.full_name
    `, async (err, users) => {
        if (err) {
            console.error(err);
            users = [];
        }
        
        // Calculate monthly allowances
        for (let user of users) {
            user.totalAllowance = calculateMonthlyLeaveAllowance(user.hire_date);
            user.remainingLeaves = user.totalAllowance - (user.used_leaves_total || 0);
            user.monthsEmployed = moment().diff(moment(user.hire_date), 'months') + 1;
        }
        
        res.render('monthly-report', {
            user: req.session,
            users,
            currentMonth
        });
    });
});

// Logout
app.get('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error(err);
        }
        res.redirect('/login');
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log('Leave Management System (Monthly Accrual) started successfully!');
});
