const express = require("express");
const { getState, getEvents, listIds, listByActor, listFleet, rebuild } = require("../controllers/queryController");

const router = express.Router();

router.get("/", listIds);
router.get("/fleet", listFleet);
router.get("/by-actor/:actor", listByActor);
router.get("/:id", getState);
router.get("/:id/events", getEvents);
router.post("/:id/rebuild-projection", rebuild);

module.exports = router;