require("dotenv").config();

const user = process.env.EMAIL_USER;
const pass = (process.env.EMAIL_APP_PASSWORD || "").replace(/\s/g, "");

console.log("EMAIL_USER:", user === undefined ? "(WALA)" : JSON.stringify(user));
console.log("Tamang format ng Gmail?", /^[A-Za-z0-9._%+-]+@gmail\.com$/.test(user || "") ? "OO" : "HINDI");
console.log("Haba ng App Password:", pass.length, "(dapat 16)");
console.log("16 lowercase na letra lang?", /^[a-z]{16}$/.test(pass) ? "OO" : "HINDI");