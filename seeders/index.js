const { seedUsers } = require('./userSeeder');
const { seedEmployees } = require('./employeeSeeder');

const runAllSeeders = async () => {
    console.log('🚀 Starting database seeding...\n');
    
    try {
        // Run user seeder
        await seedUsers();
        
        console.log('\n');
        
        // Run employee seeder
        await seedEmployees();
        
        console.log('\n🎊 All seeders completed successfully!');
        
    } catch (error) {
        console.error('💥 Seeding failed:', error);
        process.exit(1);
    }
};

// Run all seeders if called directly
if (require.main === module) {
    runAllSeeders().then(() => {
        console.log('✅ Database seeding finished');
        process.exit(0);
    }).catch((error) => {
        console.error('❌ Database seeding failed:', error);
        process.exit(1);
    });
}

module.exports = { runAllSeeders };