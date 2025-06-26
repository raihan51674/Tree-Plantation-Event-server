const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const express = require('express');
const cors = require('cors');
require('dotenv').config();
const jwt = require('jsonwebtoken');
const cookie = require('cookie-parser');

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors(
  {
    origin: ['http://localhost:5173'], 
    credentials: true, // Allow credentials (cookies, authorization headers, etc.)
  }
));
app.use(express.json());
app.use(cookie());


//verify token middleware
const verifyToken = (req, res, next) => {
  const token = req.cookies.token; // Get the token from cookies 
  if (!token) {
    return res.status(401).send({ message: "Unauthorized access, no token provided" });
  }
  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => { 
    if (err) {
      return res.status(403).send({ message: "Forbidden access, invalid token" });
    }
    req.user = decoded; // Attach the decoded user info to the request object
    next(); // Proceed to the next middleware or route handler
  });
};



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
    const joinCollection = database.collection("event-join-data");

  //json web token
  app.post("/jwt", (req, res) => {
    const email = req.body.email;
    const token = jwt.sign({ email }, process.env.JWT_SECRET, { expiresIn: '1h' });
    console.log("Generated JWT Token:", token);
    
    // Set the token in a cookie
    res.cookie('token', token, { httpOnly: true, secure: true }); // Set cookie with httpOnly and secure flags
    res.send({ token });
  })

   //Join Event
   app.post("/joinEvent", async (req, res) => {
    const joinData = req.body;
    console.log(joinData);
    const result = await joinCollection.insertOne(joinData);
    res.send({ message: "Successfully joined the event", result });
   })

   //Get Joined Event
   app.get("/joinEvent",verifyToken, async (req, res) => {
    const email = req.query.email;
    console.log(email, "email in get join event");
    const query = {};
    if (email) { // Filter by email if provided
      query.userEmail = email;
    }
    const result = await joinCollection.find(query).toArray();
    res.send({ message: "Successfully fetched joined events", result });
   })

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


  


    //get single data details
    app.get("/addEvent/:id", async(req, res)=>{
      const {id} = req.params
      const query = {_id : new ObjectId(id)}
      const result = await collectionEvent.findOne(query)
      res.status(200).send({ message: "Successfully get single data", result });
      
    })
    //update data
    app.put("/addEvent/:id", async(req, res)=>{
      const {id} = req.params
      const query = {_id : new ObjectId(id)}
      const updateDoc = {
        $set: req.body
      }
      const result = await collectionEvent.updateOne(query, updateDoc)
      res.status(200).send({ message: "Successfully updated event", result });
    })
//delete data
    app.delete("/addEvent/:id", async(req, res)=>{ 
      const {id} = req.params
      const query = {_id : new ObjectId(id)}
      const result = await collectionEvent.deleteOne(query)
      res.status(200).send({ message: "Successfully deleted event", result });
     })


  app.get("/addEvent", async (req, res) => {
  const email = req.query.email;
  const {searchParams} = req.query
  console.log(searchParams, " :  searchParams in get addEvent");
  const query = {};
  if (email) {
    query.creatorEmail = email;
  }
  // Search by event title (case-insensitive)
  if (searchParams) {
    query.title = { $regex: searchParams, $options: "i" };
  }

  try {
    const result = await collectionEvent.find(query).toArray();
    res.status(200).send({ message: "Successfully get event", result });
  } catch (err) {
    res.status(500).send({ message: "Failed to get events", error: err.message });
  }
});


    //individual users data filter
//   app.get("/addEvent", async (req, res) => {
//   const email = req.query.email;
//   console.log(email);
//   const query = { creatorEmail: email };
//   console.log(query);
//   const result = await collectionEvent.find(query).toArray();
//   res.send({ message: "Successfully fetch individual events", result });
// });



     app.listen(port, () => {
      console.log(`🚀 Server running on port ${port}`);
    });

  } catch (error) {
    console.error("❌ Failed to connect to MongoDB:", error);
  }
}

run();
