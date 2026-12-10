import { handleUpload } from "@vercel/blob/client";

// Issues short-lived tokens so the admin's browser uploads straight to Vercel Blob.
// This avoids the 4.5 MB request limit on serverless functions, so large videos work.
export const uploadToken = async (req, res) => {
  try {
    const result = await handleUpload({
      body: req.body,
      request: req,
      onBeforeGenerateToken: async () => ({
        allowedContentTypes: ["image/*", "video/*"],
        maximumSizeInBytes: 500 * 1024 * 1024,
        addRandomSuffix: true,
      }),
    });
    res.json(result);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};
