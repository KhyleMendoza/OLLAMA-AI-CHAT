import express from "express";
import cors from "cors";
import ollama from "ollama";

const app = express();

app.use(cors());
app.use(express.json());

app.post("/api/chat", async (req, res) => {
  try {
    const { message } = req.body;

    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Transfer-Encoding", "chunked");

    const stream = await ollama.chat({
      model: "qwen3.5:0.8b",
      messages: [{ role: "user", content: message }],
      think: true,
      stream: true,
    });

    let thinkingBuffer = "";
    let answerBuffer = "";
    let done = false;

    const interval = setInterval(() => {
      if (thinkingBuffer) {
        res.write(JSON.stringify({
          type: "thinking",
          text: thinkingBuffer
        }) + "\n");
        thinkingBuffer = "";
      }

      if (answerBuffer) {
        res.write(JSON.stringify({
          type: "answer",
          text: answerBuffer
        }) + "\n");
        answerBuffer = "";
      }

      if (done && !thinkingBuffer && !answerBuffer) {
        clearInterval(interval);
        res.end();
      }
    }, 1000);

    for await (const part of stream) {
      if (part.message?.thinking) {
        thinkingBuffer += part.message.thinking;
      }

      if (part.message?.content) {
        answerBuffer += part.message.content;
      }
    }

    done = true;
  } catch (error) {
    console.error("Ollama error:", error);
    res.status(500).end("Server error");
  }
});

app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});