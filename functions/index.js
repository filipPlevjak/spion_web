const {onSchedule} = require("firebase-functions/v2/scheduler");
const admin = require("firebase-admin");

admin.initializeApp();

exports.cleanupRoomsHourly = onSchedule("every 60 minutes", async () => {
  const db = admin.database();
  const roomsRef = db.ref("rooms");

  // TTL – koľko má miestnosť žiť (napr. 6 hodín)
  const TTL_MS = 6 * 60 * 60 * 1000;
  const now = Date.now();

  const snap = await roomsRef.get();
  if (!snap.exists()) return;

  const updates = {};

  snap.forEach((child) => {
    const code = child.key;
    const val = child.val() || {};

    const last =
      (typeof val.lastUpdated === "number" && val.lastUpdated) ||
      (typeof val.createdAt === "number" && val.createdAt) ||
      0;

    if (!last) return;

    if (now - last > TTL_MS) {
      updates[`rooms/${code}`] = null;
    }
  });

  if (Object.keys(updates).length) {
    await db.ref().update(updates);
  }
});
