// const fs = require("fs");
// const path = require("path");
// const ActivityLog = require("../models/activeLog");

// const logFilePath = path.join(__dirname, "../logs/ActiveLog.txt");

// const logActivity = async ({
//   user = null,
//   action,
//   module,
//   description,
//   metadata = {}
// }) => {
//   try {
//     // 1. Save log in MongoDB
//     await ActivityLog.create({
//       user: user?._id || user || null,
//       action,
//       module,
//       description,
//       metadata
//     });

//     // 2. Save log in backend txt file
//     const logDir = path.dirname(logFilePath);

//     if (!fs.existsSync(logDir)) {
//       fs.mkdirSync(logDir, { recursive: true });
//     }

//     const logData = {
//       time: new Date().toISOString(),
//       user: user
//         ? {
//             id: user._id || user.id || user,
//             name: user.name || "N/A",
//             email: user.email || "N/A",
//             role: user.role || "N/A"
//           }
//         : null,
//       // user,
//       // name,
//       // email,
//       // role,
//       action,
//       module,
//       description,
//       metadata
//     };

//     const logLine =
//       `[${logData.time}] ` +
//       `USER: ${user._id} | ` +
//       `NAME: ${user.name} | ` +
//       `EMAIL: ${user.email} | ` +
//       `ROLE: ${user.role} | ` +
//       `MODULE: ${module} | ` +
//       `ACTION: ${action} | ` +
//       `${description} | ` +
//       `DATA: ${JSON.stringify(metadata)}\n`;

//     fs.appendFile(logFilePath, logLine, (err) => {
//       if (err) {
//         console.error("Activity txt log failed:", err.message);
//       }
//     });
//   } catch (error) {
//     console.error("Activity log failed:", error.message);
//   }
// };

// module.exports = logActivity;


const fs = require("fs");
const path = require("path");
const ActivityLog = require("../models/activeLog");
const User = require("../models/userModel");

const logFilePath = path.join(__dirname, "../logs/ActiveLog.txt");

const logActivity = async ({
  user = null,
  action,
  module,
  description,
  metadata = {}
}) => {
  try {
    let userId = null;
    let userInfo = null;

    // Case 1: user full object hai, e.g. req.user
    if (user && typeof user === "object") {
      userId = user._id || user.id || null;

      userInfo = {
        id: userId,
        name: user.name || "N/A",
        email: user.email || "N/A",
        role: user.role || "N/A"
      };
    }

    // Case 2: user sirf ID hai, e.g. req.user._id
    if (user && typeof user !== "object") {
      userId = user;

      const dbUser = await User.findById(userId).select("name email role");

      userInfo = dbUser
        ? {
            id: dbUser._id,
            name: dbUser.name || "N/A",
            email: dbUser.email || "N/A",
            role: dbUser.role || "N/A"
          }
        : {
            id: userId,
            name: "N/A",
            email: "N/A",
            role: "N/A"
          };
    }

    // 1. Save log in MongoDB
    await ActivityLog.create({
      user: userId,
      action,
      module,
      description,
      metadata
    });

    // 2. Save log in txt file
    const logDir = path.dirname(logFilePath);

    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }

    const logData = {
      time: new Date().toISOString(),
      user: userInfo,
      action,
      module,
      description,
      metadata
    };

    const logLine =
      `[${logData.time}] ` +
      `USER: ${logData.user?.id || "System"} | ` +
      `NAME: ${logData.user?.name || "N/A"} | ` +
      `EMAIL: ${logData.user?.email || "N/A"} | ` +
      `ROLE: ${logData.user?.role || "N/A"} | ` +
      `MODULE: ${module} | ` +
      `ACTION: ${action} | ` +
      `${description} | ` +
      `DATA: ${JSON.stringify(metadata)}\n`;

    fs.appendFile(logFilePath, logLine, (err) => {
      if (err) {
        console.error("Activity txt log failed:", err.message);
      }
    });
  } catch (error) {
    console.error("Activity log failed:", error.message);
  }
};

module.exports = logActivity;