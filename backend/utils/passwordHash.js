const Admin = require('../models/Admin'); // Correct path to Admin model

const bcrypt = require("bcryptjs");

const hashPasswordAndUpdate = async (plainPassword) => {
  try {
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(plainPassword, salt);
    console.log("Hashed Password:", hashedPassword);
  } catch (error) {
    console.error("Error generating hashed password:", error);
  }
};

hashPasswordAndUpdate("PASSWORD");
