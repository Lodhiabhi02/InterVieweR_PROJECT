import fs from "fs";
import path from "path";
import util from "util";
import { exec } from "child_process";
import textToSpeech from "@google-cloud/text-to-speech";

import { getPhonemes } from "./phonemes";
import { audioFileToBase64, readJsonTranscript } from "@/utils/files";

// Text to speech using Groq API

const MAX_RETRIES = 10;
const RETRY_DELAY = 0;

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const whisperTextToSpeech = async ({
  text,
  fileName,
}: {
  text: string;
  fileName: string;
}): Promise<void> => {
  try {
    // Ensure directory exists
    const dir = path.dirname(path.join(process.cwd(), fileName));
    await fs.promises.mkdir(dir, { recursive: true });

    // Initialize Google Cloud Text-to-Speech client
    const client = new textToSpeech.TextToSpeechClient();

    const request = {
      input: { text: text },
      voice: {
        languageCode: "en-US",
        name: "en-US-Neural2-C",
      },
      audioConfig: { audioEncoding: "MP3" },
    };

    const [response] = await client.synthesizeSpeech(request);
    const writeFile = util.promisify(fs.writeFile);

    if (response.audioContent) {
      await writeFile(
        path.join(process.cwd(), fileName),
        response.audioContent,
        "binary",
      );
      console.log(`Audio file saved: ${fileName}`);
    }
  } catch (error) {
    console.error("Error in text-to-speech:", error);
    throw error;
  }
};

const lipSync = async ({ messages }) => {
  await Promise.all(
    messages.map(async (message, index) => {
      const fileName = `audios/message_${index}.mp3`;

      for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
        try {
          console.log("text", message.text);
          await whisperTextToSpeech({ text: message.text, fileName });
          await delay(RETRY_DELAY);
          break;
        } catch (error) {
          if (
            error.response &&
            error.response.status === 429 &&
            attempt < MAX_RETRIES - 1
          ) {
            await delay(RETRY_DELAY);
          } else {
            throw error;
          }
        }
      }
      console.log(`Message ${index} converted to speech`);
    }),
  );

  await Promise.all(
    messages.map(async (message, index) => {
      const fileName = `audios/message_${index}.mp3`;

      try {
        await getPhonemes({ message: index });
        message.audio = await audioFileToBase64({ fileName });
        message.lipsync = await readJsonTranscript({
          fileName: `audios/message_${index}.json`,
        });
      } catch (error) {
        console.error(
          `Error while getting phonemes for message ${index}:`,
          error,
        );
      }
    }),
  );

  return messages;
};

export { lipSync };
