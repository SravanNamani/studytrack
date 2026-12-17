// Fills the database with a few GATE CSE subjects and topics so the app
// has something to show. Run with: npm run seed   (this clears old data!)
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const Subject = require('./models/Subject');
const Topic = require('./models/Topic');
const StudySession = require('./models/StudySession');

const data = {
  'Data Structures & Algorithms': { weightage: 10, topics: ['Arrays and Linked Lists', 'Trees and BST', 'Graph Algorithms', 'Dynamic Programming'] },
  'Operating Systems': { weightage: 9, topics: ['Process Scheduling', 'Deadlocks', 'Memory Management', 'Paging'] },
  'Computer Networks': { weightage: 8, topics: ['TCP/IP Model', 'IP Addressing and Subnetting', 'Routing Algorithms'] },
  DBMS: { weightage: 8, topics: ['ER Model', 'Normalization', 'SQL Queries', 'Transactions'] },
};

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([StudySession.deleteMany(), Topic.deleteMany(), Subject.deleteMany()]);

  for (const [name, { weightage, topics }] of Object.entries(data)) {
    const subject = await Subject.create({ name, weightage });
    for (const title of topics) {
      await Topic.create({ subject: subject._id, title });
    }
  }
  console.log('Seed data inserted.');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
