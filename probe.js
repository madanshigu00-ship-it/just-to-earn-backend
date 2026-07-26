const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(process.cwd(), '.env') });
const { Schema } = mongoose;
const Analytics = mongoose.model('Analytics', new Schema({}, { strict: false, collection: 'analytics' }));
const Url = mongoose.model('Url', new Schema({}, { strict: false, collection: 'urls' }));

(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, { dbName: 'justtoearn' });
    const events = await Analytics.find().limit(5).lean();
    console.log('analytics count', await Analytics.countDocuments());
    console.log('sample events', JSON.stringify(events, null, 2));
    if (events[0]) {
      const urlId = events[0].urlId;
      console.log('first urlId', urlId, 'type', typeof urlId, urlId?._bsontype);
      const urls = await Url.find({ _id: urlId }).lean();
      console.log('matching urls', JSON.stringify(urls, null, 2));
      const cnt = await Analytics.countDocuments({ urlId });
      console.log('count direct', cnt);
      const cnt2 = await Analytics.countDocuments({ urlId: { $in: [urlId] } });
      console.log('count $in', cnt2);
    }
    await mongoose.disconnect();
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
})();
