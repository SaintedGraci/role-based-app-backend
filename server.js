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
        
        console.log('New user registered:', { id: userId, username, role });
        res.status(201).json({ message: 'User registered successfully' });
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
                role: user.role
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


app.get('/api/employees', authenticateToken, async (req, res) => {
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

app.get('/api/employees/edit/:id', authenticateToken, async (req, res) => {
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