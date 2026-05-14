import 'dotenv/config';
import { readFileSync } from "fs";
import { createServer } from "https";
import next from "next";

const port = process.env.PORT || 9001;
const dev = process.env.NODE_ENV !== "production";
const app = next({ dev });
const handle = app.getRequestHandler();

const httpsOptions = {
  key: readFileSync("../answerous/certs/privkey.pem"), // Adjust path as needed
  cert: readFileSync("../answerous/certs/fullchain.pem"),
};

app.prepare().then(() => {
  createServer(httpsOptions, (req, res) => {
    handle(req, res);
  }).listen(port, () => {
    console.log(`✅ HTTPS server running at https://localhost:${port}`);
  });
});
