const mongoose = require('mongoose');
const dns = require('dns');

module.exports = async () => {
  const uri = process.env.MONGO_URI.trim();
  try {
    return await mongoose.connect(uri);
  } catch (error) {
    // Some Windows systems refuse the default resolver's SRV request for Atlas.
    if (process.platform !== 'win32' || !uri.startsWith('mongodb+srv://')
      || error.syscall !== 'querySrv' || error.code !== 'ECONNREFUSED') throw error;
    dns.setServers(['8.8.8.8', '1.1.1.1']);
    return mongoose.connect(uri);
  }
};
