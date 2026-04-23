const path = require("path");

require("dotenv").config({ path: path.join(__dirname, ".env") });

console.log("API KEY:", process.env.OPENAI_API_KEY ? "Loaded" : "Missing");

const OpenAI = require("openai");

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

async function test() {
  const res = await client.embeddings.create({
    model: "text-embedding-3-small",
    input: "test",
  });

  console.log("Embedding length:", res.data[0].embedding.length);
}

test().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
