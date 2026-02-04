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
            const [result] = await pool.execute(
                'INSERT INTO users (username, password, role) VALUES (?, ?, ?)',
                [username, hashedPassword, role]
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
                'SELECT id, username, role, created_at FROM users'
            );
            return rows;
        } catch (error) {
            console.error('Error getting all users:', error);
            return [];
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

 
};


   

module.exports = db;