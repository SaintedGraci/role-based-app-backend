const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const db = require('./config/db');

const app = express();
const PORT = 3000;
const secretKey = 'your_secret_key';

app.use(express.json());
app.use(express.static('public'));
app.use(cors());



// Register API
app.post('/api/register', async (req, res) => { 
    try {
        const { username, password, role } = req.body;

        if (!username || !password || !role) {
            return res.status(400).json({ message: 'Username, password, and role are required' });
        }

        // Check if user already exists
        const existingUser = await db.findUserByUsername(username);
        if (existingUser) {
            return res.status(400).json({ message: 'Username already exists' });
        }

        // Hash password and create user
        const hashedPassword = await bcrypt.hash(password, 10);
        const userId = await db.createUser(username, hashedPassword, role);
        
        console.log('New user registered:', { id: userId, username, role, verified: false });
        res.status(201).json({ 
            message: 'User registered successfully. Please wait for admin verification before logging in.',
            requiresVerification: role === 'user'
        });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ message: error.message || 'Registration failed' });
    }
});

// Login API
app.post('/api/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({ message: 'Username and password are required' });
        }

        console.log('Login attempt for username:', username);

        // Check if user exists
        const user = await db.findUserByUsername(username);
        if (!user) {
            console.log('User not found');
            return res.status(401).json({ message: 'Invalid username or password' });
        }

        // Check if password matches
        const isPasswordCorrect = await bcrypt.compare(password, user.password);
        if (!isPasswordCorrect) {
            console.log('Password incorrect');
            return res.status(401).json({ message: 'Invalid username or password' });
        }

        // Check if account is verified (skip for admin accounts)
        if (user.role !== 'admin' && !user.is_verified) {
            console.log('Account not verified');
            return res.status(403).json({ 
                message: 'Your account is not verified by the admin. Please wait until it is verified.',
                verified: false
            });
        }

        // Generate JWT token
        const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, secretKey, { expiresIn: '1h' });
        
        // Determine redirect URL based on role
        const redirectUrl = user.role === 'admin' ? 'adminDashboard.html' : 'profile.html';
        
        console.log('Login successful for user:', username, 'Role:', user.role);
        
        res.json({ 
            token,
            user: {
                id: user.id,
                username: user.username,
                role: user.role,
                is_verified: user.is_verified
            },
            redirectUrl,
            isAdmin: user.role === 'admin',
            message: `Welcome ${user.role === 'admin' ? 'Admin' : 'User'} ${user.username}!`
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Login failed' });
    }
});



// Profile API
app.get('/api/profile', authenticateToken, async (req, res) => {
    try {
        const user = await db.findUserById(req.user.id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.json({ id: user.id, username: user.username, role: user.role });
    } catch (error) {
        console.error('Profile error:', error);
        res.status(500).json({ message: 'Failed to get profile' });
    }
});

// Admin dashboard API
app.get('/api/admin/dashboard', authenticateToken, authorizateRoles(['admin']), async (req, res) => {
    try {
        const users = await db.getAllUsers();
        res.json({ 
            message: 'Welcome to the admin dashboard',
            totalUsers: users.length,
            users: users
        });
    } catch (error) {
        console.error('Admin dashboard error:', error);
        res.status(500).json({ message: 'Failed to load dashboard' });
    }
});

// Admin accounts management endpoints
app.get('/api/admin/accounts', authenticateToken, authorizateRoles(['admin']), async (req, res) => {
    try {
        const accounts = await db.getAllUsersWithVerification();
        res.json(accounts);
    } catch (error) {
        console.error('Admin accounts error:', error);
        res.status(500).json({ message: 'Failed to get accounts' });
    }
});

app.put('/api/admin/accounts/:id', authenticateToken, authorizateRoles(['admin']), async (req, res) => {
    try {
        const accountId = req.params.id;
        const { username, role, is_verified } = req.body;
        
        if (!username || !role || is_verified === undefined) {
            return res.status(400).json({ message: 'Username, role, and verification status are required' });
        }
        
        const updated = await db.updateUserAccount(accountId, username, role, is_verified);
        
        if (updated) {
            res.json({ 
                message: 'Account updated successfully',
                account: { id: accountId, username, role, is_verified }
            });
        } else {
            res.status(404).json({ message: 'Account not found' });
        }
    } catch (error) {
        console.error('Account update error:', error);
        res.status(500).json({ message: error.message || 'Failed to update account' });
    }
});

app.delete('/api/admin/accounts/:id', authenticateToken, authorizateRoles(['admin']), async (req, res) => {
    try {
        const accountId = req.params.id;
        const deleted = await db.deleteUserAccount(accountId);
        
        if (deleted) {
            res.json({ message: 'Account deleted successfully' });
        } else {
            res.status(404).json({ message: 'Account not found' });
        }
    } catch (error) {
        console.error('Account deletion error:', error);
        res.status(500).json({ message: 'Failed to delete account' });
    }
});

// Guest content API
app.get('/api/content/guest', (req, res) => {
    res.json({ message: 'Welcome, guest! This content is accessible to everyone.' });
});

// Employees API - Get all employees from employees table
app.get('/api/employees', authenticateToken, authorizateRoles(['admin']), async (req, res) => {
    try {
        const employees = await db.getEmployees();
        res.json({ 
            message: 'Employees retrieved successfully',
            totalEmployees: employees.length,
            employees: employees
        });
    } catch (error) {
        console.error('Employees API error:', error);
        res.status(500).json({ message: 'Failed to retrieve employees' });
    }
});

// Register Employee API - Admin can register new employees
app.post('/api/employees/register', authenticateToken, authorizateRoles(['admin']), async (req, res) => {
    try {
        const { name, position, department } = req.body;

        if (!name || !position || !department) {
            return res.status(400).json({ message: 'Name, position, and department are required' });
        }

        // Create employee
        const employeeId = await db.createEmployee(name, position, department);
        
        console.log('New employee registered by admin:', { id: employeeId, name, position, department });
        res.status(201).json({ 
            message: 'Employee registered successfully',
            employee: {
                id: employeeId,
                name: name,
                position: position,
                department: department
            }
        });
    } catch (error) {
        console.error('Employee registration error:', error);
        res.status(500).json({ message: error.message || 'Employee registration failed' });
    }
});

// Delete Employee API
app.delete('/api/employees/:id', authenticateToken, authorizateRoles(['admin']), async (req, res) => {
    try {
        const employeeId = req.params.id;
        const deleted = await db.deleteEmployee(employeeId);
        
        if (deleted) {
            res.json({ message: 'Employee deleted successfully' });
        } else {
            res.status(404).json({ message: 'Employee not found' });
        }
    } catch (error) {
        console.error('Employee deletion error:', error);
        res.status(500).json({ message: 'Failed to delete employee' });
    }
});

// Get Single Employee API (for editing)
app.get('/api/employees/:id', authenticateToken, authorizateRoles(['admin']), async (req, res) => {
    try {
        const employeeId = req.params.id;
        const employee = await db.getEmployeeById(employeeId);
        
        if (employee) {
            res.json({ employee });
        } else {
            res.status(404).json({ message: 'Employee not found' });
        }
    } catch (error) {
        console.error('Get employee error:', error);
        res.status(500).json({ message: 'Failed to get employee' });
    }
});

// Update Employee API
app.put('/api/employees/:id', authenticateToken, authorizateRoles(['admin']), async (req, res) => {
    try {
        const employeeId = req.params.id;
        const { name, position, department } = req.body;

        if (!name || !position || !department) {
            return res.status(400).json({ message: 'Name, position, and department are required' });
        }

        const updated = await db.updateEmployee(employeeId, name, position, department);
        
        if (updated) {
            res.json({ 
                message: 'Employee updated successfully',
                employee: { id: employeeId, name, position, department }
            });
        } else {
            res.status(404).json({ message: 'Employee not found' });
        }
    } catch (error) {
        console.error('Employee update error:', error);
        res.status(500).json({ message: 'Failed to update employee' });
    }
});


app.get('/api/employees', authenticateToken, authorizateRoles(['admin']), async (req, res) => {
    try {
        const user = await db.findUserById(req.user.id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.json(await db.getAllEmployees());
    } catch (error) {
        console.error('Employees error:', error);
        res.status(500).json({ message: 'Failed to get employees' });
    }
});

app.get('/api/employees/edit/:id', authenticateToken, authorizateRoles(['admin']), async (req, res) => {
    try {
        const user = await db.findUserById(req.user.id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.json(await db.editEmployee(req.params.id, req.body.username, req.body.position, req.body.department));
    } catch (error) {
        console.error('Employee edit error:', error);
        res.status(500).json({ message: 'Failed to get employee' });
    }
});






//deparatments
app.get('/api/departments', authenticateToken, authorizateRoles(['admin']), async (req, res) => {
    try {
        const departments = await db.getAllDepartments();
        res.json({ 
            message: 'Departments retrieved successfully',
            totalDepartments: departments.length,
            departments: departments
        });
    }
    catch (error) {
        console.error('Departments error:', error);
        res.status(500).json({ message: 'Failed to get departments' });
    }

});


app.post('/api/register/department', authenticateToken, authorizateRoles(['admin']), async (req, res) => {
    try {
        const { name, description } = req.body;

        if (!name) {
            return res.status(400).json({ message: 'Department name is required' });
        }

        const departmentId = await db.createDepartment(name, description);
        res.status(201).json({ 
            message: 'Department created successfully',
            department: {
                id: departmentId,
                name: name,
                description: description || ''
            }
        });
    }
    catch (error) {
        console.error('Department creation error:', error);
        res.status(500).json({ message: error.message || 'Failed to create department' });
    }
});

app.get('/api/departments/:id', authenticateToken, authorizateRoles(['admin']), async (req, res) => {
    try {
        const department = await db.getDepartmentById(req.params.id);
        if (department) {
            res.json({ department });
        } else {
            res.status(404).json({ message: 'Department not found' });
        }
    }
    catch (error) {
        console.error('Department error:', error);
        res.status(500).json({ message: 'Failed to get department' });
    }
});

app.put('/api/departments/update/:id', authenticateToken, authorizateRoles(['admin']), async (req, res) => {
    try {
        const { name, description } = req.body;

        if (!name) {
            return res.status(400).json({ message: 'Department name is required' });
        }

        const updated = await db.updateDepartment(req.params.id, name, description);
        
        if (updated) {
            res.json({ 
                message: 'Department updated successfully',
                department: { id: req.params.id, name, description }
            });
        } else {
            res.status(404).json({ message: 'Department not found' });
        }
    }
    catch (error) {
        console.error('Department update error:', error);
        res.status(500).json({ message: error.message || 'Failed to update department' });
    }
});


app.delete('/api/departments/delete/:id', authenticateToken, authorizateRoles(['admin']), async (req, res) => {
    try {
        const deleted = await db.deleteDepartment(req.params.id);
        
        if (deleted) {
            res.json({ message: 'Department deleted successfully' });
        } else {
            res.status(404).json({ message: 'Department not found' });
        }
    }
    catch (error) {
        console.error('Department deletion error:', error);
        res.status(500).json({ message: error.message || 'Failed to delete department' });
    }
});


//Request API

app.get('/api/requests', authenticateToken, async (req, res) => {
    try {
        let requests;
        if (req.user.role === 'admin') {
            requests = await db.getAllRequests();
        } else {
            requests = await db.fetchAllRequestsByUser(req.user.id);
        }
        
        // Convert database column names to frontend format
        const formattedRequests = requests.map(req => ({
            id: req.id,
            userId: req.user_id,
            requestType: req.request_type,
            purpose: req.purpose,
            status: req.status,
            created_at: req.created_at
        }));
        
        res.json(formattedRequests);
    }
    catch (error) {
        console.error('Requests error:', error);
        res.status(500).json({ message: 'Failed to get requests' });
    }
});

app.get('/api/requests/:id', authenticateToken, authorizateRoles(['user']), async (req, res) => {
    try {
        const request = await db.getRequestById(req.params.id);
        if (request) {
            res.json({ request });
        } else {
            res.status(404).json({ message: 'Request not found' });
        }
    }
    catch (error) {
        console.error('Request error:', error);
        res.status(500).json({ message: 'Failed to get request' });
    }
});


app.post('/api/requests/register', authenticateToken, authorizateRoles(['user']), async (req, res) => {
    try {
        const { userId, requestType, purpose } = req.body;

        if (!userId || !requestType || !purpose) {
            return res.status(400).json({ message: 'User ID, request type, and purpose are required' });
        }

        const requestId = await db.createRequest(userId, requestType, purpose);
        res.status(201).json({ 
            message: 'Request created successfully',
            request: {
                id: requestId,
                userId: userId,
                requestType: requestType,
                purpose: purpose
            }
        });
    }
    catch (error) {
        console.error('Request creation error:', error);
        res.status(500).json({ message: error.message || 'Failed to create request' });
    }
});

app.delete('/api/requests/:id', authenticateToken, authorizateRoles(['user']), async (req, res) => {
    try {
        const deleted = await db.deleteRequest(req.params.id);
        
        if (deleted) {
            res.json({ message: 'Request deleted successfully' });
        } else {
            res.status(404).json({ message: 'Request not found' });
        }
    }
    catch (error) {
        console.error('Request deletion error:', error);
        res.status(500).json({ message: 'Failed to delete request' });
    }
});

// Admin-specific endpoint to get all requests with user details
app.get('/api/admin/requests', authenticateToken, authorizateRoles(['admin']), async (req, res) => {
    try {
        const requests = await db.getAllRequestsWithUserDetails();
        
        // Convert database column names to frontend format
        const formattedRequests = requests.map(req => ({
            id: req.id,
            userId: req.user_id,
            username: req.username,
            requestType: req.request_type,
            purpose: req.purpose,
            status: req.status,
            created_at: req.created_at
        }));
        
        res.json(formattedRequests);
    }
    catch (error) {
        console.error('Admin requests error:', error);
        res.status(500).json({ message: 'Failed to get requests' });
    }
});

// Admin endpoint to update request status
app.put('/api/admin/requests/:id/status', authenticateToken, authorizateRoles(['admin']), async (req, res) => {
    try {
        const requestId = req.params.id;
        const { status } = req.body;
        
        if (!status || !['pending', 'approved', 'rejected', 'cancelled'].includes(status)) {
            return res.status(400).json({ message: 'Valid status is required (pending, approved, rejected, cancelled)' });
        }
        
        const updated = await db.updateRequestStatus(requestId, status);
        
        if (updated) {
            res.json({ 
                message: 'Request status updated successfully',
                requestId: requestId,
                status: status
            });
        } else {
            res.status(404).json({ message: 'Request not found' });
        }
    }
    catch (error) {
        console.error('Status update error:', error);
        res.status(500).json({ message: error.message || 'Failed to update status' });
    }
});

app.put('/api/requests/:id', authenticateToken, authorizateRoles(['user']), async (req, res) => {
    try {
        const requestId = req.params.id;
        const { userId, requestType, purpose } = req.body;        
        
        if (!userId || !requestType || !purpose) {
            return res.status(400).json({ message: 'User ID, request type, and purpose are required' });
        }
        
        const updated = await db.updateRequest(requestId, userId, requestType, purpose);
        
        if (updated) {
            res.json({ 
                message: 'Request updated successfully',
                request: { id: requestId, userId, requestType, purpose }
            });
        } else {
            res.status(404).json({ message: 'Request not found' });
        }
    }
    catch (error) {
        console.error('Request update error:', error);
        res.status(500).json({ message: 'Failed to update request' });
    }
});







// Middleware functions
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ err: 'No token provided' });
    }

    jwt.verify(token, secretKey, (err, user) => {
        if (err) {
            return res.status(403).json({ err: 'Invalid token' });
        }
        req.user = user;
        next();
    });
}

function authorizateRoles(roles) {
    return (req, res, next) => {    
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ message: 'Access denied' });
        }
        next();
    }
}







app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
    console.log('Using MySQL database for user storage');
    console.log('Default accounts:');
    console.log('- Admin: username=admin, password=adminpass');
    console.log('- User: username=user, password=userpass');
});