const { MongoClient, ServerApiVersion } = require('mongodb');
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Root Route
app.get('/', (req, res) => {
  res.send('Hello World!');
});

// MongoDB Connection URI
const uri = process.env.MONGO_URI;

// MongoDB Client Setup
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

async function run() {
  try {
    // Connect to MongoDB
    await client.connect();
    console.log("✅ Connected to MongoDB");

    // Get Collection
    const database = client.db("Event-Platform");
    const collectionEvent = database.collection("All-Event-Data");




    // POST: Add New Event
    app.post("/addEvent", async (req, res) => {
    try {
        const data = req.body;
        const result = await collectionEvent.insertOne(data);
        res.status(200).send({ message: "Successfully added event", result });
    } catch (error) {
        res.status(500).send({ message: "Failed to add event", error: error.message });
    }
    });


    //get data in the database
    app.get("/addEvent", async(req, res)=>{
      const result = await collectionEvent.find().toArray()
      res.status(200).send({ message: "Successfully get event", result });

    })


    // Start Server after DB is connected
    app.listen(port, () => {
      console.log(`🚀 Server running on port ${port}`);
    });

  } catch (error) {
    console.error("❌ Failed to connect to MongoDB:", error);
  }
}

run();
