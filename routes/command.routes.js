const express = require("express");
const { create, move, temperatureSpike, arrive } = require("../controllers/commandController");

const router = express.Router();

router.post("/", create);
router.post("/:id/move", move);
router.post("/:id/temperature", temperatureSpike);
router.post("/:id/arrive", arrive);

module.exports = router;