const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');

const app = express();
const PORT = 3000;
const secretKey = 'your_secret_key';

app.use(express.json());
app.use(express.static('public'));
// During development allow requests from any local origin (Live Server, etc.)
app.use(cors());

let users = [
    { id: 1, username: 'admin', password: 'adminpass', role: 'admin' },
    { id: 2, username: 'user', password: 'userpass', role: 'user' }
];

if (!users[0].password.startsWith('$2a$')) {
    const hashedAdminPassword = bcrypt.hashSync('adminpass', 10);
    users[0].password = hashedAdminPassword;
}
if (!users[1].password.startsWith('$2a$')) {
    const hashedUserPassword = bcrypt.hashSync('userpass', 10);
    users[1].password = hashedUserPassword;
}


//AUTH ROUTES

//APIs

app.post('/api/register', async (req, res) => { 
    const { username, password, role } = req.body;

    if (username == null || password == null || role == null) {
        return res.status(400).json({ message: 'Username, password, and role are required' });
    }

    const existingUser = users.find(u => u.username === username);
    if (existingUser) {
        return res.status(400).json({ message: 'Username already exists' });
    }


    //hashed password here
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = { id: users.length + 1, username, password: hashedPassword, role };
    users.push(newUser);
    res.status(201).json({ message: 'User registered successfully' });

});

//login api 
app.post('/api/login', async (req, res) => {
    
    const { username, password } = req.body;
    const user = users.find(u => u.username === username);

    if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, secretKey, { expiresIn: '1h' });
    
    res.json({ token, user: { id: user.id, username: user.username, role: user.role } });
});


app.get('/api/profile', authenticateToken, (req, res, next) => {
    const user = users.find(u => u.id === req.user.id);
    if (!user) {
        return res.status(404).json({ message: 'User not found' });
    }
    res.json({ id: user.id, username: user.username, role: user.role });
});



app.get('/api/admin/dashboard', authenticateToken, authorizateRoles(['admin']), (req, res) => { 
    res.json({ message: 'Welcome to the admin dashboard' });
});


app.get('/api/content/guest', (req, res) => {
    res.json({ message: 'Welcome, guest! This content is accessible to everyone.' });
});










//MIDDLEWARE or FUNCTIONS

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
};


function authorizateRoles(roles) {
    return (req, res, next) => {    
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ message: 'Access denied' });
        }
        next();
    }
};




app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
    console.log('try logging in with admin/adminpass or user/userpass');
    console.log('-admin: username: admin, password: adminpass');
    console.log('-user: username: user, password: userpass');
}
);