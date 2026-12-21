"use strict";
const readline = require("node:readline/promises");
const { stdin, stdout } = require("node:process");
const crypto = require("node:crypto");

async function readPassword(prompt) {
  stdout.write(prompt);
  return new Promise((resolve, reject) => {
    let value = "";
    const previousRaw = stdin.isRaw;
    const onData = chunk => {
      for (const char of chunk.toString("utf8")) {
        if (char === "\r" || char === "\n") {
          stdin.off("data", onData);
          stdin.setRawMode(previousRaw || false);
          stdout.write("\n");
          resolve(value);
          return;
        }
        if (char === "\u0003") {
          stdin.off("data", onData);
          stdin.setRawMode(previousRaw || false);
          reject(new Error("Cancelled."));
          return;
        }
        if (char === "\u007f" || char === "\b") {
          if (value.length) { value = value.slice(0, -1); stdout.write("\b \b"); }
        } else if (char >= " ") {
          value += char;
          stdout.write("*");
        }
      }
    };
    stdin.setRawMode(true);
    stdin.resume();
    stdin.on("data", onData);
  });
}

async function main() {
  if (!stdin.isTTY) throw new Error("Run start-local.bat in a terminal window.");
  const input = readline.createInterface({ input: stdin, output: stdout });
  const username = (await input.question("Admin username: ")).trim();
  input.close();
  const password = await readPassword("Admin password (12 characters or more): ");
  if (!username) throw new Error("Admin username cannot be empty.");
  if (password.length < 12) throw new Error("Password must contain at least 12 characters.");

  process.env.ADMIN_USERNAME = username;
  process.env.ADMIN_PASSWORD = password;
  process.env.SESSION_SECRET = crypto.randomBytes(48).toString("base64url");
  process.env.HOST = "127.0.0.1";
  process.env.PORT = "4173";

  const { execFile } = require("node:child_process");
  const http = require("node:http");
  console.log("Starting TBS Travel. Keep this window open while using the admin and site.");
  require("./server.js").startServer();
  const url = "http://127.0.0.1:4173/";
  let ready = false;
  for (let attempt = 0; attempt < 40 && !ready; attempt++) {
    ready = await new Promise(resolve => {
      const req = http.get(url, response => { response.resume(); resolve(true); });
      req.on("error", () => resolve(false));
      req.setTimeout(500, () => { req.destroy(); resolve(false); });
    });
    if (!ready) await new Promise(resolve => setTimeout(resolve, 150));
  }
  if (!ready) throw new Error("The site did not start. Check the server message above.");
  execFile("cmd.exe", ["/d", "/s", "/c", "start", "", url], { windowsHide: true });
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
