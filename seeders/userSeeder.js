const bcrypt = require('bcryptjs');
const db = require('../config/db');

const seedUsers = async () => {
    console.log('🌱 Starting user seeding...');
    
    try {
        // Default users to seed
        const defaultUsers = [
            {
                username: 'admin',
                password: 'adminpass',
                role: 'admin'
            },
            {
                username: 'user',
                password: 'userpass', 
                role: 'user'
            },
            {
                username: 'john_doe',
                password: 'password123',
                role: 'user'
            },
            {
                username: 'jane_admin',
                password: 'admin123',
                role: 'admin'
            },
            {
                username: 'alice_smith',
                password: 'alice123',
                role: 'user'
            },
            {
                username: 'bob_johnson',
                password: 'bob123',
                role: 'user'
            },
            {
                username: 'carol_brown',
                password: 'carol123',
                role: 'user'
            },
            {
                username: 'david_wilson',
                password: 'david123',
                role: 'user'
            }
        ];

        for (const userData of defaultUsers) {
            try {
                // Check if user already exists
                const existingUser = await db.findUserByUsername(userData.username);
                
                if (existingUser) {
                    console.log(`⚠️  User '${userData.username}' already exists, skipping...`);
                    continue;
                }

                // Hash password
                const hashedPassword = await bcrypt.hash(userData.password, 10);
                
                // Create user
                const userId = await db.createUser(userData.username, hashedPassword, userData.role);
                
                console.log(`✅ Created ${userData.role} user: '${userData.username}' (ID: ${userId})`);
                
            } catch (error) {
                console.error(`❌ Failed to create user '${userData.username}':`, error.message);
            }
        }

        console.log('🎉 User seeding completed!');
        console.log('\n📋 Default Accounts:');
        console.log('┌─────────────┬──────────────┬─────────┐');
        console.log('│ Username    │ Password     │ Role    │');
        console.log('├─────────────┼──────────────┼─────────┤');
        console.log('│ admin       │ adminpass    │ admin   │');
        console.log('│ user        │ userpass     │ user    │');
        console.log('│ john_doe    │ password123  │ user    │');
        console.log('│ jane_admin  │ admin123     │ admin   │');
        console.log('│ alice_smith │ alice123     │ user    │');
        console.log('│ bob_johnson │ bob123       │ user    │');
        console.log('│ carol_brown │ carol123     │ user    │');
        console.log('│ david_wilson│ david123     │ user    │');
        console.log('└─────────────┴──────────────┴─────────┘');
        
    } catch (error) {
        console.error('💥 Seeding failed:', error);
        process.exit(1);
    }
};

// Run seeder if called directly
if (require.main === module) {
    seedUsers().then(() => {
        console.log('✨ Seeding process finished');
        process.exit(0);
    }).catch((error) => {
        console.error('💥 Seeding process failed:', error);
        process.exit(1);
    });
}

module.exports = { seedUsers };