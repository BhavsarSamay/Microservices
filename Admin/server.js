const http = require("http");
const app = require("./app");
require("dotenv").config({ path: "./.env" });
const port = process.env.ADMIN_PORT || 4002;

console.log("Admin Server started at : " + port);
const server = http.createServer(app);
server.listen(port);
