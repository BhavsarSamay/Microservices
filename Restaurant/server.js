const http = require("http");
const app = require("./app");
require("dotenv").config({ path: "./.env" });
const port = process.env.RESTAURANT_PORT || 4001;

console.log("Restaurant Server started at : " + port);
const server = http.createServer(app);
server.listen(port);
