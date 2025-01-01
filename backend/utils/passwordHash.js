const bcrypt = require("bcrypt");

(async () => {
  const password = "123#21";
  const hashedPassword = await bcrypt.hash(password, 10);

  console.log("Hashed Password:", hashedPassword);

  const isMatch = await bcrypt.compare("123#21", hashedPassword); 
  console.log("Password Match:", isMatch);
})();
