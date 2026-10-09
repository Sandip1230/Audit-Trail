const express = require("express");
const { listRisk } = require("../controllers/riskController");

const router = express.Router();

router.get("/", listRisk);

module.exports = router;
