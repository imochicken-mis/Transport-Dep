// ===================================================================
// PASSWORD TOOLS for the login page — paste into the Apps Script project
//   • Change password (username + current password + new password)
//   • Forgot password (6-digit code is emailed to the user's Email, then the new password is set)
// Needs:  a column named  Email  in the Users sheet (admin fills it in User Settings)
//         the existing helpers: getSheet_, getSheetData_, getHeaders_, findRowByField_,
//                                isHashedPassword_, hashPassword_, generateSalt_, ensureHeader_
// ===================================================================

var PW_MIN_LENGTH_ = 8;
var OTP_MINUTES_ = 10;

// ---- In doPost(e), add these 3 lines right after the "login" block (they need no token): ----
//   if (action === "changePassword") return jsonResponse_(handleChangePassword_(request.data));
//   if (action === "forgotPassword") return jsonResponse_(handleForgotPassword_(request.data));
//   if (action === "resetPassword")  return jsonResponse_(handleResetPassword_(request.data));

function pwFindUser_(username) {
  var u = String(username || "").trim();
  if (!u) throw new Error("Please enter your username.");
  var sheet = getSheet_("Users");
  var user = getSheetData_(sheet).filter(function (r) { return String(r.Username).toLowerCase() === u.toLowerCase(); })[0];
  if (!user) throw new Error("This username was not found.");
  return { sheet: sheet, user: user };
}

function pwCheckStrength_(p) {
  p = String(p || "");
  if (p.length < PW_MIN_LENGTH_) throw new Error("The new password must be at least " + PW_MIN_LENGTH_ + " characters.");
  if (!/[A-Za-z]/.test(p) || !/\d/.test(p)) throw new Error("The new password needs both letters and numbers.");
}

// Same check the login uses (hashed password + salt, or the old plain-text value)
function pwMatches_(user, input) {
  var stored = String(user.Password || "");
  if (isHashedPassword_(stored) && user.Salt) return ("sha256:" + hashPassword_(String(input), String(user.Salt))) === stored;
  return stored === String(input);
}

// Stores the new password as a salted hash
function pwSet_(sheet, user, newPassword) {
  var saltCol = ensureHeader_(sheet, "Salt");
  var headers = getHeaders_(sheet);
  var pwdIdx = headers.indexOf("Password"), saltIdx = headers.indexOf(saltCol);
  var row = findRowByField_(sheet, "Username", user.Username);
  if (row === -1 || pwdIdx === -1) throw new Error("Could not update the password. Please contact the admin.");
  var salt = generateSalt_();
  sheet.getRange(row, saltIdx + 1).setValue(salt);
  sheet.getRange(row, pwdIdx + 1).setValue("sha256:" + hashPassword_(newPassword, salt));
}

// Too many wrong tries in a short time -> wait. key = what is being protected
function pwThrottle_(key, max, seconds) {
  var cache = CacheService.getScriptCache();
  var n = Number(cache.get(key) || 0);
  if (n >= max) throw new Error("Too many attempts. Please wait a few minutes and try again.");
  return function fail() { cache.put(key, String(n + 1), seconds); };
}

function handleChangePassword_(d) {
  d = d || {};
  var found = pwFindUser_(d.username);
  var fail = pwThrottle_("pwchg_" + String(found.user.Username).toLowerCase(), 5, 900);
  if (!pwMatches_(found.user, d.oldPassword)) { fail(); throw new Error("The current password is incorrect."); }
  pwCheckStrength_(d.newPassword);
  if (String(d.newPassword) === String(d.oldPassword)) throw new Error("The new password must be different from the current one.");
  pwSet_(found.sheet, found.user, String(d.newPassword));
  return { success: true };
}

function pwMask_(email) {
  var p = String(email).split("@"); if (p.length !== 2) return "your email";
  return p[0].slice(0, 2) + "***@" + p[1];
}

// A random 6-digit code (not Math.random: it is built from UUID bytes)
function pwRandomCode_() {
  var digits = Utilities.getUuid().replace(/\D/g, "") + Utilities.getUuid().replace(/\D/g, "");
  return ("000000" + (parseInt(digits.slice(0, 9), 10) % 1000000)).slice(-6);
}
function pwHashCode_(username, code) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, "otp|" + String(username).toLowerCase() + "|" + code);
  return bytes.map(function (b) { return ("0" + (b & 0xff).toString(16)).slice(-2); }).join("");
}

function handleForgotPassword_(d) {
  d = d || {};
  var found = pwFindUser_(d.username);
  var email = String(found.user.Email || "").trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("No email address is saved for this user. Please ask the admin to add it in User Settings.");

  var cache = CacheService.getScriptCache();
  var uname = String(found.user.Username).toLowerCase();
  if (cache.get("otpwait_" + uname)) throw new Error("A code was sent a moment ago. Please wait a minute before asking for another.");
  var hourly = pwThrottle_("otpcount_" + uname, 5, 3600);        // at most 5 codes per hour per user

  var code = pwRandomCode_();
  cache.put("otp_" + uname, JSON.stringify({ h: pwHashCode_(uname, code), tries: 0 }), OTP_MINUTES_ * 60);
  cache.put("otpwait_" + uname, "1", 60);
  hourly();

  MailApp.sendEmail({
    to: email,
    subject: "Fleet Watch — your password reset code",
    body: "Hello " + found.user.Username + ",\n\nYour password reset code is:  " + code + "\n\nIt is valid for " + OTP_MINUTES_ +
          " minutes. If you did not ask for this, you can ignore this email — your password has not been changed.\n\nImo Chicken & Agro (Pvt) Ltd — Transport Department",
    name: "Fleet Watch"
  });
  return { sent: true, masked: pwMask_(email) };
}

function handleResetPassword_(d) {
  d = d || {};
  var found = pwFindUser_(d.username);
  var uname = String(found.user.Username).toLowerCase();
  var cache = CacheService.getScriptCache();
  var raw = cache.get("otp_" + uname);
  if (!raw) throw new Error("The code has expired. Please ask for a new code.");
  var rec = JSON.parse(raw);
  if (rec.tries >= 5) { cache.remove("otp_" + uname); throw new Error("Too many wrong codes. Please ask for a new code."); }
  if (pwHashCode_(uname, String(d.code || "").replace(/\D/g, "")) !== rec.h) {
    rec.tries++; cache.put("otp_" + uname, JSON.stringify(rec), OTP_MINUTES_ * 60);
    throw new Error("The code is not correct.");
  }
  pwCheckStrength_(d.newPassword);
  pwSet_(found.sheet, found.user, String(d.newPassword));
  cache.remove("otp_" + uname);                                   // a code works only once
  return { success: true };
}
