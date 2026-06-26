const WebSocket = require("ws");
const msgpack = require("msgpack-lite");
let projIndex = undefined;
let projectIndx = undefined;
let socketOwner = undefined;
let followOwner = false;
let Owner = {};
let socketCount = 0;
let sockets = [];
let clearing = 0;
let clearingBuilds = null;
let counter = 0;
class Player {
  constructor(id, sid, hats, accessories) {
    this.id = id;
    this.sid = sid;
    this.team = null;
    this.skinIndex = 0;
    this.tailIndex = 0;
    this.hitTime = 0;
    this.iconIndex = 0;
    this.enemy = [];
    this.near = [];
    this.tick = 0;
    this.itemCounts = {};
    this.latestSkin = 0;
    this.latestTail = 0;
    this.points = 0;
    this.tails = {};
    for (let i = 0; i < accessories.length; ++i) {
      if (accessories[i].price <= 0) this.tails[accessories[i].id] = 1;
    }
    this.skins = {};
    for (let i = 0; i < hats.length; ++i) {
      if (hats[i].price <= 0) this.skins[hats[i].id] = 1;
    }
    this.spawn = function (moofoll) {
      this.upgraded = 0;
      this.enemy = [];
      this.near = [];
      this.active = true;
      this.alive = true;
      this.lockMove = false;
      this.lockDir = false;
      this.minimapCounter = 0;
      this.chatCountdown = 0;
      this.shameCount = 0;
      this.shameTimer = 0;
      this.sentTo = {};
      this.gathering = 0;
      this.autoGather = 0;
      this.animTime = 0;
      this.animSpeed = 0;
      this.mouseState = 0;
      this.buildIndex = -1;
      this.weaponIndex = 0;
      this.dmgOverTime = {};
      this.noMovTimer = 0;
      this.maxXP = 300;
      this.XP = 0;
      this.age = 1;
      this.kills = 0;
      this.upgrAge = 2;
      this.upgradePoints = 0;
      this.x = 0;
      this.y = 0;
      this.zIndex = 0;
      this.xVel = 0;
      this.yVel = 0;
      this.slowMult = 1;
      this.dir = 0;
      this.nDir = 0;
      this.dirPlus = 0;
      this.targetDir = 0;
      this.targetAngle = 0;
      this.maxHealth = 100;
      this.health = this.maxHealth;
      this.oldHealth = this.maxHealth;
    };
    this.setData = function (data) {
      this.id = data[0];
      this.sid = data[1];
      this.name = data[2];
      this.x = data[3];
      this.y = data[4];
      this.dir = data[5];
      this.health = data[6];
      this.maxHealth = data[7];
      this.scale = data[8];
      this.skinColor = data[9];
    };
  }
}
class Bot {
  constructor(url, WebServer, projectIndex, id, name, skin, botOwner, chatMsg) {
    this.url = url;
    this.ws = new WebSocket(url, {
      headers: {
        origin: "http://moomoo.io",
      },
    });
    socketOwner = WebServer;
    projIndex = projectIndex;
    this.name = name;
    this.skin = skin;
    this.id = id;
    this.botOwner = botOwner;
    this.chatMsg = chatMsg;
    //console.log(this.chatMsg);
    this.upgrPath = "DM";
    this.ws.fS = false;
    let BotOwner = this.botOwner;
    this.ws.packets = 0;
    this.ws.binaryType = "arraybuffer";
    this.ws.bot = new Map();
    this.send = function (type) {
      if(this.ws.readyState != 1) return;
      if (!this.ws.fS) { 
        this.ws.fS = true;
        setTimeout(() => {
          this.ws.fS = false;
          this.ws.packets = 0;
        }, 1000);
      }
      this.ws.packets++;
      if (this.ws.packets >= 85) return;
      let data1 = Array.prototype.slice.call(arguments, 1);
      let binary = msgpack.encode([type, data1]);
      this.ws.send(binary);
    };
    this.ws.onclose = (event) => {
      console.log("ok");
      console.log(
        `WebSocket closed: Code ${event.code}, Reason: ${event.reason}`
      );
    };
    this.ws.onmessage = (e, _ = null) => {
      let data = new Uint8Array(e.data);
      let parsed = msgpack.decode(data);
      let type = parsed[0];
      data = parsed[1];
      if (type == "A" || type == "P") {
        this.send("M", {
          name: this.name,
          moofoll: 1,
          skin: this.skin,
        });
      }
      if (type == "C") {
        this.sid = data[0];
        setTimeout(() => {
           WebServer.send(JSON.stringify(["botSID", data[0]]));
        }, 250);
        counter++;
      }
      if (type == "a") {
        let tmpData = data[0];
        this.ws.bot.tick++;
        this.ws.bot.enemy = [];
        this.ws.bot.near = [];
        for (let i = 0; i < tmpData.length; ) {
          if (tmpData[i] == this.sid) {
            this.ws.bot.x2 = tmpData[i + 1];
            this.ws.bot.y2 = tmpData[i + 2];
            this.ws.bot.d2 = tmpData[i + 3];
            this.ws.bot.buildIndex = tmpData[i + 4];
            this.ws.bot.weaponIndex = tmpData[i + 5];
            this.ws.bot.weaponVariant = tmpData[i + 6];
            this.ws.bot.team = tmpData[i + 7];
            this.ws.bot.isLeader = tmpData[i + 8];
            this.ws.bot.skinIndex = tmpData[i + 9];
            this.ws.bot.tailIndex = tmpData[i + 10];
            this.ws.bot.iconIndex = tmpData[i + 11];
            this.ws.bot.zIndex = tmpData[i + 12];
            this.ws.bot.visible = true;
          }
          i += 13;
        }
        if(this.ws.team != this.sid) {
          this.send("L", this.sid.toString());
        }
        if(this.ws.skinIndex != 38) {
           this.send("c", 0, 38, 0);
        }
        this.send(
          "a",
          Math.atan2(14000 - this.ws.bot.y2, 14000 - this.ws.bot.y2)
        );
        setTimeout(() => {
          this.send("K", 1);
          this.send("D", 0.94);
        }, 1000);
        for (let i = 0; i < this.chatMsg.length; i++) {
          setTimeout(() => {
            this.send("6", this.chatMsg[i]);
          }, 15000);
        }
      }
      /*if (type == "O") {
        if (this.sid == data[0]) {
          if (data[1] <= 50) {
            for(let pp = 0; pp < 4; pp++) {
            this.send("G", 0);
            this.send("a", 1);
            this.send("G", 0, 1);
            }
          } else {
            setTimeout(() => {
                          for(let pp = 0; pp < 4; pp++) {
            this.send("G", 0);
            this.send("a", 1);
            this.send("G", 0, 1);
            }
            }, 120);
          }
        }
      }*/
    };
    this.ws.onopen = () => {
      console.log(`open`);
      let bot = this;
    };
    this.ws.onerror = () => {};
    this.ws.onclose = (event) => {
      console.log(this.url);
      console.log(`close [${event.code}]`);
      //const index = botStorage.indexOf(this.ws);
      //if (index !== -1) {
      //  console.log("WebSocket disconnected and removed from botStorage.");
      //}
    };
  }
}
/*setInterval(() => {
  if (botStorage.length && socketOwner != undefined) {
    for (let i = 0; i < botStorage.length; i++) {
      socketOwner.send(
        JSON.stringify(["botInfo", botStorage.length, projIndex, botStorage])
      );
    }
  }
}, 3000);*/
module.exports = Bot;