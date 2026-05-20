import app from "./src/app.js";
import { UserRepository } from "./src/repositories/user.repository.js";
import "dotenv/config";

UserRepository.connect()
  .then(() => {
    app.listen(process.env.PORT, () => {
      console.log(`Server running on port ${process.env.PORT}`);
    });
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err);
    process.exit(1);
  });
