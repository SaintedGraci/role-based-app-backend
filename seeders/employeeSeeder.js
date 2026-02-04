const db = require('../config/db');

const seedEmployees = async () => {
    console.log('🌱 Starting employee seeding...');
    
    try {
        // Default employees to seed
        const defaultEmployees = [
            {
                name: 'John Smith',
                position: 'Software Developer',
                department: 'IT'
            },
            {
                name: 'Jane Doe',
                position: 'Project Manager',
                department: 'IT'
            },
            {
                name: 'Mike Johnson',
                position: 'HR Specialist',
                department: 'Human Resources'
            },
            {
                name: 'Sarah Wilson',
                position: 'Accountant',
                department: 'Finance'
            },
            {
                name: 'David Brown',
                position: 'Marketing Coordinator',
                department: 'Marketing'
            }
        ];

        for (const employeeData of defaultEmployees) {
            try {
                // Create employee
                const employeeId = await db.createEmployee(
                    employeeData.name, 
                    employeeData.position, 
                    employeeData.department
                );
                
                console.log(`✅ Created employee: '${employeeData.name}' - ${employeeData.position} (ID: ${employeeId})`);
                
            } catch (error) {
                console.error(`❌ Failed to create employee '${employeeData.name}':`, error.message);
            }
        }

        console.log('🎉 Employee seeding completed!');
        console.log('\n📋 Sample Employees Created:');
        console.log('┌─────────────────┬─────────────────────┬─────────────────────┐');
        console.log('│ Name            │ Position            │ Department          │');
        console.log('├─────────────────┼─────────────────────┼─────────────────────┤');
        console.log('│ John Smith      │ Software Developer  │ IT                  │');
        console.log('│ Jane Doe        │ Project Manager     │ IT                  │');
        console.log('│ Mike Johnson    │ HR Specialist       │ Human Resources     │');
        console.log('│ Sarah Wilson    │ Accountant          │ Finance             │');
        console.log('│ David Brown     │ Marketing Coord.    │ Marketing           │');
        console.log('└─────────────────┴─────────────────────┴─────────────────────┘');
        
    } catch (error) {
        console.error('💥 Employee seeding failed:', error);
        process.exit(1);
    }
};

// Run seeder if called directly
if (require.main === module) {
    seedEmployees().then(() => {
        console.log('✨ Employee seeding process finished');
        process.exit(0);
    }).catch((error) => {
        console.error('💥 Employee seeding process failed:', error);
        process.exit(1);
    });
}

module.exports = { seedEmployees };