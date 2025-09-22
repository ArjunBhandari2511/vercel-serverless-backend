import {MongoClient, ObjectId} from "mongodb";

require('dotenv').config();

let cachedClient = null;
let cachedDb = null;

// Reuse DB Connections across invocations
async function connectToDatabase() {
    if (cachedDb) return {client: cachedClient , db: cachedDb}

    const client = new MongoClient(process.env.MONGODB_URI);
    await client.connect();

    const db = client.db("todo_app_vercel");
    cachedClient = client;
    cachedDb = db;
    return {client , db};
}

export default async function handler(req, res) {
  const { db } = await connectToDatabase();
  const collection = db.collection("todos");

  try {
    if (req.method === "GET") {
      // Fetch all todos
      const todos = await collection.find().toArray();
      return res.status(200).json(todos);
    }

    if (req.method === "POST") {
      // Add a new todo
      const { title } = req.body;
      const result = await collection.insertOne({ title, completed: false });
      return res.status(201).json(result.ops[0]);
    }

    if (req.method === "PUT") {
      // Update a todo
      const { id, completed } = req.body;
      await collection.updateOne(
        { _id: new ObjectId(id) },
        { $set: { completed } }
      );
      return res.status(200).json({ message: "Updated" });
    }

    if (req.method === "DELETE") {
      // Delete a todo
      const { id } = req.body;
      await collection.deleteOne({ _id: new ObjectId(id) });
      return res.status(200).json({ message: "Deleted" });
    }

    return res.status(405).json({ message: "Method Not Allowed" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server Error" });
  }
}