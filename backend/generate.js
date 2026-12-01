
const bcrypt = require('bcryptjs');

async function generateHash() {
    const password = "Sutharking1?";
    const saltRounds = 10;
    
    const hash = await bcrypt.hash(password, saltRounds);
    console.log(hash);
}

generateHash();
