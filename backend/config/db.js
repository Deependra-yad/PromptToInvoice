import mongoose from "mongoose";

const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/PromptToInvoice";

let connectPromise = null;

export const connectDB = async () => {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (!connectPromise) {
    connectPromise = mongoose
      .connect(MONGODB_URI)
      .then((m) => {
        console.log("DB CONNECTED");
        return m.connection;
      })
      .catch((err) => {
        connectPromise = null;
        console.error("DB connection failed:", err.message);
        if (!process.env.VERCEL) {
          process.exit(1);
        }
        throw err;
      });
  }
  return connectPromise;
};
