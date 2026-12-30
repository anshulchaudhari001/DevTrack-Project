const fs = require('node:fs')
const path = require('node:path')
const env = path.join(__dirname, '.env')
if (fs.existsSync(env)) console.log('Keeping existing backend/.env')
else {
  fs.copyFileSync(env + '.example', env, fs.constants.COPYFILE_EXCL)
  console.log('Created backend/.env for local MongoDB. Keep it private.')
}
