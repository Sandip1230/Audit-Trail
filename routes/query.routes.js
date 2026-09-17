const express = require("express");
const { getState, getEvents, listIds } = require("../controllers/queryController");

const router = express.Router();

router.get("/", listIds);
router.get("/:id", getState);
router.get("/:id/events", getEvents);

module.exports = router;