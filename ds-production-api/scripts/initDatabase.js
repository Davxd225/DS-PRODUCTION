require("dotenv").config();

const mongoose = require("mongoose");
const Product = require("../models/Product");
const Promotion = require("../models/Promotion");
const StoreSettings = require("../models/StoreSettings");

const databaseName = "ds_production";
const models = [Product, Promotion, StoreSettings];

async function initializeDatabase() {
  if (!process.env.MONGO_URI || !process.env.MONGO_URI.trim()) {
    throw new Error("MONGO_URI n'est pas configurée.");
  }

  await mongoose.connect(process.env.MONGO_URI);

  if (mongoose.connection.name !== databaseName) {
    throw new Error(
      `Initialisation annulée : la base ciblée est "${mongoose.connection.name}", pas "${databaseName}".`
    );
  }

  for (const Model of models) {
    const collections = await mongoose.connection.db
      .listCollections({ name: Model.collection.collectionName }, { nameOnly: true })
      .toArray();

    if (collections.length === 0) {
      await Model.createCollection();
    }

    await Model.createIndexes();
  }

  await StoreSettings.updateOne(
    { key: "store" },
    { $setOnInsert: { key: "store" } },
    { upsert: true, setDefaultsOnInsert: true }
  );

  console.log(
    `Base "${databaseName}" initialisée : ${models
      .map((Model) => Model.collection.collectionName)
      .join(", ")}.`
  );
}

initializeDatabase()
  .catch((error) => {
    console.error("Échec de l'initialisation MongoDB :", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
