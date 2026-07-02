const bcrypt = require('bcryptjs');
const db = require('../config/db');
const fs = require('fs');
const path = require('path');

const clearStore = () => {
  const storeDir = path.join(__dirname, '..', 'data', 'store');
  if (fs.existsSync(storeDir)) {
    const files = fs.readdirSync(storeDir).filter(f => f.endsWith('.json'));
    for (const file of files) {
      fs.writeFileSync(path.join(storeDir, file), '[]', 'utf-8');
    }
    console.log('Cleared existing data.\n');
  }
};

const seedData = async () => {
  clearStore();
  console.log('Seeding database...\n');

  // Clear all Firestore collections before seeding
  for (const col of ['users', 'ngos', 'fundRequests', 'donations', 'transactions']) {
    await db.deleteAll(col);
  }

  const hashedPassword = await bcrypt.hash('password123', 10);
  const hashedPassword2 = await bcrypt.hash('password456', 10);
  const adminPassword = await bcrypt.hash('admin123', 10);

  // Create admin
  const admin = await db.create('users', {
    name: 'Super Admin',
    email: 'admin@fundsure.com',
    password: adminPassword,
    role: 'admin',
    status: 'approved',
  });
  console.log(`✓ Admin created: admin@fundsure.com / admin123`);

  // Create donors
  const donor = await db.create('users', {
    name: 'John Doe',
    email: 'donor@example.com',
    password: hashedPassword,
    role: 'donor',
    status: 'approved',
  });
  console.log(`✓ Donor created: donor@example.com / password123`);

  const donor2 = await db.create('users', {
    name: 'Jane Smith',
    email: 'jane@example.com',
    password: hashedPassword2,
    role: 'donor',
    status: 'approved',
  });
  console.log(`✓ Donor created: jane@example.com / password456`);

  // Create NGO users
  const ngoUser1 = await db.create('users', {
    name: 'Sarah Johnson',
    email: 'ngo1@example.com',
    password: hashedPassword,
    role: 'ngo',
    status: 'approved',
  });
  console.log(`✓ NGO User created: ngo1@example.com / password123`);

  const ngoUser2 = await db.create('users', {
    name: 'Mike Chen',
    email: 'ngo2@example.com',
    password: hashedPassword,
    role: 'ngo',
    status: 'approved',
  });
  console.log(`✓ NGO User created: ngo2@example.com / password123`);

  const ngoUser3 = await db.create('users', {
    name: 'Priya Sharma',
    email: 'ngo3@example.com',
    password: hashedPassword,
    role: 'ngo',
    status: 'pending',
  });
  console.log(`✓ NGO User created (pending): ngo3@example.com / password123`);

  const ngoUser4 = await db.create('users', {
    name: 'Arun Kumar',
    email: 'ngo4@example.com',
    password: hashedPassword,
    role: 'ngo',
    status: 'approved',
  });
  console.log(`✓ NGO User created: ngo4@example.com / password123`);

  // Create NGOs
  const ngo1 = await db.create('ngos', {
    userId: ngoUser1.id,
    name: 'Education For All',
    description: 'Providing quality education to underprivileged children across rural areas. We build schools, train teachers, and provide learning materials to ensure every child has access to education.',
    mission: 'To ensure every child has access to quality education regardless of their economic background.',
    registrationNumber: 'FS-NGO-2024-00001',
    address: '123 Education Lane, New Delhi, India',
    phone: '+91-9876543210',
    website: 'https://educationforall.org',
    status: 'approved',
    totalFunds: 0,
  });
  console.log('✓ NGO created: Education For All');

  const ngo2 = await db.create('ngos', {
    userId: ngoUser2.id,
    name: 'Green Earth Initiative',
    description: 'Working towards environmental conservation and sustainability. We plant trees, clean rivers, and promote renewable energy solutions in urban and rural communities.',
    mission: 'Creating a sustainable future through environmental conservation and community action.',
    registrationNumber: 'FS-NGO-2024-00002',
    address: '456 Green Avenue, Mumbai, India',
    phone: '+91-9876543211',
    website: 'https://greenearth.org',
    status: 'approved',
    totalFunds: 0,
  });
  console.log('✓ NGO created: Green Earth Initiative');

  const ngo3 = await db.create('ngos', {
    userId: ngoUser3.id,
    name: 'Health For All Foundation',
    description: 'Providing free healthcare services to remote communities. We run mobile clinics, provide medicines, and conduct health awareness programs.',
    mission: 'Making healthcare accessible and affordable for everyone.',
    registrationNumber: 'FS-NGO-2024-00003',
    address: '789 Health Street, Bangalore, India',
    phone: '+91-9876543212',
    website: 'https://healthforall.org',
    status: 'pending',
    totalFunds: 0,
  });
  console.log('✓ NGO created (pending): Health For All Foundation');

  const ngo4 = await db.create('ngos', {
    userId: ngoUser4.id,
    name: 'Animal Welfare Trust',
    description: 'Dedicated to the rescue, rehabilitation, and care of stray and injured animals. We run shelters, conduct adoption drives, and provide veterinary services.',
    mission: 'Creating a compassionate world where every animal receives care and respect.',
    registrationNumber: 'FS-NGO-2024-00004',
    address: '321 Pet Colony, Chennai, India',
    phone: '+91-9876543213',
    website: 'https://animalwelfare.org',
    status: 'under_review',
    totalFunds: 0,
    documents: [
      {
        filename: 'sample-cert.pdf',
        originalName: 'Registration_Certificate.pdf',
        size: 245760,
        mimetype: 'application/pdf',
        uploadedAt: new Date().toISOString(),
      },
    ],
  });
  console.log('✓ NGO created (under_review): Animal Welfare Trust');

  // Create fund requests (all with 0 raised — only real donations count)
  const nextYear = new Date(); nextYear.setFullYear(nextYear.getFullYear() + 1);
  const nextMonth = new Date(); nextMonth.setMonth(nextMonth.getMonth() + 1);
  const nextQuarter = new Date(); nextQuarter.setMonth(nextQuarter.getMonth() + 3);

  const fr1 = await db.create('fundRequests', {
    ngoId: ngo1.id,
    ngoName: ngo1.name,
    title: 'School Building Construction',
    description: 'We need funds to construct a new school building in a rural village that can accommodate 300 students with proper classrooms, library, and computer lab.',
    amountNeeded: 50000,
    amountRaised: 0,
    deadline: nextYear.toISOString(),
    status: 'approved',
  });
  console.log('✓ Fund request created for Education For All');

  const fr2 = await db.create('fundRequests', {
    ngoId: ngo1.id,
    ngoName: ngo1.name,
    title: 'Teacher Training Program',
    description: 'Funding for training 50 teachers in modern teaching methodologies and digital literacy over a 3-month period.',
    amountNeeded: 15000,
    amountRaised: 0,
    deadline: nextQuarter.toISOString(),
    status: 'approved',
  });
  console.log('✓ Fund request created for Education For All');

  const fr3 = await db.create('fundRequests', {
    ngoId: ngo2.id,
    ngoName: ngo2.name,
    title: 'Tree Plantation Drive',
    description: 'Organizing a massive tree plantation drive across 5 cities to plant 10,000 trees and create urban green zones.',
    amountNeeded: 25000,
    amountRaised: 0,
    deadline: nextMonth.toISOString(),
    status: 'approved',
  });
  console.log('✓ Fund request created for Green Earth Initiative');

  const fr4 = await db.create('fundRequests', {
    ngoId: ngo2.id,
    ngoName: ngo2.name,
    title: 'River Cleanup Project',
    description: 'Cleanup of the Yamuna river stretch covering 20km with community participation and waste management systems.',
    amountNeeded: 30000,
    amountRaised: 0,
    deadline: nextMonth.toISOString(),
    status: 'pending',
  });
  console.log('✓ Fund request created (pending) for Green Earth Initiative');

  console.log('\n✅ Database seeded successfully!');
  console.log('\n📋 Test Credentials:');
  console.log('   Admin:       admin@fundsure.com / admin123');
  console.log('   Donor:       donor@example.com / password123');
  console.log('   NGO (verified):   ngo1@example.com / password123');
  console.log('   NGO (verified):   ngo2@example.com / password123');
  console.log('   NGO (pending):    ngo3@example.com / password123');
  console.log('   NGO (under_review): ngo4@example.com / password123');
};

seedData().catch(console.error);
