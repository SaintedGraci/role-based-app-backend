const mysql = require('mysql2/promise');

// Database configuration
const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: 'Johnmarvinsalazar&$', 
    database: 'role_based_app',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
};

// Create connection pool
const pool = mysql.createPool(dbConfig);

// Database functions
const db = {
    // Find user by username
    async findUserByUsername(username) {
        try {
            const [rows] = await pool.execute(
                'SELECT * FROM users WHERE username = ?',
                [username]
            );
            return rows[0] || null;
        } catch (error) {
            console.error('Error finding user:', error);
            return null;
        }
    },

    // Find user by ID
    async findUserById(id) {
        try {
            const [rows] = await pool.execute(
                'SELECT * FROM users WHERE id = ?',
                [id]
            );
            return rows[0] || null;
        } catch (error) {
            console.error('Error finding user by ID:', error);
            return null;
        }
    },

    // Create new user
    async createUser(username, hashedPassword, role) {
        try {
            // Admin accounts are verified by default, user accounts need verification
            const isVerified = role === 'admin';
            const [result] = await pool.execute(
                'INSERT INTO users (username, password, role, is_verified) VALUES (?, ?, ?, ?)',
                [username, hashedPassword, role, isVerified]
            );
            return result.insertId;
        } catch (error) {
            if (error.code === 'ER_DUP_ENTRY') {
                throw new Error('Username already exists');
            }
            console.error('Error creating user:', error);
            throw new Error('Failed to create user');
        }
    },

    // Get all users (for admin purposes)
    async getAllUsers() {
        try {
            const [rows] = await pool.execute(
                'SELECT id, username, role, is_verified, created_at FROM users'
            );
            return rows;
        } catch (error) {
            console.error('Error getting all users:', error);
            return [];
        }
    },

    // Get all users with verification status for admin accounts page
    async getAllUsersWithVerification() {
        try {
            const [rows] = await pool.execute(
                'SELECT id, username, role, is_verified, created_at FROM users ORDER BY created_at DESC'
            );
            return rows;
        } catch (error) {
            console.error('Error getting users with verification:', error);
            return [];
        }
    },

    // Update user account (admin only)
    async updateUserAccount(id, username, role, isVerified) {
        try {
            const [result] = await pool.execute(
                'UPDATE users SET username = ?, role = ?, is_verified = ? WHERE id = ?',
                [username, role, isVerified, id]
            );
            return result.affectedRows > 0;
        } catch (error) {
            if (error.code === 'ER_DUP_ENTRY') {
                throw new Error('Username already exists');
            }
            console.error('Error updating user account:', error);
            throw new Error('Failed to update account');
        }
    },

    // Delete user account (admin only)
    async deleteUserAccount(id) {
        try {
            const [result] = await pool.execute(
                'DELETE FROM users WHERE id = ?',
                [id]
            );
            return result.affectedRows > 0;
        } catch (error) {
            console.error('Error deleting user account:', error);
            throw new Error('Failed to delete account');
        }
    },

    // Get all employees from employees table
    async getEmployees() {
        try {
            const [rows] = await pool.execute(
                'SELECT id, name, position, department, created_at FROM employees ORDER BY created_at DESC'
            );
            return rows;
        } catch (error) {
            console.error('Error getting employees:', error);
            return [];
        }
    },

    // Get single employee by ID
    async getEmployeeById(id) {
        try {
            const [rows] = await pool.execute(
                'SELECT id, name, position, department, created_at FROM employees WHERE id = ?',
                [id]
            );
            return rows[0] || null;
        } catch (error) {
            console.error('Error getting employee by ID:', error);
            return null;
        }
    },

    // Create new employee in employees table
    async createEmployee(name, position, department) {
        try {
            const [result] = await pool.execute(
                'INSERT INTO employees (name, position, department) VALUES (?, ?, ?)',
                [name, position, department]
            );
            return result.insertId;
        } catch (error) {
            console.error('Error creating employee:', error);
            throw new Error('Failed to create employee');
        }
    },

    // Delete employee from employees table
    async deleteEmployee(id) {
        try {
            const [result] = await pool.execute(
                'DELETE FROM employees WHERE id = ?',
                [id]
            );
            return result.affectedRows > 0;
        } catch (error) {
            console.error('Error deleting employee:', error);
            throw new Error('Failed to delete employee');
        }
    },

    // Update employee in employees table
    async updateEmployee(id, name, position, department) {
        try {
            const [result] = await pool.execute(
                'UPDATE employees SET name = ?, position = ?, department = ? WHERE id = ?',
                [name, position, department, id]
            );
            return result.affectedRows > 0;
        } catch (error) {
            console.error('Error updating employee:', error);
            throw new Error('Failed to update employee');
        }
    },





    // Department functions
    async getAllDepartments() {
        try {
            const [rows] = await pool.execute(
                'SELECT id, name, description, created_at FROM departments ORDER BY name'
            );
            return rows;
        } catch (error) {
            console.error('Error getting departments:', error);
            return [];
        }
    },


    async getDepartmentById(id) {
        try {
            const [rows] = await pool.execute(
                'SELECT id, name, description, created_at FROM departments WHERE id = ?',
                [id]
            );
            return rows[0] || null;
        } catch (error) {
            console.error('Error getting department by ID:', error);
            return null;
        }
    },

    async createDepartment(name, description = '') {
        try {
            const [result] = await pool.execute(
                'INSERT INTO departments (name, description) VALUES (?, ?)',
                [name, description]
            );
            return result.insertId;
        } catch (error) {
            if (error.code === 'ER_DUP_ENTRY') {
                throw new Error('Department name already exists');
            }
            console.error('Error creating department:', error);
            throw new Error('Failed to create department');
        }
    },

    async updateDepartment(id, name, description = '') {
        try {
            const [result] = await pool.execute(
                'UPDATE departments SET name = ?, description = ? WHERE id = ?',
                [name, description, id]
            );
            return result.affectedRows > 0;
        } catch (error) {
            console.error('Error updating department:', error);
            throw new Error('Failed to update department');
        }
    },

    async deleteDepartment(id) {
        try {
            const [result] = await pool.execute(
                'DELETE FROM departments WHERE id = ?',
                [id]
            );
            return result.affectedRows > 0;
        } catch (error) {
            console.error('Error deleting department:', error);
            throw new Error('Failed to delete department');
        }
    },


    async getAllRequests() {
        try {
            const [rows] = await pool.execute(
                'SELECT id, user_id, request_type, purpose, status, created_at FROM requests'
            );
            return rows;
        } catch (error) {
            console.error('Error getting requests:', error);
            return [];
        }
    },
    
    async getRequestById(id) {
        try {
            const [rows] = await pool.execute(
                'SELECT id, user_id, request_type, purpose, status, created_at FROM requests WHERE id = ?',
                [id]
            );
            return rows[0] || null;
        } catch (error) {
            console.error('Error getting request by ID:', error);
            return null;
        }
    },
    
    async createRequest(userId, requestType, purpose) {
        try {
            const [result] = await pool.execute(
                'INSERT INTO requests (user_id, request_type, purpose) VALUES (?, ?, ?)',
                [userId, requestType, purpose]
            );
            return result.insertId;
        } catch (error) {
            if (error.code === 'ER_DUP_ENTRY') {
                throw new Error('Request already exists');
            }
            console.error('Error creating request:', error);
            throw new Error('Failed to create request');
        }
    },
    
    async updateRequest(id, userId, requestType, purpose) {
        try {
            const [result] = await pool.execute(
                'UPDATE requests SET user_id = ?, request_type = ?, purpose = ? WHERE id = ?',
                [userId, requestType, purpose, id]
            );
            return result.affectedRows > 0;
        } catch (error) {
            console.error('Error updating request:', error);
            throw new Error('Failed to update request');
        }
    },

    async deleteRequest(id) {
        try {
            const [result] = await pool.execute(
                'DELETE FROM requests WHERE id = ?',
                [id]
            );
            return result.affectedRows > 0;
        } catch (error) {
            console.error('Error deleting request:', error);
            throw new Error('Failed to delete request');
        }
    },

    async fetchAllRequestsByUser(userId) {
        try {
            const [rows] = await pool.execute(
                'SELECT id, user_id, request_type, purpose, status, created_at FROM requests WHERE user_id = ?',
                [userId]
            );
            return rows;
        } catch (error) {
            console.error('Error getting requests by user:', error);
            return [];
        }
    },

    // Get all requests with user details for admin
    async getAllRequestsWithUserDetails() {
        try {
            const [rows] = await pool.execute(
                `SELECT r.id, r.user_id, r.request_type, r.purpose, r.status, r.created_at, u.username 
                 FROM requests r 
                 JOIN users u ON r.user_id = u.id 
                 ORDER BY r.created_at DESC`
            );
            return rows;
        } catch (error) {
            console.error('Error getting requests with user details:', error);
            return [];
        }
    },

    // Update request status (admin only)
    async updateRequestStatus(id, status) {
        try {
            const [result] = await pool.execute(
                'UPDATE requests SET status = ? WHERE id = ?',
                [status, id]
            );
            return result.affectedRows > 0;
        } catch (error) {
            console.error('Error updating request status:', error);
            throw new Error('Failed to update request status');
        }
    }
     




};

module.exports = db;