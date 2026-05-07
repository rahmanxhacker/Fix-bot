const TelegramBot = require('node-telegram-bot-api');
const fs = require('fs');
const fetch = require('node-fetch');
const path = require('path');
const config = require('./config');

const bot = new TelegramBot(config.token, {
  polling: true
});

// ===============================
// FILES
// ===============================

const grupFile = './groups.json';
const statsFile = './stats.json';

if (!fs.existsSync(grupFile)) {
  fs.writeFileSync(grupFile, JSON.stringify([]));
}

if (!fs.existsSync(statsFile)) {
  fs.writeFileSync(statsFile, JSON.stringify({
    totalOtp: 0,
    totalFiles: 0
  }));
}

let daftarGrup = JSON.parse(
  fs.readFileSync(grupFile)
);

let stats = JSON.parse(
  fs.readFileSync(statsFile)
);

// ===============================
// SETTINGS
// ===============================

let delayOtp = 30000;
let sensorNomor = true;
let autoDelete = true;

let queue = [];
let isProcessing = false;

// ===============================
// ADMINS
// ===============================

let admins = [config.ownerId];

function isAdmin(id) {
  return admins.includes(id);
}

// ===============================
// RANDOM SERVICES
// ===============================

const services = [
  "WhatsApp",
  "Telegram",
  "Facebook",
  "Instagram",
  "TikTok",
  "Discord",
  "Google",
  "Binance",
  "Netflix",
  "Amazon"
];

function randomService() {
  return services[
    Math.floor(Math.random() * services.length)
  ];
}

// ===============================
// COUNTRY DETECT
// ===============================

function detectCountry(number) {

  const countries = {
    "+92": {
      flag: "🇵🇰",
      country: "Pakistan"
    },
    "+1": {
      flag: "🇺🇸",
      country: "USA"
    },
    "+44": {
      flag: "🇬🇧",
      country: "United Kingdom"
    },
    "+91": {
      flag: "🇮🇳",
      country: "India"
    },
    "+971": {
      flag: "🇦🇪",
      country: "UAE"
    },
    "+966": {
      flag: "🇸🇦",
      country: "Saudi Arabia"
    }
  };

  for (const code in countries) {

    if (number.startsWith(code)) {
      return countries[code];
    }

  }

  return {
    flag: "🌍",
    country: "Unknown"
  };

}

// ===============================
// OTP GENERATOR
// ===============================

function generateOtp() {

  return Math.floor(
    100000 + Math.random() * 900000
  ).toString();

}

// ===============================
// MESSAGE DESIGN
// ===============================

function generateMessage(data) {

  let displayNumber = data.number;

  if (sensorNomor) {

    displayNumber =
      data.number.slice(0, 5) +
      "*****" +
      data.number.slice(-3);

  }

  return `
╔═━━━✥◈✥━━━═╗
🔥 NEW OTP RECEIVED 🔥
╚═━━━✥◈✥━━━═╝

🌍 Country: ${data.country} ${data.flag}
📱 Service: ${data.service}
📞 Number: ${displayNumber}
🔑 OTP: ${data.otp}

⚠️ Do not share this code.
`;

}

// ===============================
// SEND MESSAGE
// ===============================

async function sendOtpToAll(message) {

  const chats = [
    config.groupId,
    ...daftarGrup
  ];

  for (const chatId of chats) {

    try {

      const sent = await bot.sendMessage(
        chatId,
        message,
        {

          reply_markup: {
            inline_keyboard: [
              [
                {
                  text: "🔥 NUMBER CHANNEL",
                  url: "https://t.me/official_number_zone"
                },
                {
                  text: "📢 CHANNEL",
                  url: "https://t.me/RAHMANXOTP"
                }
              ]
            ]
          }

        }
      );

      // AUTO DELETE

      if (autoDelete) {

        setTimeout(() => {

          bot.deleteMessage(
            chatId,
            sent.message_id
          ).catch(() => { });

        }, 60000);

      }

    } catch (err) {

      console.log(
        "Send Error:",
        err.message
      );

    }

  }

}

// ===============================
// PROCESS QUEUE
// ===============================

async function processQueue() {

  if (isProcessing) return;

  if (queue.length === 0) return;

  isProcessing = true;

  const dataList = queue.shift();

  let current = 1;

  for (const item of dataList) {

    const countryData =
      detectCountry(item.number);

    const otpData = {

      flag: countryData.flag,
      country: countryData.country,
      service: randomService(),
      number: item.number,
      otp: generateOtp()

    };

    const message =
      generateMessage(otpData);

    await sendOtpToAll(message);

    console.log(
      `OTP ${current}/${dataList.length}`
    );

    current++;

    stats.totalOtp++;

    fs.writeFileSync(
      statsFile,
      JSON.stringify(stats)
    );

    await new Promise(res =>
      setTimeout(res, delayOtp)
    );

  }

  isProcessing = false;

  processQueue();

}

// ===============================
// START
// ===============================

bot.onText(/\/start/, (msg) => {

  bot.sendMessage(
    msg.chat.id,

`🤖 RAHMAN OTP BOT ACTIVE

🔥 Premium Version Running
🚀 Queue System Enabled
📊 Statistics Enabled`,

{
  reply_markup: {
    inline_keyboard: [
      [
        {
          text: "📢 CHANNEL",
          url: "https://t.me/RAHMANXOTP"
        },
        {
          text: "👑 OWNER",
          url: "https://t.me/official_number_zone"
        }
      ]
    ]
  }
});

});

// ===============================
// STATUS
// ===============================

bot.onText(/\/status/, (msg) => {

  if (!isAdmin(msg.from.id)) return;

  bot.sendMessage(
    msg.chat.id,

`📊 BOT STATUS

🚀 Processing: ${isProcessing}
📂 Queue: ${queue.length}
⏱ Delay: ${delayOtp / 1000}s
👥 Groups: ${daftarGrup.length}
📨 Total OTP: ${stats.totalOtp}
📁 Total Files: ${stats.totalFiles}
`
);

});

// ===============================
// ADD ADMIN
// ===============================

bot.onText(
  /\/addadmin (.+)/,
  (msg, match) => {

  if (msg.from.id !== config.ownerId)
    return;

  const id = parseInt(match[1]);

  if (!admins.includes(id)) {

    admins.push(id);

    bot.sendMessage(
      msg.chat.id,
      `Admin Added: ${id}`
    );

  }

});

// ===============================
// ADD GROUP
// ===============================

bot.onText(
  /\/addidgrup (.+)/,
  (msg, match) => {

  if (!isAdmin(msg.from.id))
    return;

  const id = parseInt(match[1]);

  if (!daftarGrup.includes(id)) {

    daftarGrup.push(id);

    fs.writeFileSync(
      grupFile,
      JSON.stringify(daftarGrup)
    );

    bot.sendMessage(
      msg.chat.id,
      "Group Added"
    );

  }

});

// ===============================
// BROADCAST
// ===============================

bot.onText(
  /\/broadcast (.+)/,
  async (msg, match) => {

  if (!isAdmin(msg.from.id))
    return;

  const text = match[1];

  const chats = [
    config.groupId,
    ...daftarGrup
  ];

  for (const id of chats) {

    try {

      await bot.sendMessage(id, text);

    } catch (err) {}

  }

  bot.sendMessage(
    msg.chat.id,
    "Broadcast Sent"
  );

});

// ===============================
// FILE UPLOAD
// ===============================

bot.on(
  'document',
  async (msg) => {

  if (!isAdmin(msg.from.id))
    return;

  try {

    const fileId =
      msg.document.file_id;

    const fileName =
      msg.document.file_name;

    const dir = './downloads';

    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir);
    }

    const fileLink =
      await bot.getFileLink(fileId);

    const response =
      await fetch(fileLink);

    const buffer =
      await response.buffer();

    const filePath =
      path.join(dir, fileName);

    fs.writeFileSync(
      filePath,
      buffer
    );

    const data =
      fs.readFileSync(
        filePath,
        'utf8'
      );

    const lines = data
      .split('\n')
      .filter(x => x.trim() !== '');

    const numbers = lines.map(
      line => {

      return {
        number: line.trim()
      };

    });

    queue.push(numbers);

    stats.totalFiles++;

    fs.writeFileSync(
      statsFile,
      JSON.stringify(stats)
    );

    bot.sendMessage(
      msg.chat.id,

`File Added To Queue

Numbers: ${numbers.length}
Queue: ${queue.length}`
);

    processQueue();

  } catch (err) {

    console.log(err);

    bot.sendMessage(
      msg.chat.id,
      "Error Processing File"
    );

  }

});

// ===============================
// PING
// ===============================

bot.onText(
  /\/ping/,
  (msg) => {

  bot.sendMessage(
    msg.chat.id,
    "Pong!"
  );

});

// ===============================
// RUNNING
// ===============================

console.log(
  "RAHMAN OTP BOT RUNNING..."
);