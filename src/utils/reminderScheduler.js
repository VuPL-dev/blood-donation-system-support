
const schedule = require('node-schedule');
const {
  runReminderJob,
  sendReadyToDonateReminder
} = require('../controllers/remindercontroller');

schedule.scheduleJob('0 8 * * *', () => {
  console.log('[Reminder Job] Running at 8:00 AM...');
  runReminderJob();              
  sendReadyToDonateReminder();     
});
