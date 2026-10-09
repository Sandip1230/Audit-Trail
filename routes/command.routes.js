const express = require("express");
const { create, move, temperatureSpike, arrive, location, inspect } = require("../controllers/commandController");

const router = express.Router();

router.post("/", create);
router.post("/:id/move", move);
router.post("/:id/temperature", temperatureSpike);
router.post("/:id/arrive", arrive);
router.post("/:id/location", location);
router.post("/:id/inspect", inspect);

module.exports = router;