const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

let mongod;

// The first run on a machine downloads a ~300MB mongod binary for
// mongodb-memory-server, so this hook gets a generous one-time timeout.
// Later runs reuse the cached binary and finish in well under a second.
beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  // mongoose builds indexes in the background after connecting — without
  // waiting for them, a test can insert before a unique index actually
  // exists yet and get a false pass. Model.init() resolves once a given
  // model's indexes are built.
  await Promise.all(mongoose.modelNames().map((name) => mongoose.model(name).init()));
}, 300000);

afterEach(async () => {
  const { collections } = mongoose.connection;
  await Promise.all(Object.values(collections).map((collection) => collection.deleteMany({})));
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});
