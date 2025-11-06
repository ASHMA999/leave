# Monthly Leave Management System

A sophisticated web-based Leave Management System that calculates leave allowances on a **MONTHLY BASIS**. Each employee earns 1 day of leave per month from their hire date - NO ANNUAL CALCULATIONS!

## 🌟 KEY FEATURE: MONTHLY LEAVE ACCRUAL

This system is built specifically for organizations that want to manage leaves on a monthly basis:

- **Monthly Accrual Rate**: 1 day per month from hire date
- **No Annual Calculations**: Everything is calculated monthly
- **Hire Date Based**: Leave allowance starts accumulating from the employee's hire date
- **Monthly Updates**: Allowances automatically increase each month
- **Real-time Calculations**: Shows exact monthly allowance based on employment duration

## 📅 How Monthly Calculation Works

### Example Scenarios:
1. **Employee hired July 29, 2025** (Today: September 17, 2025)
   - July 2025: 1 day (hired in July)
   - August 2025: 1 day
   - September 2025: 1 day
   - **Total: 3 days**
   - On October 1, 2025: Will have 4 days

2. **Employee hired January 1, 2025**
   - 9 months employed = 9 days total allowance

3. **New employee hired today**
   - 1 day for current month
   - Will get another day next month

## ✨ Features

### For Employees
- 🗓️ **Monthly Leave Balance**: See your total monthly accumulated leaves
- 📊 **Hire Date Display**: Always shows when you were hired
- 📈 **Monthly Forecast**: See upcoming monthly accruals
- 📝 **Leave Applications**: Apply for leaves up to your available balance
- 🔄 **Real-time Balance**: Balance updates based on months employed
- 📅 **Next Accrual Date**: Shows when you'll get your next leave day

### For Managers
- ✅ **Approve/Reject Requests**: Manage leave requests with comments
- 👥 **User Management**: Add/remove employees with hire dates
- 📊 **Monthly Reports**: Comprehensive monthly leave reports
- 📈 **Leave Statistics**: Track organization-wide leave usage
- 🗓️ **Employee Allowances**: See each employee's monthly allowance
- 📋 **Projection Reports**: 3-month leave projections

### System Features
- 🎯 **100% Monthly Based**: No annual calculations anywhere
- 📅 **Hire Date Tracking**: Every user has a hire date
- 🔢 **Automatic Calculation**: Monthly allowance auto-calculated
- 🔒 **Secure Authentication**: Bcrypt password encryption
- 📱 **Responsive Design**: Works on all devices
- 🗄️ **SQLite Database**: No external database needed

## 📋 Prerequisites

- Node.js (v14 or higher)
- npm (Node Package Manager)

## 🚀 Installation

1. **Extract the files** to your desired directory

2. **Navigate to the project directory:**
   ```bash
   cd leave-management-system
   ```

3. **Install dependencies:**
   ```bash
   npm install
   ```

4. **Initialize the database:**
   ```bash
   npm run init-db
   ```
   This creates the database with sample employees with different hire dates.

5. **Start the application:**
   ```bash
   npm start
   ```

6. **Access the application:**
   Open your browser: `http://localhost:3000`

## 👤 Default Login Credentials

All passwords: **password123**

### Manager Account
- **Username:** manager
- **Hired:** 2 years ago (24+ days allowance)

### Employee Accounts
- **emp001** - Jane Smith (Hired: July 29, 2025 - 3 days allowance as of Sept 17, 2025)
- **emp002** - Bob Johnson (Hired: 6 months ago - 6 days allowance)
- **emp003** - Alice Williams (Hired: 1 year ago - 12 days allowance)
- **emp004** - David Brown (Hired: This month - 1 day allowance)
- **emp005** - Sarah Davis (Hired: Last month - 2 days allowance)

## 📂 Project Structure

```
leave-management-system/
│
├── database/               # SQLite database
│   └── leave_management.db # Database with monthly calculations
│
├── public/                 
│   ├── css/
│   │   └── style.css      # Styles with monthly theme
│   └── js/
│       └── main.js        # Client-side monthly calculations
│
├── scripts/
│   └── init-db.js         # Database init with hire dates
│
├── views/                 
│   ├── partials/
│   │   └── navbar.ejs     # Navigation with hire date display
│   ├── login.ejs          
│   ├── dashboard.ejs      # Dashboard with monthly calculations
│   ├── apply-leave.ejs    # Leave application with balance check
│   ├── my-leaves.ejs      # Employee leaves with forecast
│   ├── all-leaves.ejs     # All leaves with allowances
│   ├── manage-users.ejs   # User management with hire dates
│   └── monthly-report.ejs # Monthly accrual report
│
├── .env                   # Environment variables
├── .gitignore            # Git ignore file
├── package.json          
├── server.js             # Server with monthly calculation logic
└── README.md            # This file
```

## 💡 Usage Guide

### For Employees

1. **Login** and see your hire date and monthly allowance
2. **Check Dashboard**: 
   - Your hire date
   - Months employed
   - Total monthly allowance (1 day × months)
   - Available balance
3. **Apply for Leave**:
   - See your monthly balance
   - Can only apply up to available days
   - Get reminder of next accrual date
4. **Track Leaves**:
   - View all your leave requests
   - See monthly forecast for next 3 months

### For Managers

1. **Dashboard Overview**:
   - See pending requests with employee hire dates
   - View each employee's monthly allowance
2. **Manage Users**:
   - Add employees with specific hire dates
   - See months employed for each user
   - View total allowance per employee
3. **Monthly Report**:
   - Comprehensive monthly accrual report
   - See all employees' hire dates and allowances
   - 3-month projection of leave accruals
   - Organization-wide statistics

## 🔧 Configuration

Edit `.env` file:
```env
PORT=3000
SESSION_SECRET=your-secret-key
# NO ANNUAL LEAVE SETTINGS - EVERYTHING IS MONTHLY!
```

## 📊 Monthly Calculation Details

### The Formula
```
Total Allowance = Number of months from hire date to today
```

### Examples:
- Hired Jan 1, today Sept 17: 9 months = 9 days
- Hired July 29, today Sept 17: 3 months = 3 days
- Hired Sept 15, today Sept 17: 1 month = 1 day

### Monthly Accrual Rules:
1. Employees earn 1 day per calendar month
2. Accrual starts from hire month
3. No partial month calculations
4. Balance accumulates indefinitely
5. Updates automatically each month

## 🔒 Security Features

- Password hashing with bcrypt
- Session-based authentication
- Input validation
- SQL injection prevention
- XSS protection
- Hire date validation (cannot be future)

## 🗄️ Database Schema

### Users Table
- id
- username (unique)
- password (hashed)
- full_name
- email
- role (employee/manager)
- **hire_date** (DATE) - Critical for monthly calculations
- created_at

### Leave Requests Table
- id
- user_id
- leave_type
- start_date
- end_date
- days
- reason
- status
- manager_comment
- approved_by
- approved_at
- created_at

## 🐛 Troubleshooting

### Issue: Wrong leave calculation
- Check the hire date in the database
- Verify today's date on the server
- Calculation is: months from hire date × 1

### Issue: Can't apply for leave
- Check your available balance
- Ensure you have remaining days
- Cannot apply for more than available

### Issue: Database errors
- Delete `/database` folder
- Run `npm run init-db` again
- Check for date format issues

## 🚀 API Endpoints

- `POST /login` - Authentication
- `GET /dashboard` - Dashboard with monthly calculations
- `POST /apply-leave` - Submit leave (validates monthly balance)
- `GET /my-leaves` - Personal leaves with forecast
- `GET /all-leaves` - All leaves (manager)
- `GET /monthly-report` - Monthly accrual report (manager)
- `POST /add-user` - Add user with hire date
- `POST /update-leave-status` - Approve/reject

## 📈 Monthly Reports Include

1. **Employee Monthly Summary**
   - Hire date
   - Months employed
   - Total allowance
   - Used leaves
   - Remaining balance

2. **Organization Statistics**
   - Total allocated days
   - Average months employed
   - Balance distribution

3. **3-Month Projection**
   - Future accruals
   - Projected balances

## ✅ Why This System is Different

❌ **NO ANNUAL LEAVE CALCULATIONS**
✅ **100% MONTHLY BASED**

- Calculates from hire date, not year start
- Shows months employed, not years
- Displays total monthly allowance, not annual
- Updates monthly, not yearly
- Perfect for organizations with monthly leave policies

## 📝 Future Enhancements

- Email notifications for monthly accruals
- Carry-over policies (monthly based)
- Department-wise monthly reports
- Leave encashment (monthly calculation)
- Public holiday integration
- Mobile app with monthly view

## 🆘 Support

For issues:
1. Verify hire dates are set correctly
2. Check monthly calculations match expected
3. Ensure date formats are correct
4. Review the monthly report for accuracy

## 📜 License

MIT License - Modify for your organization's monthly leave policy

## 🙏 Important Note

This system was specifically created because existing systems focus on annual leave calculations. This is a TRUE MONTHLY LEAVE SYSTEM where everything revolves around monthly accruals from hire date.

**Remember**: 
- 1 employee = 1 day per month from hire date
- No annual calculations anywhere
- Everything is MONTHLY!

---

**Created with focus on MONTHLY LEAVE MANAGEMENT - No Annual Calculations!**
