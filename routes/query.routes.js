const express = require("express");
const { getState, getEvents, listIds, rebuild } = require("../controllers/queryController");

const router = express.Router();

router.get("/", listIds);
router.get("/:id", getState);
router.get("/:id/events", getEvents);
router.post("/:id/rebuild-projection", rebuild);

module.exports = router;