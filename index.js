const http = require("http");
const { app } = require("./app");

const port = process.env.PORT || 4000;
const server = http.createServer(app);

// server.on("upgrade", (req, socket, head) => {
//   if (req.url.startsWith("/socket.io")) {
//     socketProxy.upgrade(req, socket, head);
//   } else {
//     socket.destroy();
//   }
// });


server.listen(port, () => {
  console.log("API Gateway running on port:", port);
});
