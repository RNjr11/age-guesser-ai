import { GoogleGenAI, Type, Schema } from "@google/genai";
import { AgeEstimationResult } from "../types";

const createClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API_KEY is missing from environment variables");
  }
  return new GoogleGenAI({ apiKey });
};

export const estimateAgeAndDetectFace = async (base64Image: string): Promise<AgeEstimationResult> => {
  const ai = createClient();

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      age: {
        type: Type.INTEGER,
        description: "The estimated apparent age of the person in the image.",
      },
      boundingBox: {
        type: Type.OBJECT,
        description: "The bounding box of the face, with coordinates normalized to a 0-1000 scale.",
        properties: {
          ymin: { type: Type.INTEGER, description: "Top Y coordinate (0-1000)" },
          xmin: { type: Type.INTEGER, description: "Left X coordinate (0-1000)" },
          ymax: { type: Type.INTEGER, description: "Bottom Y coordinate (0-1000)" },
          xmax: { type: Type.INTEGER, description: "Right X coordinate (0-1000)" },
        },
        required: ["ymin", "xmin", "ymax", "xmax"],
      },
    },
    required: ["age", "boundingBox"],
  };

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: base64Image,
            },
          },
          {
            text: "Analyze this image and identify the single most prominent face. Estimate the person's age. Return the age and the bounding box coordinates of the face. The bounding box coordinates must be integers normalized to a scale of 0 to 1000 (where 0,0 is top-left and 1000,1000 is bottom-right).",
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
        temperature: 0.1, // Low temperature for more deterministic output
      },
    });

    const text = response.text;
    if (!text) {
      throw new Error("No response text received from Gemini.");
    }

    const result = JSON.parse(text) as AgeEstimationResult;
    return result;

  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};
